import * as T from "./vendor/three.js";
import {
  doors,
  marks,
  barrels,
  blocks,
  rooms,
  panels,
  cell,
  shelters,
  dist,
} from "./map.js";
export function renderer(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: false });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(73, 1, 0.045, 54);
  function resize() {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    gl.setSize(Math.round(360 * cam.aspect), 360, false);
  }
  resize();
  addEventListener("resize", resize);
  scene.background = new T.Color(0x030509);
  scene.fog = new T.FogExp2(0x030509, 0.099);
  scene.add(cam, new T.HemisphereLight(0xb4c9ff, 0x89715c, 0.111));
  const sun = new T.DirectionalLight(0xa6c8ef, 0.061);
  sun.position.set(6, 10, -5);
  scene.add(sun);
  const lamp = new T.SpotLight(0xffebc6, 39, 18, 0.34, 0.34, 1.48);
  cam.add(lamp, lamp.target);
  lamp.position.set(0.13, -0.11, 0);
  lamp.target.position.set(0, 0, -8);
  const cube = new T.BoxGeometry();
  // Pixel masonry and wood grain, batched per sector for frustum culling.
  function texture(brick) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const seam = brick
          ? y % 16 === 0 || (x + 16 * (Math.floor(y / 16) % 2)) % 32 === 0
          : x % 32 === 0;
        const l = seam
          ? 85
          : 197 +
            Math.random() * 25 +
            Math.sin(brick ? Math.floor(y / 16) * 8 : x * 5 + y * 0.06) * 14;
        g.fillStyle = "rgb(" + l + "," + l + "," + l + ")";
        g.fillRect(x, y, 1, 1);
      }
    const t = new T.CanvasTexture(c);
    t.magFilter = T.NearestFilter;
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  const mats = [
    new T.MeshLambertMaterial({ map: texture(true) }),
    new T.MeshLambertMaterial({ map: texture(false) }),
    new T.MeshBasicMaterial(),
  ];
  for (const d of marks) {
    const dirt = d.m < 4;
    d.x += Math.random() * 0.38;
    d.z += Math.random() * 0.38;
    blocks.push({
      x: d.x,
      z: d.z,
      w: dirt ? 0.37 : 0.25,
      d: dirt ? 0.28 : 0.34,
      h: 0.009,
      y: 0.026,
      c: dirt ? 0x501e18 : 0x938977,
    });
  }
  const batches = rooms.map(() => [[], [], []]);
  for (const b of blocks)
    batches[cell({ x: Math.min(111.9, b.x), z: Math.min(111.9, b.z) })][
      b.c === 0xff9635 ? 2 : Math.max(b.w, b.d) > 3 ? 0 : 1
    ].push(b);
  for (const groups of batches) {
    groups.forEach((g, i) => {
      if (!g.length) return;
      const m = new T.InstancedMesh(cube, mats[i], g.length);
      g.forEach((b, j) => {
        m.setMatrixAt(
          j,
          new T.Matrix4()
            .makeScale(b.w, b.h, b.d)
            .setPosition(b.x, b.y + b.h / 2, b.z),
        );
        m.setColorAt(j, new T.Color(b.c));
      });
      scene.add(m);
    });
  }
  for (const [y, radius, height, color] of [
    [0.82, 0.8, 1.64, 0x73492e],
    [0.23, 0.84, 0.13, 0x333236],
    [1.39, 0.84, 0.13, 0x333236],
  ]) {
    const m = new T.InstancedMesh(
      new T.CylinderGeometry(radius, radius, height, 10),
      new T.MeshLambertMaterial({ color }),
      barrels.length,
    );
    barrels.forEach((b, i) =>
      m.setMatrixAt(i, new T.Matrix4().makeTranslation(b.x, y, b.z)),
    );
    scene.add(m);
  }
  function part(parent, x, y, z, w, h, d, c, lit = false) {
    const m = new T.Mesh(
      cube,
      lit
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshLambertMaterial({ color: c }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  function actor(nun, id) {
    const g = new T.Group();
    scene.add(g);
    const coat = nun
      ? 0x211c22
      : [0xa27552, 0x647d89, 0x63745b, 0x8c5450, 0xab9f7e][id];
    part(g, 0, 1.13, 0, 0.62, 0.92, 0.4, coat);
    for (const sign of [-1, 1]) {
      part(g, 0.39 * sign, 1.08, 0, 0.17, 0.89, 0.23, coat);
      part(g, 0.39 * sign, 0.6, 0, 0.12, 0.19, 0.16, 0xac8873);
      part(g, 0.16 * sign, 0.39, 0, 0.23, 0.78, 0.28, coat);
    }
    if (nun) {
      const robe = new T.Mesh(
        new T.CylinderGeometry(0.28, 0.61, 1.46, 7),
        new T.MeshLambertMaterial({ color: coat }),
      );
      robe.position.y = 0.76;
      g.add(robe);
      part(g, 0, 1.89, -0.12, 0.73, 1.18, 0.54, coat);
      part(g, 0, 1.87, 0.11, 0.58, 0.87, 0.36, 0xc0ad8e);
      part(g, 0, 1.94, 0.27, 0.39, 0.54, 0.22, 0x4c3733);
      for (const sign of [-1, 1])
        part(g, 0.105 * sign, 2, 0.395, 0.067, 0.034, 0.023, 0xff6038, true);
      part(g, 0, 1.8, 0.397, 0.09, 0.18, 0.02, 0x160c0c);
      part(g, 0, 1.2, 0.237, 0.04, 0.32, 0.05, 0xd7b565);
      part(g, 0, 1.25, 0.242, 0.19, 0.04, 0.05, 0xd7b565);
      part(g, 0.39, 0.53, 0.27, 0.07, 0.45, 0.54, 0x956654);
    } else {
      part(g, 0, 1.71, 0, 0.37, 0.45, 0.37, 0xbd9070);
      part(g, 0, 1.91, -0.03, 0.41, 0.16, 0.41, 0x322c27);
      part(g, 0, 1.22, -0.23, 0.32, 0.08, 0.04, 0xf6c783, true);
      g.torch = part(g, 0.33, 1.16, 0.22, 0.11, 0.11, 0.1, 0xffffbf, true);
    }
    return g;
  }
  const sister = actor(true),
    people = Array.from({ length: 5 }, (_, i) => actor(false, i));
  // Map the uploaded portrait onto the hood, using the face region of the photo.
  const faceMap = new T.TextureLoader().load("./media/sestra.webp");
  faceMap.colorSpace = T.SRGBColorSpace;
  faceMap.offset.set(320 / 711, 1 - 229 / 752);
  faceMap.repeat.set(122 / 711, 160 / 752);
  const face = new T.Mesh(
    new T.PlaneGeometry(0.53, 0.69),
    new T.MeshBasicMaterial({ map: faceMap }),
  );
  face.position.set(0, 1.94, 0.43);
  sister.add(face);
  const mouth = new T.Mesh(
    new T.SphereGeometry(1, 12, 8),
    new T.MeshBasicMaterial({ color: 0x0a0204 }),
  );
  mouth.position.set(0.014, 1.789, 0.438);
  mouth.scale.set(0.088, 0.035, 0.017);
  sister.add(mouth);
  const arms = [];
  for (const a of [-1, 1]) {
    part(sister, a * 0.092, 2.016, 0.443, 0.017, 0.018, 0.01, 0xfffee1, true);
    const veil = part(
      sister,
      a * 0.365,
      1.77,
      0.13,
      0.25,
      1.25,
      0.62,
      0x100e13,
    );
    veil.rotation.z = a * 0.21;
    const arm = new T.Group();
    sister.add(arm);
    arm.position.set(0.4 * a, 1.51, 0.1);
    part(arm, 0, -0.4, 0, 0.24, 0.85, 0.29, 0x19161a);
    part(arm, 0, -0.91, 0, 0.14, 0.24, 0.19, 0xa59c87);
    arms.push(arm);
  }
  part(sister, 0, 1.22, 0.33, 0.036, 0.32, 0.034, 0xe3dccf, true);
  part(sister, 0, 1.15, 0.33, 0.18, 0.036, 0.034, 0xe3dccf, true);
  const lanterns = people.map(() => {
    const l = new T.SpotLight(0xffedc4, 0, 15, 0.34, 0.45, 1.5);
    scene.add(l, l.target);
    return l;
  });
  function group(x, z) {
    const g = new T.Group();
    scene.add(g);
    g.position.set(x, 0, z);
    return g;
  }
  const iron = 0x303335,
    wood = 0x75452c;
  // Wall decals, votive portraits and exterior light.
  function art(draw) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 192;
    const ctx = c.getContext("2d");
    draw(ctx);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.magFilter = T.NearestFilter;
    return new T.MeshLambertMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    });
  }
  const web = art((g) => {
    g.strokeStyle = "#c2b9a799";
    g.lineWidth = 0.85;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 14;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(168 * Math.cos(a), 186 * Math.sin(a));
      g.stroke();
    }
    for (let r = 9; r < 150; r += 14) {
      g.beginPath();
      g.moveTo(r, 0);
      for (let i = 1; i < 8; i++) {
        let a = (i * Math.PI) / 14;
        g.quadraticCurveTo(
          0.83 * r * Math.cos(a - 0.11),
          0.92 * r * Math.sin(a - 0.11),
          r * Math.cos(a),
          1.1 * r * Math.sin(a),
        );
      }
      g.stroke();
    }
  });
  const blood = art((g) => {
    g.fillStyle = "#68170f";
    g.beginPath();
    g.ellipse(62, 95, 32, 34, 0.21, 0, 7);
    g.fill();
    for (let i = 0; i < 5; i++) {
      const x = 22 + i * 18,
        y = 19 + (i - 2) ** 2 * 7;
      g.fillRect(x, y, 10, 87 - y);
      g.fillRect(x + 5, 98, 2, Math.random() * 79);
    }
    for (let i = 0; i < 600; i++)
      g.clearRect(Math.random() * 128, Math.random() * 180, 3, 3);
  });
  const split = art((g) => {
    g.strokeStyle = "#0c0806";
    g.beginPath();
    g.moveTo(50, 0);
    for (let i = 0; i < 22; i++) {
      let x = 35 + Math.random() * 43;
      g.lineTo(x, i * 9);
      if (i % 5 === 3) {
        g.lineTo(x + 37, i * 9 + 27);
        g.moveTo(x, i * 9);
      }
    }
    g.stroke();
  });
  const portrait = art((g) => {
    g.fillStyle = "#412f24";
    g.fillRect(0, 0, 128, 192);
    g.fillStyle = "#1b1614";
    g.beginPath();
    g.ellipse(64, 112, 54, 93, 0, 0, 7);
    g.fill();
    g.fillStyle = "#ad8862";
    g.beginPath();
    g.ellipse(64, 68, 24, 34, 0, 0, 7);
    g.fill();
    g.fillStyle = "#22180e";
    g.fillRect(44, 59, 13, 7);
    g.fillRect(71, 59, 13, 7);
    g.fillRect(55, 87, 18, 3);
    g.fillStyle = "#af9155";
    g.fillRect(62, 125, 4, 36);
    g.fillRect(52, 135, 24, 4);
  });
  function decal(mat, x, y, z, w, h, angle = 0) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    scene.add(mesh);
    mesh.position.set(x, y, z);
    mesh.rotation.y = angle;
  }
  for (const r of rooms) {
    if (r.R - r.L < 8 || r.B - r.N < 8) continue;
    decal(web, r.L + 1.23, 3.98, r.N + 0.91, 2.46, 2.04, -0.58);
    decal(split, r.x - 2, 3.2, r.N + 0.18, 1.67, 3.6);
    if (r.id % 3 === 0) decal(blood, r.x + 1.96, 1.51, r.N + 0.2, 0.43, 0.63);
    if (r.id % 2 === 0)
      decal(portrait, r.x + 3.25, 2.51, r.B - 0.68, 1.53, 1.94, Math.PI);
    if (r.N === 0 && r.id !== 0) {
      part(scene, r.x, 2.77, 0.22, 2.21, 3.26, 0.056, 0x293d54, true);
      for (let a = -2; a <= 2; a++)
        part(scene, r.x + a * 0.53, 2.77, 0.26, 0.088, 3.32, 0.08, iron);
      for (let a = -1; a <= 1; a++)
        part(scene, r.x, 2.77 + a * 1.52, 0.26, 2.21, 0.082, 0.08, iron);
    }
  }
  const leaves = doors.map((d) => {
    const g = group(d.x, d.z);
    g.rotation.y = d.v ? -Math.PI / 2 : 0;
    const hinge = new T.Group();
    g.add(hinge);
    hinge.position.x = -1.16;
    for (let i = 0; i < 8; i++)
      part(
        hinge,
        0.145 + i * 0.29,
        1.54,
        0,
        0.283,
        3.08,
        0.12,
        i % 2 ? wood : 0x583327,
      );
    for (let y of [0.39, 2.49]) part(hinge, 1.16, y, 0, 2.31, 0.16, 0.19, iron);
    part(hinge, 2.02, 1.4, 0, 0.21, 0.18, 0.35, 0xc49958);
    return hinge;
  });
  const fronts = shelters.map((h) => {
    const g = group(h.x, h.z),
      wc = h.kind === "WC",
      tall = wc || h.kind === "Skriňa";
    const panels = [];
    if (tall)
      for (let a of [-1, 1]) {
        const door = part(
          g,
          a * 0.53,
          wc ? 1.27 : 1.28,
          wc ? 1.17 : 0.66,
          wc ? 1.05 : 0.94,
          wc ? 1.83 : 2.55,
          0.09,
          wc ? 0x47605b : wood,
        );
        panels.push(door);
        if (!wc) {
          part(door, -a * 0.39, 0.04, 0, 0.09, 0.13, 1.7, 0x9e7954);
          for (let l = 0; l < 4; l++)
            part(door, 0, 0.22 + l * 0.044, 0, 0.56, 0.012, 1.3, iron);
        }
      }
    else if (h.kind === "Stôl")
      for (let a of [-1, 1])
        part(g, a * 1.1, 0.61, 0.65, 0.82, 0.78, 0.05, 0x63302c);
    const accent = part(
      g,
      0,
      tall ? 2.16 : 0.75,
      wc ? 1.24 : tall ? 0.75 : 0.83,
      0.13,
      0.048,
      0.045,
      0x97a790,
      true,
    );
    return { panels, accent };
  });
  const motors = panels.map((b) => {
    const g = group(b.x, b.z);
    part(g, 0, 0.61, 0, 2.24, 1.04, 1.13, 0x85432a);
    for (const a of [-1, 1])
      for (const f of [-1, 1]) {
        part(g, a * 1.17, 0.77, 0.62 * f, 0.11, 1.5, 0.11, iron);
        part(g, 0, 0.77 + a * 0.7, 0.62 * f, 2.45, 0.12, 0.1, iron);
      }
    for (let k = 0; k < 8; k++)
      part(g, -0.97 + 0.13 * k, 0.65, 0.58, 0.066, 0.64, 0.06, iron);
    part(g, 0.58, 0.61, 0.61, 0.84, 0.7, 0.07, iron);
    part(g, 0, 1.23, 0, 1.82, 0.26, 1, 0x965c22);
    part(g, -0.62, 1.43, 0, 0.29, 0.12, 0.27, iron);
    return Array.from({ length: 4 }, (_, i) =>
      part(g, 0.3 + i * 0.18, 0.69, 0.66, 0.11, 0.21, 0.05, 0x943817, true),
    );
  });
  const pool = new Map();
  function prop(o) {
    const g = group(o.x, o.z);
    const cylinder = (r, h, y, c, top = r) => {
      const m = new T.Mesh(
        new T.CylinderGeometry(top, r, h, 10),
        new T.MeshLambertMaterial({ color: c }),
      );
      m.position.y = y;
      g.add(m);
    };
    if (o.type === "fuel") {
      part(g, 0, 0.32, 0, 0.59, 0.63, 0.36, 0xb3311c);
      for (let a of [-1, 1]) {
        part(g, a * 0.14, 0.69, 0, 0.08, 0.17, 0.1, iron);
        for (const z of [-0.19, 0.19])
          part(g, 0, 0.33, z, 0.05, 0.51, 0.02, 0x752216).rotation.z = a * 0.76;
      }
      part(g, 0, 0.8, 0, 0.36, 0.065, 0.1, iron);
      part(g, 0.22, 0.69, 0, 0.14, 0.12, 0.19, 0xe69436, true);
      part(g, 0, 0.37, 0, 0.23, 0.17, 0.39, 0xffb358, true);
    } else if (o.type === "book")
      part(g, 0, 0.06, 0, 0.43, 0.12, 0.33, 0x914a34);
    else if (o.type === "plate") cylinder(0.19, 0.07, 0.07, 0xdbd6b3, 0.3);
    else if (o.type === "pot") {
      cylinder(0.23, 0.27, 0.15, 0x989891);
      part(g, 0, 0.21, 0, 0.72, 0.06, 0.12, iron);
    } else if (o.type === "aa") {
      cylinder(0.075, 0.32, 0.17, iron);
      part(g, 0, 0.21, 0, 0.13, 0.13, 0.13, 0x79dce5, true);
    } else if (o.type === "tin") cylinder(0.12, 0.29, 0.16, 0xba7252);
    else {
      const vase = o.type === "vase";
      cylinder(vase ? 0.18 : 0.1, 0.39, 0.2, vase ? 0xb8a781 : 0x386f51, 0.08);
      cylinder(0.064, 0.16, 0.47, 0x907757);
    }
    return g;
  }
  const shards = Array.from({ length: 24 }, () => {
    const g = group(0, 0);
    for (let i = 0; i < 7; i++)
      part(
        g,
        0.39 * Math.cos(i * 5),
        0.05,
        0.37 * Math.sin(i),
        0.13,
        0.027,
        0.059,
        0x607a83,
        true,
      ).rotation.y = i;
    return g;
  });
  const red = new T.PointLight(0xff5b41, 2.1, 3.4);
  red.position.set(15, 2.41, 7.5);
  scene.add(red);
  const glow = new T.PointLight(0xff873a, 6, 6),
    moon = new T.PointLight(0x779dcc, 9, 15);
  scene.add(glow, moon);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  let prev = 0;
  return function draw(s, p, pitch, t, moving) {
    const dt = Math.min(0.09, t - prev);
    prev = t;
    const attack = p.attack || 0,
      u = 2.75 - attack;
    const index = attack
      ? p.from
      : p.hide >= 0
        ? p.hide
        : s.time - p.leave < 0.52
          ? p.left
          : -1;
    const h = shelters[index];
    const mix = h
      ? clamp(
          attack
            ? 1 - u / 0.84
            : p.hide >= 0
              ? (s.time - p.enter) / 0.52
              : 1 - (s.time - p.leave) / 0.52,
        )
      : 0;
    const bob = moving ? Math.sin(t * (p.running ? 14 : 9)) * 0.031 : 0;
    cam.position.set(p.x, p.crouch ? 0.86 : 1.62 + bob, p.z);
    let yaw = p.yaw;
    if (h) {
      const wc = h.kind === "WC",
        cab = h.kind === "Skriňa",
        crate = h.kind === "Debny";
      cam.position.lerp(
        new T.Vector3(
          h.x + (crate ? Math.sin(p.yaw - p.angle) * 1.12 : 0),
          cab ? 1.44 : crate ? 0.85 : wc ? 0.25 : 0.35,
          h.z + (crate ? -0.94 : wc ? 0.72 : cab ? 0.25 : 0),
        ),
        mix,
      );
      const delta = Math.atan2(
        Math.sin(p.yaw - p.angle),
        Math.cos(p.yaw - p.angle),
      );
      const dest = Math.PI + Math.max(-0.52, Math.min(0.52, delta));
      yaw += mix * Math.atan2(Math.sin(dest - yaw), Math.cos(dest - yaw));
      pitch = pitch * (1 - mix) + Math.min(0.22, Math.max(-0.37, pitch)) * mix;
    }
    cam.rotation.set(pitch, yaw, bob * 0.22, "YXZ");
    lamp.intensity = p.light
      ? p.charge > 0
        ? 161
        : 5 + 2 * Math.sin(t * 23)
      : 0;
    const r = rooms[cell(p)];
    glow.position.set(r.x + (p.x > r.x ? 2.7 : -2.7), 2.26, r.N + 0.75);
    glow.intensity = 5.1 + Math.sin(t * 14) * 0.45;
    moon.position.set(r.x, 3.5, r.N === 0 ? 0.85 : r.z);
    moon.intensity = ["Nádvorie", "Cintorín"].includes(r.zone)
      ? 17
      : r.N === 0
        ? 8
        : 0;
    sister.position.set(s.npc.x, 0.035 * Math.sin(t * 9), s.npc.z);
    sister.rotation.set(0, s.npc.yaw, 0);
    mouth.scale.y = 0.035;
    arms.forEach(
      (a, i) => (a.rotation.x = -0.13 + Math.sin(t * 8 + i * Math.PI) * 0.17),
    );
    if (attack) {
      const pull = clamp((u - (h ? 0.48 : 0)) / 0.49),
        fall = clamp((u - 1.86) / 0.73);
      const angle = h ? Math.PI : Math.atan2(p.x - s.npc.x, p.z - s.npc.z);
      const reach = 1.55 - pull * 0.73;
      if (h)
        cam.position.z =
          h.z +
          (h.kind === "Debny" ? -0.94 : 0.26) +
          Math.min(1, u) * (h.kind === "Debny" ? 3.1 : 2);
      cam.position.y += (1.94 - cam.position.y) * pull - fall * 1.64;
      sister.position.set(
        cam.position.x - Math.sin(angle) * reach,
        0,
        cam.position.z - Math.cos(angle) * reach,
      );
      sister.rotation.set(0, angle, 0.047 * Math.sin(24 * u));
      cam.rotation.set(
        0.052 * Math.cos(u * 32) + fall * 0.51,
        angle + 0.045 * Math.sin(u * 46),
        fall * 1.42 + 0.025 * Math.sin(u * 59),
        "YXZ",
      );
      mouth.scale.y = 0.04 + pull * (p.lives ? 0.092 : 0.15);
      arms.forEach((a) => (a.rotation.x = -1.58 * pull));
      lamp.intensity = 0.9;
    }
    lanterns.forEach((l) => (l.intensity = 0));
    people.forEach((a) => (a.visible = false));
    for (const q of s.players) {
      if (q.id === p.id || q.hide >= 0 || q.dead || q.attack) continue;
      const a = people[q.slot];
      a.visible = true;
      a.position.set(q.x, 0, q.z);
      a.rotation.y = q.yaw + Math.PI;
      a.scale.y = q.crouch ? 0.58 : 1;
      a.torch.visible = q.light;
      const l = lanterns[q.slot];
      l.position.set(q.x, q.crouch ? 0.85 : 1.32, q.z);
      l.target.position.set(
        q.x - 6 * Math.sin(q.yaw),
        1,
        q.z - 6 * Math.cos(q.yaw),
      );
      l.intensity = q.light ? (q.charge ? 67 : 3) : 0;
    }
    leaves.forEach(
      (l, i) =>
        (l.rotation.y +=
          ((s.doors[i] ? -1.56 : 0) - l.rotation.y) * Math.min(1, dt * 9)),
    );
    fronts.forEach(({ panels, accent }, i) => {
      accent.visible = s.hides.includes(i);
      panels.forEach((d, k) => {
        const open =
          index === i ? (attack ? clamp(u * 3.4) : Math.sin(mix * Math.PI)) : 0;
        d.rotation.y = (k ? 1 : -1) * open * 1.47;
        d.position.x = (k ? 1 : -1) * (1.02 - 0.49 * Math.cos(d.rotation.y));
        d.position.z =
          (shelters[i].kind === "WC" ? 1.17 : 0.66) +
          0.49 * Math.abs(Math.sin(d.rotation.y));
      });
    });
    motors.forEach((g, i) =>
      g.forEach((l, k) =>
        l.material.color.set(
          s.boards[i].on
            ? 0x79ed95
            : k < s.boards[i].count
              ? 0xffca70
              : 0x7d2314,
        ),
      ),
    );
    for (const list of pool.values()) for (const o of list) o.visible = false;
    for (const o of s.items) {
      if (!pool.has(o.type)) pool.set(o.type, []);
      const list = pool.get(o.type);
      let g = list.find((n) => !n.visible);
      if (!g) {
        g = prop(o);
        list.push(g);
      }
      g.visible = true;
      g.position.set(o.x, 0.04 + (o.y || 0), o.z);
      g.rotation.x = o.air ? t * 9 : 0;
    }
    shards.forEach((g, i) => {
      g.visible = !!s.glass[i];
      if (g.visible) g.position.set(s.glass[i].x, 0, s.glass[i].z);
    });
    gl.render(scene, cam);
  };
}
