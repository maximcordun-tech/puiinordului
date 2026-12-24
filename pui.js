/* Pui Corjeuți: a living lawn and the chick that stands in it (three.js, a classic script).
   Pajiste(THREE).stage(host, opts) draws the live scene; the other functions only pre-render still pictures. */
window.Pajiste = function (THREE) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ------------------------------------------------ down: shells that keep only the longer strands */
  function strandTexture(size) {
    const lo = document.createElement('canvas'); lo.width = lo.height = 48;
    const lg = lo.getContext('2d'), li = lg.createImageData(48, 48);
    for (let i = 0; i < 48 * 48; i++) { const v = 120 + Math.random() * 135; li.data[i * 4] = li.data[i * 4 + 1] = li.data[i * 4 + 2] = v; li.data[i * 4 + 3] = 255; }
    lg.putImageData(li, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); g.drawImage(lo, 0, 0, size, size);
    const img = g.getImageData(0, 0, size, size);
    for (let i = 0; i < size * size; i++) {
      const clump = img.data[i * 4] / 255;
      const v = Math.random() < 0.82 ? clump * (0.55 + Math.random() * 0.45) * 255 : Math.random() * 40;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 6);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    return t;
  }

  /* the coat by age: small and golden, half-grown and pale, grown and white */
  const COAT = [
    { base: 0xf0b228, tip: 0xffe07a, back: 0xd98b3a, size: 0.86, fluff: 1 },
    { base: 0xf1c863, tip: 0xfff0bd, back: 0xe3b173, size: 1.04, fluff: 0.9 },
    { base: 0xe9dfca, tip: 0xffffff, back: 0xe6d6bd, size: 1.24, fluff: 0.82 }
  ];

  function createChick() {
    const strands = strandTexture(512), SHELLS = 26, coats = [];
    function furry(geo, length, droop) {
      const g = new THREE.Group(), shells = [];
      const skin = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.25 }));
      skin.castShadow = skin.receiveShadow = true; g.add(skin);
      for (let i = 1; i <= SHELLS; i++) {
        const f = i / SHELLS;
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 1, alphaMap: strands, alphaTest: 0.08 + f * 0.8, envMapIntensity: 0.25 }));
        m.castShadow = i < 5; m.receiveShadow = i < 10; g.add(m); shells.push(m);
      }
      coats.push({ skin, shells, length, droop });
      return g;
    }
    const chick = new THREE.Group(), hopper = new THREE.Group(); chick.add(hopper);

    /* body and head in one soft shape */
    const HC = V(0, 0.6, 0.42), HR = 0.4, BR = V(0.6, 0.54, 0.7), C = V(0, 0.22, 0.12);
    function sdf(p) {
      const dB = (Math.hypot(p.x / BR.x, p.y / BR.y, p.z / BR.z) - 1) * BR.y;
      const dH = p.distanceTo(HC) - HR, k = 0.28, h = clamp(0.5 + 0.5 * (dH - dB) / k, 0, 1);
      return dH + (dB - dH) * h - k * h * (1 - h);
    }
    function surface(dir) {
      let lo = 0, hi = 1.6; const p = V(0, 0, 0);
      for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; p.copy(dir).multiplyScalar(m).add(C); if (sdf(p) < 0) lo = m; else hi = m; }
      return p.copy(dir).multiplyScalar(lo).add(C);
    }
    const geo = new THREE.SphereGeometry(1, 96, 72), pos = geo.attributes.position, d = V(0, 0, 0);
    const tone = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      d.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
      const s = surface(d); pos.setXYZ(i, s.x, s.y, s.z);
      tone[i * 2] = Math.min(0.7, Math.max(0, d.y) * Math.max(0, 0.5 - d.z * 0.6) * 0.9);
      tone[i * 2 + 1] = Math.min(0.75, Math.max(0, d.z * 0.7 - d.y * 0.5) * 1.1);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.count * 3), 3));
    geo.computeVertexNormals();
    const body = furry(geo, 0.2, 0.42);
    body.traverse((o) => { if (o.material) o.material.vertexColors = true; });
    body.position.y = 1; hopper.add(body);

    /* the head bends with the face, fading out toward the body */
    const NECK = V(0, 0.3, 0.3), head = new THREE.Group(); head.position.copy(NECK); body.add(head);
    const rest = Float32Array.from(pos.array), wts = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) wts[i] = smooth(-0.05, 0.6, rest[i * 3 + 1]) * smooth(-0.6, 0.3, rest[i * 3 + 2]);
    const qI = new THREE.Quaternion(), qW = new THREE.Quaternion(), vv = V(0, 0, 0), headOff = V(0, 0, 0);
    function bendHead() {
      for (let i = 0; i < pos.count; i++) {
        const w = wts[i], k = i * 3; if (!w) continue;
        qW.copy(qI).slerp(head.quaternion, w);
        vv.set(rest[k] - NECK.x, rest[k + 1] - NECK.y, rest[k + 2] - NECK.z).applyQuaternion(qW).add(NECK).addScaledVector(headOff, w);
        pos.setXYZ(i, vv.x, vv.y, vv.z);
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    }
    const face = (m) => { m.position.sub(NECK); head.add(m); return m; };
    const onHead = (x, y, z, out) => HC.clone().add(V(x, y, z).normalize().multiplyScalar(HR * out));

    const beakMat = new THREE.MeshPhysicalMaterial({ color: 0xe9a066, roughness: 0.5, clearcoat: 0.3 });
    const upper = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 24), beakMat);
    upper.rotation.x = Math.PI / 2; upper.scale.set(1.2, 1, 0.75); upper.position.copy(onHead(0, -0.05, 1, 1.36)); face(upper);
    const lower = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 24), beakMat);
    lower.rotation.x = Math.PI / 2 + 0.25; lower.scale.set(1.1, 1, 0.6); lower.position.copy(onHead(0, -0.18, 1, 1.3)); face(lower);

    const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x0d0f0b, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x4a2a10, roughness: 0.9 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0xe9a93a, roughness: 0.95 }), lids = [];
    for (const s of [-1, 1]) {
      const at = onHead(s * 0.5, 0.22, 0.85, 1.3), out = at.clone().sub(HC);
      const ring = new THREE.Mesh(new THREE.SphereGeometry(0.066, 24, 16), ringMat);
      ring.position.copy(at); ring.scale.set(1, 1, 0.5); ring.lookAt(out.clone().multiplyScalar(4).add(HC)); face(ring);
      const eyeAt = at.clone().add(out.clone().normalize().multiplyScalar(0.008));
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 24, 16), eyeMat); eye.position.copy(eyeAt); face(eye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      glint.position.copy(eyeAt).add(V(s * 0.01 + 0.015, 0.025, 0.045)); face(glint);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.064, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
      lid.position.copy(eyeAt); lid.rotation.x = -0.2; lid.visible = false; face(lid); lids.push(lid);
    }

    /* the comb and wattles come with age */
    const combMat = new THREE.MeshPhysicalMaterial({ color: 0xd2261b, roughness: 0.55, clearcoat: 0.2 }), comb = new THREE.Group();
    [[0.4, 0.05], [0.24, 0.078], [0.06, 0.09], [-0.12, 0.075], [-0.28, 0.052]].forEach(([z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), combMat);
      m.scale.set(0.42, 1.35, 0.85); m.position.copy(onHead(0, 1, z, 1.26)).sub(NECK); m.castShadow = true; comb.add(m);
    });
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), combMat);
      m.scale.set(0.6, 1.3, 0.6); m.position.copy(onHead(s * 0.15, -0.44, 0.9, 1.24)).sub(NECK); comb.add(m);
    }
    head.add(comb);

    const wings = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(s * 0.55, 1.12, 0.02); hopper.add(pivot);
      const wing = furry(new THREE.SphereGeometry(0.36, 32, 24), 0.14, 0.5);
      wing.scale.set(0.24, 0.55, 0.85); wing.position.set(s * 0.04, -0.12, -0.05); wing.rotation.x = 0.25;
      pivot.add(wing); wings.push(pivot);
    }

    const legMat = new THREE.MeshStandardMaterial({ color: 0xec9a78, roughness: 0.5 }), feet = [];
    for (const [x, zf] of [[-0.2, 0.12], [0.2, -0.04]]) {
      const foot = new THREE.Group(); foot.position.set(x, 0, zf); foot.userData.z = zf; hopper.add(foot); feet.push(foot);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.62, 14), legMat); leg.position.y = 0.31; leg.castShadow = true; foot.add(leg);
      const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), legMat); ankle.position.y = 0.035; foot.add(ankle);
      for (const a of [-0.55, 0, 0.55, Math.PI]) {
        const len = a === Math.PI ? 0.12 : 0.24;
        const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, len, 4, 8), legMat);
        toe.rotation.x = Math.PI / 2; toe.rotation.z = -a;
        toe.position.set(Math.sin(a) * len * 0.5, 0.025, Math.cos(a) * len * 0.5); toe.castShadow = true; foot.add(toe);
      }
    }

    /* g runs 0, 1, 2 with the three weights; everything in between is a blend */
    const mix = (key, g) => { const i = Math.min(1, Math.floor(g)); return new THREE.Color(COAT[i][key]).lerp(new THREE.Color(COAT[i + 1][key]), g - i); };
    const num = (key, g) => { const i = Math.min(1, Math.floor(g)); return COAT[i][key] + (COAT[i + 1][key] - COAT[i][key]) * (g - i); };
    let size = 1;
    function age(g) {
      g = clamp(g, 0, 2);
      const base = mix('base', g), tip = mix('tip', g), back = mix('back', g), root = base.clone().multiplyScalar(0.62), fluff = num('fluff', g);
      coats.forEach((c) => {
        c.skin.material.color.copy(root);
        c.shells.forEach((m, i) => {
          const f = (i + 1) / SHELLS;
          if (f < 0.35) m.material.color.copy(root).lerp(base, f / 0.35); else m.material.color.copy(base).lerp(tip, (f - 0.35) / 0.65);
          m.scale.setScalar(1 + f * c.length * fluff); m.position.y = -f * f * c.length * c.droop * fluff;
        });
      });
      const col = geo.attributes.color, white = new THREE.Color(0xffffff), chest = new THREE.Color(1.25, 1.35, 1.9).lerp(white, Math.min(1, g * 0.62)), k = new THREE.Color();
      for (let i = 0; i < pos.count; i++) { k.copy(white).lerp(back, tone[i * 2]).lerp(chest, tone[i * 2 + 1]); col.setXYZ(i, k.r, k.g, k.b); }
      col.needsUpdate = true;
      lidMat.color.copy(base);
      comb.scale.setScalar(Math.max(0.001, smooth(0.55, 1.9, g))); comb.visible = g > 0.56;
      size = num('size', g); chick.scale.setScalar(size);
    }
    age(0);

    let hopT = -1, lookT = -1, nextLook = 0, nextBlink = 1.5, blinkT = -1, yaw = 0, pitch = 0, roll = 0, tYaw = 0, tPitch = 0, tRoll = 0;
    let bodyYaw = 0.45, lastBend = '', stepPhase = 0, stepAmp = 0; chick.rotation.y = 0.45;
    const hw = V(0, 0, 0);
    function update(dt, t, gaze, idle) {
      const breath = Math.sin(t * 3.2) * 0.008;
      body.scale.set(1 + breath, 1 - breath * 0.5, 1 + breath);
      /* the hop: crouch, spring up with the wings out, land and settle */
      let lift = 0, squash = 0, flap = 0;
      if (hopT >= 0) {
        hopT += dt; const p = hopT / 0.75;
        if (p < 0.18) squash = Math.sin(p / 0.18 * Math.PI / 2) * 0.12;
        else if (p < 0.72) { const q = (p - 0.18) / 0.54; lift = Math.sin(q * Math.PI) * 0.4; squash = -Math.sin(q * Math.PI) * 0.06; flap = Math.sin(q * Math.PI * 6) * 0.6 + 0.5; }
        else { const q = (p - 0.72) / 0.28; squash = Math.sin(q * Math.PI) * 0.1 * (1 - q); }
        if (p >= 1) hopT = -1;
      }
      hopper.position.y = lift; hopper.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
      wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.18 + flap); });
      /* the gaze: short eased moves that hold; the body turns for what the head cannot reach */
      head.getWorldPosition(hw);
      const want = Math.atan2(gaze.x - hw.x, gaze.z - hw.z) - chick.rotation.y;
      const wantP = -Math.atan2(gaze.y - hw.y, Math.hypot(gaze.x - hw.x, gaze.z - hw.z));
      if (t > nextLook) {
        tYaw = clamp(want + (Math.random() - 0.5) * (idle ? 1.2 : 0.08), -0.55, 0.55);
        tPitch = clamp(wantP * 0.5 + (idle ? (Math.random() - 0.5) * 0.3 : 0), -0.22, 0.26);
        tRoll = Math.random() < 0.2 ? (Math.random() < 0.5 ? -1 : 1) * (0.06 + Math.random() * 0.06) : 0;
        lookT = t; nextLook = t + (idle ? 1.2 + Math.random() * 1.6 : 0.35 + Math.random() * 0.5);
      }
      const snap = Math.min(1, dt * 7);
      yaw += (tYaw - yaw) * snap; pitch += (tPitch - pitch) * snap; roll += (tRoll - roll) * snap;
      head.rotation.set(pitch, yaw, roll, 'YXZ');
      const thrust = lookT >= 0 ? Math.sin(Math.min(1, (t - lookT) / 0.35) * Math.PI) * 0.018 : 0;
      headOff.set(Math.sin(yaw) * thrust, -thrust * 0.3, Math.cos(yaw) * thrust); head.position.copy(NECK).add(headOff);
      if (Math.abs(want) > 0.35) bodyYaw += Math.sign(want) * Math.min(Math.abs(want) - 0.35, 1) * dt * 2.2;
      bodyYaw = clamp(bodyYaw, -0.95, 0.95);
      const turnErr = bodyYaw - chick.rotation.y, turning = Math.abs(turnErr) > 0.03 && hopT < 0;
      stepAmp += ((turning ? 1 : 0) - stepAmp) * Math.min(1, dt * 7);
      if (stepAmp > 0.02) stepPhase += dt * 10; else stepPhase = Math.round(stepPhase / Math.PI) * Math.PI;
      chick.rotation.y += turnErr * Math.min(1, dt * 3 * (0.3 + 0.7 * Math.abs(Math.sin(stepPhase))));
      feet.forEach((f, i) => {
        const up = Math.max(0, Math.sin(stepPhase + i * Math.PI)) * stepAmp;
        f.position.y = up * 0.1; f.position.z = f.userData.z + Math.sin(stepPhase + i * Math.PI) * 0.035 * stepAmp;
        f.rotation.x = (lift > 0.05 ? 0.35 : 0) - up * 0.45;
      });
      hopper.rotation.z = Math.sin(stepPhase) * 0.06 * stepAmp + Math.sin(t * 0.9) * 0.012 + Math.sin(t * 2.3) * 0.004 - Math.sign(turnErr) * 0.03 * stepAmp;
      hopper.rotation.x = pitch * 0.18; body.position.y = 1 - Math.abs(Math.sin(stepPhase)) * 0.03 * stepAmp;
      const key = yaw.toFixed(3) + pitch.toFixed(3) + roll.toFixed(3) + thrust.toFixed(3);
      if (key !== lastBend) { lastBend = key; bendHead(); }
      if (t > nextBlink && blinkT < 0) { blinkT = t; nextBlink = t + 2 + Math.random() * 3; }
      let lid = 0.05;
      if (blinkT >= 0) { const q = (t - blinkT) / 0.18; lid = 0.05 + Math.sin(Math.min(q, 1) * Math.PI) * 1.05; if (q >= 1) blinkT = -1; }
      lids.forEach((l) => { l.scale.y = lid; l.visible = lid > 0.12; });
      return lift;
    }
    function pose(y, p, r, turn) { head.rotation.set(p, y, r, 'YXZ'); chick.rotation.y = turn; bendHead(); }
    return { group: chick, hopper, age, update, pose, sleep() { lids.forEach((l) => { l.geometry = new THREE.SphereGeometry(0.066, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.64); l.visible = true; l.scale.set(1, 1, 1.03); l.rotateX(0.55); }); }, hop() { if (hopT < 0) { hopT = 0; return true; } return false; } };
  }

  /* ------------------------------------------------ the lawn: every blade is one instance, moved by wind, by the pointer and by the chick's feet */
  const hill = (z) => { const d = Math.max(0, -1.2 - z); return -0.03 * d * d; };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const SUN = V(-1.9, 8, 4.8);
  function lawn(o) {
    const blade = new THREE.InstancedBufferGeometry(), S = o.seg || 4, v = [], idx = [];
    for (let i = 0; i <= S; i++) { const t = i / S; if (i === S) v.push(0, 1, 0); else v.push(-0.5, t, 0, 0.5, t, 0); }
    for (let i = 0; i < S - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } idx.push(S * 2 - 2, S * 2 - 1, S * 2);
    blade.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); blade.setIndex(idx);
    const at = [], ra = [], n = o.count;
    for (let i = 0; i < n; i++) {
      const x = o.x0 + rnd() * (o.x1 - o.x0), z = o.z0 + Math.pow(rnd(), o.near || 0.8) * (o.z1 - o.z0), tuft = 0.5 + 0.5 * Math.sin(x * 2.3 + Math.sin(z * 1.9) * 1.7) * Math.cos(z * 1.4 + x * 0.6);
      const h = (o.low + (o.high - o.low) * (0.3 * rnd() + 0.45 * tuft + 0.25 * rnd() * rnd())) * (rnd() < 0.05 ? 1.3 : 1);
      const put = (px) => { at.push(px, hill(z), z, h); ra.push(rnd() * 6.283, 0.1 + rnd() * 0.5, tuft * 0.5 + rnd() * 0.5, rnd() * 6.283); };
      put(x); if (o.tile) { const s = seed; seed = s; put(x + (x < (o.x0 + o.x1) / 2 ? 1 : -1) * o.tile); const k = ra.length; for (let j = 0; j < 4; j++) ra[k - 4 + j] = ra[k - 8 + j]; }
    }
    blade.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); blade.setAttribute('ra', new THREE.InstancedBufferAttribute(new Float32Array(ra), 4)); blade.instanceCount = at.length / 4;
    const u = { time: { value: 0 }, push: { value: V(0, 0, 0) }, foot: { value: new THREE.Vector4(0, 0, o.foot || 0, 0) }, wide: { value: o.wide || 0.05 }, calm: { value: o.calm ?? 1 }, still: { value: o.tile ? 1 : 0 } };
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: `
      attribute vec4 at; attribute vec4 ra; uniform float time; uniform vec3 push; uniform vec4 foot; uniform float wide; uniform float calm; varying vec3 vC; varying float vS; varying float vT;
      void main() {
        float t = position.y, h = at.w; vec2 d = at.xz;
        float gust = sin(d.x * .7 + d.y * .45 - time * 1.15) * .5 + .5;
        float w = (gust * .55 + sin(d.x * 2.3 - time * 2.4 + ra.w) * .12) * calm;
        vec2 b = vec2(cos(ra.x), sin(ra.x)) * ra.y + vec2(w * .75, w * .16);
        vec2 q = d - push.xy; float pd = dot(q, q); b += q / (sqrt(pd) + .001) * push.z * exp(-pd * 1.1) * 1.5;
        vec2 f = d - foot.xy; float fd = length(f), nearF = foot.z > 0. ? 1. - smoothstep(foot.z * .5, foot.z * 1.5, fd) : 0.; b += f / (fd + .001) * nearF * .9; h *= 1. - nearF * .55 * step(-.35, f.y) - nearF * .2;
        float k = t * t, L = min(1., length(b) * .55);
        vec2 side = normalize(vec2(1., 0.) + vec2(cos(ra.x * 1.7), sin(ra.x * 1.7)) * .55);
        float wd = wide * (.6 + .5 * ra.z) * (1. - t * t * t * .9);
        vec3 p = vec3(d.x, at.y, d.y); p.xz += b * h * k * .8 + side * position.x * wd; p.y += h * t * (1. - L * .38 * t);
        vec3 root = vec3(.018, .062, .008), mid = mix(vec3(.075, .215, .016), vec3(.115, .27, .024), ra.z), tip = mix(vec3(.30, .52, .055), vec3(.52, .66, .13), ra.z * ra.z);
        vec3 c = mix(root, mid, smoothstep(0., .5, t)); c = mix(c, tip, smoothstep(.42, 1., t));
        c *= .82 + .36 * gust * calm + .1 * sin(ra.w);
        float back = smoothstep(-1.5, -7.5, d.y); c = mix(c, vec3(.36, .56, .18), back * .5);
        vec2 s = (d - foot.xy - vec2(.42, -.3) * step(.01, foot.z)) / vec2(1.05, .7); float sh = foot.z > 0. ? 1. - smoothstep(.45, 1.15, length(s)) : 0.; c *= 1. - sh * .55 * (1. - t * .5);
        vC = c; vS = position.x; vT = t; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`, fragmentShader: `
      varying vec3 vC; varying float vS; varying float vT;
      void main() { float rib = 1. - smoothstep(0., .5, abs(vS)) * .22; gl_FragColor = vec4(vC * rib * (.94 + .12 * step(0., vS)), 1.); 
        #include <colorspace_fragment>
      }` });
    const m = new THREE.Mesh(blade, mat); m.frustumCulled = false; return { mesh: m, u };
  }
  function soil(x, z0, z1) {
    const g = new THREE.PlaneGeometry(x * 2, z1 - z0, 1, 40); g.rotateX(-Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getZ(i)) - 0.01);
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2c4a12 }));
  }
  function daisy() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); for (let i = 0; i < 15; i++) { g.save(); g.rotate(i / 15 * 6.283); g.fillStyle = i % 2 ? '#ffffff' : '#eef1ea'; g.beginPath(); g.ellipse(0, -38, 8.5, 23, 0, 0, 7); g.fill(); g.restore(); } const r = g.createRadialGradient(-4, -5, 2, 0, 0, 19); r.addColorStop(0, '#ffd84a'); r.addColorStop(1, '#e79a10'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function daisies(list) {
    const m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ map: daisy(), alphaTest: 0.5, side: THREE.DoubleSide }), list.length), o = new THREE.Object3D();
    list.forEach(([x, z, y, s, a], i) => { o.position.set(x, hill(z) + y, z); o.rotation.set(-0.75 + a * 0.35, a, a * 2); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color().setScalar(0.9 + (a + 1) * 0.05)); }); return m;
  }

  function lights(scene, renderer) {
    scene.add(new THREE.HemisphereLight(0xf1f8ff, 0xd8cf8c, 1.0));
    const sun = new THREE.DirectionalLight(0xfff0cf, 2.75); sun.position.copy(SUN); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.01;
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 4, bottom: -3, near: 1, far: 20 }); scene.add(sun);
    const back = new THREE.DirectionalLight(0xe3f2ff, 1.7); back.position.set(4, 4, -5); scene.add(back);
    const room = new THREE.Scene(), box = (c, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); room.add(m); };
    room.background = new THREE.Color(0xa9dcfb); box(new THREE.Color(4.5, 4.5, 4.2), -5, 5, 3, 3, 4, 0.3); box(0xa3a860, 0, -4, 0, 20, 0.3, 20);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, 0.03).texture; scene.environmentIntensity = 0.7; pm.dispose();
  }
  function makeRenderer(save) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!save, powerPreference: 'high-performance' });
    r.debug.checkShaderErrors = !!save; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; return r;
  }
  /* the framing depends on the height alone, so the still picture and the live scene line up on every screen */
  const SPAN = 5.5, FOV = 24;
  function frameCamera(cam, w, h) { const tall = w < 700 && h > w, s = tall ? 6.3 : SPAN, y = tall ? 2.42 : 2.08; cam.fov = FOV; cam.aspect = w / h; const d = s / 2 / Math.tan(FOV / 2 * Math.PI / 180); cam.position.set(0, y + 0.53, d); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); }

  function meadow(scene, wide, count) {
    seed = 11; scene.add(soil(14, -9, 6)); const l = lawn({ count, x0: -wide, x1: wide, z0: -7.4, z1: 4.4, low: 0.2, high: 0.62, near: 0.78, wide: 0.052, foot: 0.62 }); scene.add(l.mesh);
    const f = []; for (let i = 0; i < 46; i++) { const x = (rnd() * 2 - 1) * Math.min(wide, 7), z = -6 + rnd() * 8.6; if (Math.hypot(x, z) > 1.3) f.push([x, z, 0.42 + rnd() * 0.2, 0.13 + rnd() * 0.07, rnd() * 2 - 1]); } scene.add(daisies(f)); return l;
  }

  function stage(host, opts) {
    const small = innerWidth < 700, renderer = makeRenderer(opts.save); renderer.setPixelRatio(opts.dpr || Math.min(devicePixelRatio, small ? 1.6 : 1.5)); host.appendChild(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100); lights(scene, renderer);
    const chick = createChick(); scene.add(chick.group); const cvs = renderer.domElement;
    let aspect = Math.max(1, host.clientWidth / host.clientHeight); const l = meadow(scene, Math.min(9.5, 2.2 + aspect * 3.3), opts.count || (small ? 11000 : 26000));
    let prep = false; function size() { const w = host.clientWidth, h = host.clientHeight; if (prep || !w || !h) return; renderer.setSize(w, h, false); frameCamera(camera, w, h); if (opts.still !== undefined) renderer.render(scene, camera); }
    size(); new ResizeObserver(size).observe(host);
    let target = opts.start || 0, g = target, vg = 0; chick.age(g);
    if (opts.still !== undefined) { chick.age(opts.still); g = opts.still; l.u.foot.value.z = 0.5 + g * 0.1; l.u.time.value = 2; chick.pose(0.12, 0.02, 0, 0.35); if (opts.empty) { chick.group.visible = false; l.u.foot.value.z = 0; } renderer.render(scene, camera); return { canvas: cvs }; }
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), gaze = V(0.6, 2, 7), plane = new THREE.Plane(V(0, 0, 1), -2.2), ground = new THREE.Plane(V(0, 1, 0), -0.25), spot = V(0, 0, 0), hit = V(0, 0, 0);
    let mouse = false, over = false, last = 0, force = 0;
    const aim = (e) => { const r = cvs.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    const onChick = () => ray.intersectObject(chick.hopper, true).length > 0;
    const brush = () => { if (ray.ray.intersectPlane(ground, hit) && hit.z > -6 && hit.z < 5) { spot.copy(hit); force = 1; } };
    addEventListener('pointermove', (e) => { if (!visible) return; const inside = aim(e); ray.ray.intersectPlane(plane, gaze); mouse = true; last = performance.now(); if (inside) brush(); const h = inside && e.pointerType === 'mouse' && onChick(); if (h && !over) chick.hop(); over = h; (opts.hit || host).style.cursor = h ? 'pointer' : ''; }, { passive: true });
    (opts.hit || host).addEventListener('click', (e) => { aim(e); brush(); if (onChick()) chick.hop(); });
    let visible = true, dead = false; new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(host);
    const clock = new THREE.Clock(), p = l.u.push.value;
    function draw() {
      const dt = Math.min(clock.getDelta(), 0.04), t = clock.elapsedTime;
      if (Math.abs(target - g) > 0.002 || Math.abs(vg) > 0.002) { vg += ((target - g) * 60 - vg * 11) * dt; g += vg * dt; chick.age(g); }
      const lift = chick.update(dt, t, gaze, !mouse || performance.now() - last > 4000);
      p.x += (spot.x - p.x) * Math.min(1, dt * 9); p.y += (spot.z - p.y) * Math.min(1, dt * 9); p.z += (force - p.z) * Math.min(1, dt * 5); force *= Math.exp(-dt * 0.9);
      l.u.time.value = t; l.u.foot.value.z = (0.5 + g * 0.1) * (1 - Math.min(0.75, lift * 1.6)); renderer.render(scene, camera);
    }
    function frame() { if (dead) return; requestAnimationFrame(frame); if (visible) draw(); else clock.getDelta(); }
    /* the graphics chip gets the scene in small pieces, unseen, each one only after the last is finished: scrolling never waits for it */
    const gl = renderer.getContext(), nap = () => new Promise((ok) => setTimeout(ok, 2));
    const finished = async () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let s = gl.TIMEOUT_EXPIRED; s === gl.TIMEOUT_EXPIRED && !dead;) { await nap(); s = gl.clientWaitSync(f, 0, 0); } gl.deleteSync(f); };
    (async () => {
      prep = true; try { await renderer.compileAsync(scene, camera); } catch (e) {}
      const kinds = new Map(); scene.traverse((o) => { if (!o.isMesh) return; const m = [].concat(o.material)[0], k = renderer.properties.get(m).currentProgram || m; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(o); });
      const groups = [...kinds.values()], put = (list, n) => list.forEach((o) => o.layers.set(n)); renderer.setSize(48, 48, false); groups.forEach((list) => put(list, 1));
      for (const list of groups) { put(list, 0); renderer.render(scene, camera); await finished(); put(list, 1); }
      groups.forEach((list) => put(list, 0)); prep = false; size();
      /* a slow device gets fewer pixels and thinner grass before anything is shown */
      let ms = 0; for (let i = 0; i < 5; i++) { const t0 = performance.now(); draw(); await finished(); if (i) ms += (performance.now() - t0) / 4; if (i && ms > 120) break; }
      if (ms > 28) { renderer.setPixelRatio(Math.min(1, devicePixelRatio)); size(); l.mesh.geometry.instanceCount = Math.round(l.mesh.geometry.instanceCount * (ms > 60 ? 0.5 : 0.7)); l.u.wide.value *= ms > 60 ? 1.3 : 1.15; draw(); await finished(); }
      if (dead) return; if (opts.ready) opts.ready(ms); frame();
    })();
    cvs.addEventListener('webglcontextlost', () => { dead = true; host.classList.remove('live'); });
    return { weigh(n) { if (n !== target) { target = n; chick.hop(); } }, hop: chick.hop, canvas: cvs };
  }

  /* ------------------------------------------------ still pictures, rendered once */
  const save = (r, q) => { const url = r.domElement.toDataURL('image/webp', q); r.dispose(); r.forceContextLoss(); return url; };
  /* a strip of lawn whose two ends meet */
  function strip(w, h, tall) {
    const r = makeRenderer(true); r.setPixelRatio(1); r.setSize(w, h, false); const scene = new THREE.Scene(), n = 12, hh = n * h / w; seed = 23;
    const cam = new THREE.OrthographicCamera(-n / 2, n / 2, hh, 0, 0.1, 40); cam.position.set(0, 0, 14);
    const l = lawn({ count: 5200, x0: -n / 2, x1: n / 2, z0: -1.1, z1: 0.9, low: hh * 0.34, high: hh * (tall || 0.92), wide: 0.075, tile: n, calm: 0.8, seg: 7 }); l.u.time.value = 0; scene.add(l.mesh); r.render(scene, cam); return save(r, 0.84);
  }
  function asleep(w, h, stageNo, p) {
    const r = makeRenderer(true); r.setPixelRatio(2); r.setSize(w, h, false); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, w / h, 0.1, 100); lights(scene, r);
    const c = createChick(); c.age(stageNo); c.group.scale.setScalar(1); c.pose(p[0], p[1], p[2], p[3]); c.sleep(); scene.add(c.group); cam.position.set(0, 2, 7.2); cam.lookAt(0, 1.08, 0); r.render(scene, cam); return save(r, 0.86);
  }
  function paint(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return c; }
  /* the box, rendered once in two layers so that chicks can sit between them: 'back' (inside and flaps) and 'front' */
  function carton(w, h, layer, big) {
    const renderer = makeRenderer(true); renderer.setPixelRatio(1); if (big) renderer.setSize(big[2], big[3], false); else renderer.setSize(w, h, false);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, w / h, 0.1, 100); lights(scene, renderer);
    const fibre = paint(512, (g, S) => { g.fillStyle = '#c79560'; g.fillRect(0, 0, S, S); for (let i = 0; i < 9000; i++) { const l = Math.random() < 0.5; g.strokeStyle = l ? 'rgba(255,232,196,.10)' : 'rgba(92,54,18,.10)'; g.lineWidth = 0.6 + Math.random(); const x = Math.random() * S, y = Math.random() * S, a = Math.random() * 6.3, L = 2 + Math.random() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } for (let x = 0; x < S; x += 8) { g.fillStyle = 'rgba(80,45,12,.045)'; g.fillRect(x, 0, 3, S); } });
    const tx = new THREE.CanvasTexture(fibre); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; tx.repeat.set(0.45, 0.45);
    const card = new THREE.MeshStandardMaterial({ map: tx, bumpMap: tx, bumpScale: 0.6, roughness: 0.94, envMapIntensity: 0.3 });
    const W = 3.6, H = 1.75, D = 2.1, T = 0.05;
    const slab = (sw, sh, holes) => { const s = new THREE.Shape(); s.moveTo(-sw / 2, 0); s.lineTo(sw / 2, 0); s.lineTo(sw / 2, sh); s.lineTo(-sw / 2, sh); s.closePath(); (holes || []).forEach(([x, y, r]) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p); }); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 40 }), card); m.castShadow = m.receiveShadow = true; return m; };
    const add = (m, on) => { if (!on) { m.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); } scene.add(m); return m; };
    const isBack = layer === 'back';
    const front = slab(W, H, [[-1.48, 0.62, 0.11], [-1.48, 1.08, 0.11], [1.48, 0.62, 0.11], [1.48, 1.08, 0.11]]); front.position.z = D / 2 - T; add(front, !isBack);
    if (isBack) {
      const back = slab(W, H); back.position.z = -D / 2; add(back, true);
      for (const s of [-1, 1]) { const side = slab(D, H); side.rotation.y = Math.PI / 2; side.position.set(s * (W / 2 - T / 2) - T / 2, 0, 0); add(side, true); const flap = slab(D * 0.96, 0.92); flap.rotation.order = 'YXZ'; flap.rotation.y = s * Math.PI / 2; flap.rotation.x = 0.78; flap.position.set(s * (W / 2), H, 0); add(flap, true); }
      const bf = slab(W * 0.97, 0.95); bf.rotation.x = -0.62; bf.position.set(0, H, -D / 2 + 0.02); add(bf, true);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), card); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; floor.receiveShadow = true; scene.add(floor);
    } else { const dark = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.96, H * 0.8), new THREE.MeshBasicMaterial({ color: 0x3a2410 })); dark.position.set(0, H * 0.45, D / 2 - T - 0.12); scene.add(dark); }
    cam.position.set(0, 3.5, 11.2); cam.lookAt(0, 1.12, 0); if (big) cam.setViewOffset(w, h, ...big); cam.updateMatrixWorld();
    if (layer === 'where') { cam.clearViewOffset(); const at = (x, y, z) => { const v = V(x, y, z).project(cam); return [Math.round((v.x + 1) * 5000) / 100, Math.round((v.y + 1) * 5000) / 100]; }; const o = { frontTL: at(-W / 2, H, D / 2), frontTR: at(W / 2, H, D / 2), frontBL: at(-W / 2, 0, D / 2), backTop: at(-W / 2, H, -D / 2) }; renderer.dispose(); return JSON.stringify(o); }
    renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/webp', 0.88); renderer.dispose(); renderer.forceContextLoss(); return url;
  }
  return { stage, strip, asleep, carton };
};
