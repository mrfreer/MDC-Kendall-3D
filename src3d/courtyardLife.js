import { classmates } from './studentStories.js';
import * as THREE from 'three';
import { campusCharacters } from './campusCharacters.js';
import { buildCharacterMesh } from './playerAndVehicles.js';
import { BUILDINGS, PLAZAS, rectTo3D, getBaseGroundHeight2D, to2D } from './campusData.js';

// Classmates share the interaction picker but have their own seated and walking actions.
// Coordinates are computed dynamically from BUILDINGS & PLAZAS so they always match kendallQuad.js!
const fp = (code) => rectTo3D(BUILDINGS.find(b => b.code === code).parts[0]);
const pl = rectTo3D(PLAZAS[0].rect);
const b2 = fp('2');
const b6 = fp('6');
const b9 = fp('9');
const bR = fp('R');
const tpX = b6.x + b6.w * 0.5 + 8.5;
const tpZ = b6.z;
const studyTables = [
  [tpX - 2.4, tpZ - 4.4, ['laptop', null, 'notes']],
  [tpX + 2.5, tpZ - 4.4, [null, 'chat', 'chat', 'chat']],
  [tpX - 2.4, tpZ + 4.4, [null, 'notes']],
  [tpX + 2.5, tpZ + 4.4, ['chat', null, 'chat']],
  [pl.x + 28, pl.z - 22, ['laptop', null, 'notes']],
  [pl.x + 33, pl.z - 22, [null, null, 'chat', 'chat']],
  [pl.x + 30, pl.z + 22, [null, 'laptop', 'notes']],
];
const shirts = [0x2269c1, 0x169b82, 0xf47663, 0xffb134, 0x8371cd, 0x364556, 0x4a976f, 0xe9edf0];
const packs = [0x213353, 0x50332a, 0x394640, 0x6a2747];
const skins = [0x9a5737, 0xedb284, 0x663d30, 0xc78358];
const point = (x, z) => new THREE.Vector3(x, 0, z);
const ground = (x, z) => {
  const p = to2D(x, z);
  return getBaseGroundHeight2D(p.x, p.y);
};

// Straight runs through the covered walkways, with short tangent arcs at turns.
function route(coords) {
  const points = coords.map(([x,z]) => point(x,z));
  const path = new THREE.CurvePath();
  const corners = points.map((p, i) => {
    const toward = j => p.clone().addScaledVector(points[(i + j + points.length) % points.length].clone().sub(p).normalize(), 0.95);
    return new THREE.QuadraticBezierCurve3(toward(-1), p, toward(1));
  });
  corners.forEach((corner, i) => {
    path.add(corner);
    path.add(new THREE.LineCurve3(corner.v2, corners[(i + 1) % corners.length].v0));
  });
  path.getCurveLengths();
  return path;
}

// Reach each wrist toward the keyboard or page with a two-bone arm.
// Work in world space so different student heights share the same desk.
const shoulder = new THREE.Vector3(), elbow = new THREE.Vector3(), wrist = new THREE.Vector3();
const goal = new THREE.Vector3(), bend = new THREE.Vector3(), direction = new THREE.Vector3();
const before = new THREE.Vector3(), after = new THREE.Vector3();
const rotation = new THREE.Quaternion(), parent = new THREE.Quaternion();
function aim(bone, origin, from, to) {
  bone.parent.getWorldQuaternion(parent);
  rotation.setFromUnitVectors(before.subVectors(from, origin).normalize(), after.subVectors(to, origin).normalize());
  rotation.multiply(parent).premultiply(parent.invert());
  bone.quaternion.premultiply(rotation);
}

export function reach(group, hand, side, forward, lift) {
  if (!hand) return;
  const lower = hand.parent, upper = lower.parent;
  upper.getWorldPosition(shoulder);
  lower.getWorldPosition(elbow);
  hand.getWorldPosition(wrist);
  const a = shoulder.distanceTo(elbow), b = elbow.distanceTo(wrist);
  group.localToWorld(goal.set(side, lift, forward));
  direction.subVectors(goal, shoulder);
  const length = THREE.MathUtils.clamp(direction.length(), Math.abs(a-b) + 0.001, a+b-0.001);
  direction.normalize();
  const along = (length * length + a*a - b*b) / (2 * length);
  bend.set(Math.sign(side) * 0.45, -1, -0.35).applyQuaternion(group.quaternion);
  bend.addScaledVector(direction, -bend.dot(direction)).normalize()
    .multiplyScalar(Math.sqrt(Math.max(0, a*a - along*along))).addScaledVector(direction, along).add(shoulder);
  aim(upper, shoulder, elbow, bend);
  lower.getWorldPosition(elbow);
  hand.getWorldPosition(wrist);
  aim(lower, elbow, wrist, goal);
  // Point the fingers across the page, independent of the idle clip's wrist curl.
  const knuckle = hand.children.find(b => b.name.endsWith('Middle1'));
  if (knuckle) {
    hand.getWorldPosition(wrist);
    knuckle.getWorldPosition(elbow);
    group.localToWorld(goal.set(side * 0.74, lift - 0.008, forward + 0.12));
    aim(hand, wrist, elbow, goal);
  }
}

