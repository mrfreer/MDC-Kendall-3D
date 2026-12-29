// Sculpted 3D South Florida Reptile Species for MDC Kendall Campus
// 3 authentic Miami lizards:
// 1. Green Iguana (spiny dorsal crest, banded tail; goes belly-up cold-stunned on rare 54°F Miami Cold Fronts!)
// 2. Northern Curly-Tailed Lizard (zippy sidewalk sprinter with iconic upward-curled spiral tail!)
// 3. Brown Anole (territorial push-ups + bright flashing crimson-orange throat dewlap!)
import * as THREE from 'three';

function makeCurvedTail(points, rStart, rEnd, color, bandColor = null) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const segs = 12;
  const radSegs = 6;
  const geo = new THREE.TubeGeometry(curve, segs, 1.0, radSegs, false);
  const pos = geo.attributes.position;
  const ring = radSegs + 1;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  const colors = [];
  const baseC = new THREE.Color(color);
  const stripeC = new THREE.Color(bandColor ?? color);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, c);
    const r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));
    const col = bandColor && (i % 2 === 1) ? stripeC : baseC;
    for (let j = 0; j < ring; j++) {
      const idx = i * ring + j;
      v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
      colors.push(col.r, col.g, col.b);
    }
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
}

function addLegs(parent, legSpecs, mat) {
  const legs = [];
  for (const [x, y, z, len, rad] of legSpecs) {
    const sgn = Math.sign(x);
    const limb = new THREE.Group();
    limb.position.set(x, y, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.8, len, 6), mat);
    upper.rotation.z = sgn * -1.05;
    upper.position.set(sgn * len * 0.38, -len * 0.14, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(rad * 2.6, rad * 0.9, rad * 3.4), mat);
    foot.position.set(sgn * len * 0.72, -len * 0.36, rad * 0.8);
    limb.add(upper, foot);
    parent.add(limb);
    legs.push(limb);
  }
  return legs;
}

