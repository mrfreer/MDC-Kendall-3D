import * as THREE from 'three';
import { campusCharacters } from './campusCharacters.js';

// Project the print in the two student meshes' rest pose, before skinning.
// Only the match owns these materials. Student maps, skeletons and UVs stay intact.
function kitMaterial(base, team, keeper, number, female, index) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.fillStyle = 'white';
  ctx.font = 'bold 21px Arial';
  ctx.fillText(team ? 'VISITORS' : 'SHARKS', 64, 27);
  ctx.font = '900 96px Arial';
  ctx.fillText(number, 64, 111, 115);
  const print = new THREE.CanvasTexture(canvas);
  const shirt = keeper ? (team ? 0xe29408 : 0x009465) : (team ? 0xd82c40 : 0x0956be);
  const mat = base.clone();
  mat.roughness = 0.84;
  mat.customProgramCacheKey = () => 'soccer-kit-v1';
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      printMap: { value: print },
      shirt: { value: new THREE.Color(shirt) },
      shorts: { value: new THREE.Color(team && !keeper ? 0xc6c2bf : 0x102042) },
      boots: { value: new THREE.Color([0x17212a, 0xff6423, 0xc4ccd1, 0xa6db1b][index % 4]) },
      stature: { value: female ? 1.788 : 1.839 },
    });
    shader.vertexShader = 'varying vec3 rest;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nrest = position;');
    shader.fragmentShader = `
      varying vec3 rest;
      uniform vec3 shirt, shorts, boots;
      uniform float stature;
      uniform sampler2D printMap;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float h = rest.y / stature;
      float side = abs(rest.x);
      vec3 kit = diffuseColor.rgb;
      if (side < .225 && h < .52) {
        kit = shorts;
        if (side > .158 && h > .32) kit = shirt;
        if (h < .31) kit = vec3(.016,.024,.045);
        if (h < .235) kit = shirt;
        if (abs(h-.216)<.005 || abs(h-.20)<.003 || abs(h-.317)<.004) kit = vec3(.57);
        if (h < .058) kit = boots;
        if (h < .014) kit = vec3(.012);
      } else if (h < .844 && (side < .184 || (h > .693 && side < .32))) {
        kit = shirt * (.86 + .12 * smoothstep(.52,.72,h));
        if (side > .153 && h < .69) kit *= .55;
        if (side > .19 && h < .71 || h > .822 && side > .11) kit = vec3(.58);
        vec2 uv = vec2(rest.x * sign(rest.z) * 4.4 + .5, (h-.626)*6.2);
        if (all(greaterThan(uv,vec2(0.))) && all(lessThan(uv,vec2(1.))))
          kit = mix(kit,vec3(.62),texture2D(printMap,uv).a);
      }
      // Soft vertical knit channels and a darker side panel on the jersey.
      if (h > .52 && h < .82 && side < .18) {
        kit *= .94 + .055 * sin(rest.x * 160.);
        kit *= 1. - .18 * smoothstep(.108, .158, side);
      }
      diffuseColor.rgb = kit;
    `);
  };
  mat.addEventListener('dispose', () => print.dispose());
  return mat;
}

export function createSquad(formations, fallback) {
  const resources = [];
  const players = formations.map((f, i) => {
    const female = i % 2 === 1;
    const actor = campusCharacters.createCharacter({
      archetype: female ? 'female' : 'male', withBackpack: false,
      heightScale: [1.04, .97, 1, .96, 1.02][i % 5], phaseOffset: i * .173,
    });
    const number = [1, 4, 5, 9, 11][i % 5];
    actor?.modelRoot.traverse(obj => {
      if (!obj.isSkinnedMesh) return;
      obj.material = kitMaterial(obj.material, f.team, f.role === 'gk', number, female, i);
      resources.push(obj.material, obj.skeleton);
    });
    const mesh = actor?.group || fallback(f, i);
    // Contact shadow or loading fallback belongs to this player alone.
    for (const child of mesh.children) {
      if (child.isMesh) resources.push(child.geometry, child.material);
    }
    mesh.name = (f.team ? 'Visitors ' : 'Sharks ') + number;
    return { ...f, mesh, controller: actor?.controller, phase: i * 1.1 };
  });
  return { players, dispose: () => resources.forEach(resource => resource.dispose()) };
}

// The receiver becomes the next passer. Evaluate both at the same match time
// so the ball meets each player's stride even after distance culling.
const pace = { idle: 1, walk: 1.45, jog: 2.9, run: 4.6 };
const passes = [1, 3, 4, 5, 6, 8, 9, 0, 2, 4, 7, 6, 3, 8];
export function playMatch(players, ball, center, t, dt, camera) {
  const beat = t / 2.35;
  const step = Math.floor(beat);
  const u = beat - step;
  const a = players[passes[step % passes.length]];
  const b = players[passes[(step + 1) % passes.length]];
  for (const p of players) {
    const keeper = p.role === 'gk';
    const x = t * .87 + p.phase;
    const z = t * .64 + p.phase;
    const dx = Math.cos(x) * (keeper ? 1.6 : 3.75);
    const dz = keeper ? 0 : -3.2 * Math.sin(z);
    const speed = Math.hypot(dx, dz);
    const pos = p.mesh.position;
    pos.set(center.x + p.ox + Math.sin(x) * (keeper ? 1.84 : 4.31),
      .055, center.z + p.oz + (keeper ? 0 : 5 * Math.cos(z)));
    const facing = keeper ? (p.team ? 0 : Math.PI) : Math.atan2(dx, dz);
    const yaw = p.mesh.rotation.y;
    const turn = facing - yaw;
    p.mesh.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
    if (!p.controller) continue;
    const clip = speed < .45 ? 'idle' : speed < 1.95 ? 'walk' : speed < 3.55 ? 'jog' : 'run';
    p.controller.play(clip, { fadeDuration: .18 });
    p.controller.setTimeScale(Math.max(.72, speed / pace[clip]));
    p.controller.update(dt, camera ? pos.distanceTo(camera) : 0);
  }
  ball.position.lerpVectors(a.mesh.position, b.mesh.position, u);
  const heading = a.mesh.rotation.y + Math.atan2(
    Math.sin(b.mesh.rotation.y - a.mesh.rotation.y),
    Math.cos(b.mesh.rotation.y - a.mesh.rotation.y)) * u;
  ball.position.x += .32 * Math.sin(heading);
  ball.position.z += .32 * Math.cos(heading);
  ball.position.y += .125 + (a.role === 'gk' || b.role === 'gk' ? 1.7 : .32) * 4 * u * (1-u);
  ball.rotation.x += dt * 12;
  ball.rotation.z -= dt * 7;
}