export class CourtyardLife {
  constructor(scene, mobile) {
    this.root = new THREE.Group();
    this.root.name = 'Fred Shaw Plaza students';
    this.mobile = mobile;
    this.students = [];
    this.props = [];

    scene.add(this.root);
  }

  populate() {
    if (this.students.length) return;
    for (const [x,z,seats] of studyTables) {
      const circle = { count: seats.filter(Boolean).length, offset: x + z };
      let turn = 0;
      seats.forEach((role, index) => {
        if (!role) return;
        const yaw = Math.PI + index * Math.PI / 2;
        const student = this.add(x - Math.sin(yaw), z - Math.cos(yaw), yaw, role, circle, turn++);
        this.desk(student);
      });
    }
    // Conversation circles leave the spawn, bench exit and event aisles free.
    const wbX1 = b2.x - b2.w * 0.5 + 0.2;
    const wbCx = wbX1 - 6.0;
    const wbZ0 = b2.z - b2.d * 0.5 + 0.2;
    const wbZ1 = b2.z + b2.d * 0.5 - 0.2;
    const wbCz = (wbZ0 + wbZ1) * 0.5;
    for (const [x,z,count] of [
      [pl.x + 8.5, pl.z + 12.0, 3], [pl.x - 14.0, pl.z - 14.0, 3], [pl.x + 14.5, pl.z + 24.0, 2],
      // Lively student clusters lounging & browsing club tables in Building 2 West Breezeway!
      [wbCx - 2.8, wbCz - 16.0, 2], [wbCx - 2.8, wbCz - 6.5, 2], [wbCx + 2.4, wbCz - 7.0, 2],
      [wbCx - 2.8, wbCz + 7.5, 2], [wbCx + 2.4, wbCz + 7.2, 2],
      [wbCx + 0.2, wbCz - 5.5, 2], [wbCx - 0.1, wbCz + 5.8, 2],
    ]) {
      const circle = { count, offset: x * 0.62 };
      for (let i = 0; i < count; i++) {
        const yaw = 0.47 + i * Math.PI * 2 / count;
        this.add(x - Math.sin(yaw) * 0.78, z - Math.cos(yaw) * 0.78, yaw, 'friend', circle, i);
      }
    }
    // Students lounging cleanly inside the seat dishes of the Building 2 West Breezeway sky-blue scoop chairs!
    const islandSeat = (ix, iz, rotY, lx, lz, localYaw) => [
      ix + lx * Math.cos(rotY) + lz * Math.sin(rotY),
      iz - lx * Math.sin(rotY) + lz * Math.cos(rotY),
      rotY + localYaw,
      'chat',
    ];
    const loungeSeats = [
      islandSeat(wbCx - 0.2, wbCz - 13.5, 0.18, -1.05, -0.45, 0.8),
      islandSeat(wbCx - 0.2, wbCz - 13.5, 0.18, 1.05, -0.35, -1.55),
      islandSeat(wbCx - 0.1, wbCz, Math.PI - 0.16, -1.05, -0.45, 0.8),
      islandSeat(wbCx - 0.1, wbCz, Math.PI - 0.16, 1.05, -0.35, -1.55),
      islandSeat(wbCx - 0.2, wbCz + 13.5, 0.22, -1.05, -0.45, 0.8),
      islandSeat(wbCx - 0.2, wbCz + 13.5, 0.22, 1.05, -0.35, -1.55),
    ];
    loungeSeats.forEach(([sx, sz, syaw, role], idx) => {
      const circle = { count: 2, offset: idx * 1.4 };
      this.add(sx, sz, syaw, role, circle, idx % 2);
    });
    // Dynamic loops: Fred Shaw Plaza quads, Bldg 2 North Colonnade, Bldg 2 West Breezeway, and Pine Rockland Promenade!
    const b2N = b2.z - b2.d * 0.5;
    const b9E = b9.x + b9.w * 0.5;
    const wStartX = b9E + 2.5, wStartZ = b9.z + b9.d * 0.5 + 14.0;
    const wEndX = bR.x - 8.0, wEndZ = bR.z + bR.d * 0.5 + 7.2;
    const dxW = wEndX - wStartX;
    const loops = [
      route([[pl.x - 16, pl.z - 16], [pl.x + 12, pl.z - 16], [pl.x + 12, pl.z + 18], [pl.x - 16, pl.z + 18]]),
      route([[b2.x - 28, b2N - 1.4], [b2.x + 28, b2N - 1.4], [b2.x + 28, b2N - 4.4], [b2.x - 28, b2N - 4.4]]),
      route([[pl.x + 10, pl.z - 18], [pl.x - 18, pl.z - 18], [pl.x - 18, pl.z + 12], [pl.x + 10, pl.z + 12]]),
      route([[wbCx - 2.6, wbZ0 + 3.0], [wbCx + 2.6, wbZ0 + 3.0], [wbCx + 2.6, wbZ1 - 3.0], [wbCx - 2.6, wbZ1 - 3.0]]),
      route([
        [wStartX + 1.0, wStartZ - 2.0], [wStartX + dxW * 0.16 + 1.0, wStartZ - 26.0],
        [wStartX + dxW * 0.34 + 1.0, b9.z + 5.0], [wStartX + dxW * 0.56 + 1.0, wEndZ + 11.0],
        [wStartX + dxW * 0.78 + 1.0, wEndZ + 2.0], [wEndX, wEndZ - 0.8],
        [wEndX, wEndZ + 1.4], [wStartX + dxW * 0.78 - 1.0, wEndZ + 4.2],
        [wStartX + dxW * 0.56 - 1.0, wEndZ + 13.2], [wStartX + dxW * 0.34 - 1.0, b9.z + 7.2],
        [wStartX + dxW * 0.16 - 1.0, wStartZ - 24.0], [wStartX - 1.0, wStartZ],
      ]),
    ];
    loops.forEach((path, i) => {
      const length = path.getLength();
      const count = [4, 4, 3, 5, 8][i];
      for (let j = 0; j < count; j++) {
        const distance = length * ((j + [0.18,0.47,0.32,0.12,0.06][i]) / count);
        const p = path.getPoint(distance / length);
        const walker = this.add(p.x, p.z, 0, 'walk');
        Object.assign(walker, { path, length, distance, speed: [1.36,1.54,1.17,1.28,1.32][i] });
      }
    });
    const items = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({roughness: 0.64}), this.props.length);
    this.props.forEach(({matrix, color}, i) => {
      items.setMatrixAt(i, matrix);
      items.setColorAt(i, new THREE.Color(color));
    });
    items.receiveShadow = true;
    this.root.add(items);
    this.props.length = 0;
    // Keep a small patch of contact shade under each student, even in
    // the breezeways where there is no direct sun. One draw for the plaza.
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    const c=canvas.getContext('2d');
    const shade=c.createRadialGradient(32,32,0,32,32,32);
    shade.addColorStop(0,'rgba(24,14,24,.56)');
    shade.addColorStop(.45,'rgba(24,14,24,.27)');
    shade.addColorStop(1,'rgba(24,14,24,0)');
    c.fillStyle=shade;
    c.fillRect(0,0,64,64);
    const plane=new THREE.PlaneGeometry(1.36,1.04).rotateX(-Math.PI/2);
    this.contacts=new THREE.InstancedMesh(plane,new THREE.MeshBasicMaterial({
      map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
    }),this.students.length);
    this.contacts.frustumCulled=false;
    this.contactMatrix=new THREE.Matrix4();
    this.root.add(this.contacts);
  }

  add(x, z, yaw, role, circle, turn) {
    const id = this.students.length;
    const seated = !['walk','friend'].includes(role);
    const studying = role === 'notes' || role === 'laptop';
    const phase = (id * 0.618 + 0.3) % 1;
    const shirtColor = shirts[(id * 3) % shirts.length];
    const backpackColor = packs[id % packs.length];
    const initial = seated ? 'sit_idle' : role === 'walk' ? 'walk' : 'idle';
    const person = classmates.length ? classmates[id % classmates.length] : null;
    const actor = campusCharacters.createCharacter({
      name: person?.name || '',
      archetype: (id % 5 === 1 || id % 5 === 3) ? 'male' : 'female',
      shirtColor, backpackColor, withBackpack: !seated && id % 4 !== 0,
      heightScale: 0.95 + phase * 0.1, phaseOffset: phase,
      speedVariance: 0.88 + phase * 0.23, defaultAnim: initial,
    });
    const group = actor?.group || buildCharacterMesh({
      shirtColor, skinColor: skins[id % 4], hairColor: 0x30251e, backpackColor,
      prop: id % 3 === 0 ? 'headband' : null,
    });
    group.position.set(x, ground(x,z), z);
    group.rotation.y = yaw;
    group.traverse(obj => { if (obj.isMesh) obj.castShadow = false; });
    this.root.add(group);
    if (actor) {
      actor.controller.update(0.01);
      if (seated) {
        const hips = actor.modelRoot.getObjectByName('Hips');
        if (hips) actor.modelRoot.position.y += 0.72 - hips.getWorldPosition(goal).y;
      }
    }
    const student = { person, group, actor, role, phase, seated, studying, circle, turn, yaw, lag: 0 };
    this.students.push(student);
    return student;
  }

  desk({group, role}) {
    const add = (x,y,z,w,h,d,color,tilt=0) => {
      const matrix = new THREE.Matrix4().makeRotationX(tilt).setPosition(x,y,z);
      matrix.scale(new THREE.Vector3(w,h,d));
      group.updateMatrix();
      matrix.premultiply(group.matrix);
      this.props.push({matrix,color});
    };
    const top = 0.985 - group.position.y;
    if (role === 'laptop') {
      add(0,top+0.012,0.485,0.395,0.024,0.26,0xb4bdc8);
      add(0,top+0.026,0.53,0.35,0.005,0.13,0x273442);
      add(0,top+0.146,0.64,0.395,0.26,0.018,0x273442,0.2);
      add(0,top+0.146,0.629,0.36,0.224,0.005,0xa5d9f6,0.2);
      for (let i=0;i<5;i++) add(-0.035,top+0.217-i*0.029,0.638-i*0.006,0.22-i%3*0.045,0.009,0.004,0x254168,0.2);
    } else if (role === 'notes') {
      add(0,top+0.012,0.51,0.39,0.024,0.29,0x20428d);
      for (const x of [-0.094,0.094]) add(x,top+0.029,0.51,0.18,0.014,0.27,0xfff6de);
      for (let i=0;i<6;i++) add(0.09,top+0.037,0.59-i*0.028,0.14,0.002,0.004,0x556781);
      add(-0.185,top+0.048,0.486,0.012,0.012,0.16,0xd57826);
    } else {
      add(0.14,top+0.013,0.46,0.088,0.02,0.155,0x182334);
      add(0.14,top+0.025,0.46,0.072,0.005,0.13,0x4479af);
    }
  }

  addTargets(targets, player, viewBonus) {
    if (!this.root.visible) return;
    for (const s of this.students) {
      const pos = s.group.position;
      const distance = pos.distanceTo(player);
      if (!s.person || !s.group.visible || distance > 3.6) continue;
      targets.push({
        id: s.person.id, kind: 'classmate', data: s,
        label: 'Talk to ' + s.person.name + ' · ' + s.person.course.title,
        mobileLabel: '💬 ' + s.person.name,
        priority: 30 - distance * 3.6 + 1.4 * viewBonus(pos),
      });
    }
  }

  update(dt, elapsed, player, event) {
    this.talkTime = Math.max(0, (this.talkTime || 0) - dt);

    this.root.visible = Math.abs(player.x - (pl.x + 55)) < 245 && Math.abs(player.z - (pl.z + 30)) < 175;
    if (!this.root.visible) return;
    if (!this.contacts) return;
    this.contacts.count=0;
    this.contacts.instanceMatrix.needsUpdate=true;
    const festival = event?.locationName === 'Fred Shaw Plaza';
    for (const s of this.students) {
      const { group, actor, circle, phase, role } = s;
      const t = elapsed + phase * 12;
      let clip = 'idle';
      const engaged = this.speaker === s;
      if (engaged) {
        clip = s.seated ? (this.talkTime ? 'sit_talk' : 'sit_idle') : this.talkTime ? 'talk' : 'idle';
        const target = this.speakerAngle;
        const delta = target - group.rotation.y;
        const step = Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 6);
        if (!s.seated) group.rotation.y += step;
      } else if (s.path) {
        const near = group.position.distanceToSquared(player) < 1.3;
        const aheadPlayer = near && ((player.x - group.position.x) * Math.sin(group.rotation.y)
          + (player.z - group.position.z) * Math.cos(group.rotation.y) > 0);
        // Never allow walkers on the same loop to overtake or fuse into one another!
        let aheadPeer = false;
        for (const other of this.students) {
          if (other === s || other.path !== s.path) continue;
          const gap = (other.distance - s.distance + s.length) % s.length;
          if (gap > 0.01 && gap < 2.6) {
            aheadPeer = true;
            break;
          }
        }
        const blocked = aheadPlayer || aheadPeer;
        if (!blocked) s.distance = (s.distance + s.speed * dt) % s.length;
        const p = s.path.getPoint(s.distance / s.length);
        const look = s.path.getPoint(((s.distance + 0.32) % s.length) / s.length);
        group.position.set(p.x, ground(p.x,p.z), p.z);
        const turn = Math.atan2(look.x - p.x, look.z - p.z) - group.rotation.y;
        group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
        clip = blocked ? 'idle' : 'walk';
      } else if (s.studying) {
        clip = 'sit_idle';
      } else {
        const beat = (elapsed + circle.offset) / 4.3;
        const speaking = Math.floor(beat) % circle.count === s.turn && beat % 1 < 0.86;
        clip = s.seated ? (speaking ? 'sit_talk' : 'sit_idle')
          : speaking ? 'talk' : beat % 1 > 0.72 ? 'agree' : 'idle';
        if (!s.seated) {
          const delta = s.yaw + 0.15 * Math.sin(t * 0.87) - group.rotation.y;
          group.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 6);
        }
      }
      const distance = group.position.distanceTo(player);
      group.visible = engaged || distance < (this.mobile ? 31 : 52) && !(festival && role === 'friend' && group.position.x > pl.x + 2);
      if (!group.visible) continue;
      const pos=group.position;
      this.contacts.setMatrixAt(this.contacts.count++,this.contactMatrix.makeTranslation(pos.x,pos.y+.009,pos.z));
      s.lag += dt;
      if (s.lag < (distance > 24 ? 0.1 : distance > 12 ? 0.05 : 0)) continue;
      if (actor) {
        actor.controller.play(clip, {fadeDuration: 0.26});
        if (clip === 'walk') actor.controller.setTimeScale(s.speed / 1.42);
        actor.controller.update(s.lag, 0);
        if (engaged && s.seated && actor.bones.head) {
          const turn = this.speakerAngle - s.yaw;
          actor.bones.head.rotation.y += turn * 0.7;
          actor.bones.head.rotation.x -= 0.15;
          if (actor.bones.spine2) actor.bones.spine2.rotation.y += turn * 0.3;
        } else if (s.studying) {
          const { head, spine2, leftHand, rightHand } = actor.bones;
          const writing = role === 'notes';
          const typing = Math.sin(t * 1.6) < 0.7;
          if (head) head.rotation.x += (writing ? 0.47 : 0.28) + 0.08 * Math.sin(t);
          if (spine2) spine2.rotation.x += 0.18;
          const lift = 1.047 - group.position.y;
          reach(group, leftHand, 0.113, 0.39, lift + (typing ? 0.012 * Math.sin(13*t) : 0));
          reach(group, rightHand, writing ? -0.09 + 0.05 * Math.sin(t*2) : -0.102,
            writing ? 0.46 + 0.025 * Math.sin(t*4) : 0.395, lift + (typing ? 0.012 * Math.sin(15*t) : 0));
        }
      } else {
        const u = group.userData;
        const stride = clip === 'walk' ? 0.5 * Math.sin(t * 6.5) : 0;
        u.bodyRoot.position.y = s.seated ? 0.57 : 0.92 + Math.abs(stride) * 0.065;
        u.leftLeg.rotation.x = s.seated ? -1.5 : stride;
        u.rightLeg.rotation.x = s.seated ? -1.5 : -stride;
        u.leftKnee.rotation.x = u.rightKnee.rotation.x = s.seated ? 1.5 : 0.1;
        u.leftArm.rotation.x = s.seated ? -0.52 : -stride;
        u.rightArm.rotation.x = s.seated ? -0.52 : stride;
        u.leftElbow.rotation.x = s.seated ? -1 : -0.2;
        u.rightElbow.rotation.x = clip.endsWith('talk') ? -1.2 + 0.36 * Math.sin(t * 4) : u.leftElbow.rotation.x;
        u.headGrp.rotation.y = engaged && s.seated ? this.speakerAngle - s.yaw : 0;
        u.headGrp.rotation.x = (s.studying && !engaged ? 0.4 : 0) + 0.06 * Math.sin(t * 2);
      }
      s.lag = 0;
    }
  }
}