export function buildLizardMesh(speciesId) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  if (speciesId === 'iguana') {
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x3b9a43, roughness: 0.56 });
    const crestMat = new THREE.MeshStandardMaterial({ color: 0x76c954, roughness: 0.52 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xb7d98c, roughness: 0.7 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0x4db352, roughness: 0.5 });
    const dewlapMat = new THREE.MeshStandardMaterial({ color: 0x8ad662, roughness: 0.6, side: THREE.DoubleSide });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.12 });

    // Muscular scaly torso + paler belly + dark subtle crossbands
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.34, 6, 10), greenMat);
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(1.08, 1.0, 0.78);
    torso.position.set(0, 0.15, 0);
    torso.castShadow = true;
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.30, 5, 8), bellyMat);
    belly.rotation.x = Math.PI / 2;
    belly.position.set(0, 0.105, 0);
    bodyPivot.add(belly);

    // Iconic serrated dorsal crest spines running from neck to tail base
    const spineGeo = new THREE.ConeGeometry(0.018, 0.075, 4);
    for (let i = 0; i < 11; i++) {
      const sz = 0.24 - i * 0.048;
      const sh = 0.75 + Math.sin((i / 10) * Math.PI) * 0.45;
      const sp = new THREE.Mesh(spineGeo, crestMat);
      sp.position.set(0, 0.245, sz);
      sp.scale.set(1, sh, 1);
      sp.rotation.x = -0.22;
      bodyPivot.add(sp);
    }

    // Sculpted reptile head + hanging chin dewlap + bright dark eyes
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.19, 0.25);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.105, 0.18), headMat);
    skull.position.set(0, 0.02, 0.07);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 6), headMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.005, 0.20);
    const dewlap = new THREE.Mesh(new THREE.CircleGeometry(0.072, 10), dewlapMat);
    dewlap.rotation.y = Math.PI / 2;
    dewlap.position.set(0, -0.055, 0.06);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
      eye.position.set(s * 0.062, 0.045, 0.10);
      headPivot.add(eye);
    }
    headPivot.add(skull, snout, dewlap);
    bodyPivot.add(headPivot);

    // Long banded green-and-charcoal tail!
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.135, -0.22);
    const tail = makeCurvedTail(
      [[0, 0, 0], [0.05, -0.02, -0.26], [-0.04, -0.05, -0.54], [0.06, -0.06, -0.82]],
      0.065, 0.009, 0x3b9a43, 0x1f3a24
    );
    tailPivot.add(tail);
    bodyPivot.add(tailPivot);

    const legs = addLegs(bodyPivot, [
      [-0.10, 0.14, 0.16, 0.17, 0.026],
      [0.10, 0.14, 0.16, 0.17, 0.026],
      [-0.11, 0.14, -0.15, 0.19, 0.030],
      [0.11, 0.14, -0.15, 0.19, 0.030],
    ], greenMat);

    root.userData = { isLizard: true, kind: 'iguana', bodyPivot, headPivot, tailPivot, legs };
    return root;
  }

  if (speciesId === 'curly_tail') {
    const tanMat = new THREE.MeshStandardMaterial({ color: 0x9c8262, roughness: 0.72 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdcc8a4, roughness: 0.76 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x4a3b2a, roughness: 0.78 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.14, 5, 8), tanMat);
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(1.15, 1.0, 0.72);
    torso.position.set(0, 0.072, 0);
    bodyPivot.add(torso);

    // Cream dorsolateral stripes & dark speckling
    for (const s of [-1, 1]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.16), stripeMat);
      stripe.position.set(s * 0.034, 0.095, 0);
      bodyPivot.add(stripe);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.088, 0.10);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.10, 6), tanMat);
    head.rotation.x = Math.PI / 2 - 0.18;
    head.position.set(0, 0.018, 0.045);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.01, 5, 5), eyeMat);
      eye.position.set(s * 0.025, 0.03, 0.035);
      headPivot.add(eye);
    }
    headPivot.add(head);
    bodyPivot.add(headPivot);

    // Iconic curled-up spiral tail (rotates back flat when sprinting!)
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.072, -0.09);
    const curly = makeCurvedTail(
      [[0, 0, 0], [0, 0.055, -0.09], [0, 0.145, -0.105], [0, 0.185, -0.035], [0, 0.135, 0.005]],
      0.026, 0.007, 0x9c8262, 0x5c4732
    );
    tailPivot.add(curly);
    bodyPivot.add(tailPivot);

    const legs = addLegs(bodyPivot, [
      [-0.045, 0.068, 0.06, 0.08, 0.012],
      [0.045, 0.068, 0.06, 0.08, 0.012],
      [-0.05, 0.068, -0.06, 0.095, 0.014],
      [0.05, 0.068, -0.06, 0.095, 0.014],
    ], darkMat);

    root.scale.setScalar(1.32); // Slightly scaled up for crisp readability in 3rd-person view
    root.userData = { isLizard: true, kind: 'curly_tail', bodyPivot, headPivot, tailPivot, legs };
    return root;
  }

  // Default: Brown Anole (sleek bronze lizard with bright flashing crimson-orange throat dewlap!)
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x7c573a, roughness: 0.65 });
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0xb68d62, roughness: 0.72 });
  const dewlapMat = new THREE.MeshStandardMaterial({
    color: 0xf9411b, emissive: 0xd93812, emissiveIntensity: 0.25, roughness: 0.4, side: THREE.DoubleSide,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.15 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.125, 5, 8), bronzeMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.062, 0);
  const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.01, 0.13), ridgeMat);
  dorsal.position.set(0, 0.092, 0);
  bodyPivot.add(torso, dorsal);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.075, 0.088);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.095, 6), bronzeMat);
  head.rotation.x = Math.PI / 2;
  head.position.set(0, 0.008, 0.045);
  // Signature inflatable crimson-orange throat fan (dewlap)!
  const dewlap = new THREE.Mesh(new THREE.CircleGeometry(0.052, 10, -Math.PI * 0.5, Math.PI), dewlapMat);
  dewlap.rotation.y = Math.PI / 2;
  dewlap.rotation.x = Math.PI * 0.5;
  dewlap.position.set(0, -0.012, 0.03);
  dewlap.scale.set(1, 0.08, 1);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 5, 5), eyeMat);
    eye.position.set(s * 0.02, 0.02, 0.032);
    headPivot.add(eye);
  }
  headPivot.add(head, dewlap);
  bodyPivot.add(headPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.058, -0.085);
  const tail = makeCurvedTail(
    [[0, 0, 0], [0.02, -0.01, -0.10], [-0.015, -0.015, -0.22]],
    0.018, 0.004, 0x7c573a, 0x5c3e26
  );
  tailPivot.add(tail);
  bodyPivot.add(tailPivot);

  const legs = addLegs(bodyPivot, [
    [-0.034, 0.055, 0.05, 0.068, 0.009],
    [0.034, 0.055, 0.05, 0.068, 0.009],
    [-0.036, 0.055, -0.05, 0.078, 0.010],
    [0.036, 0.055, -0.05, 0.078, 0.010],
  ], bronzeMat);

  root.scale.setScalar(1.42);
  root.userData = { isLizard: true, kind: 'anole', bodyPivot, headPivot, tailPivot, dewlap, legs };
  return root;
}
