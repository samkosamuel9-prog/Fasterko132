import * as T from "./vendor/three.js";
import { barrels, blocks, rooms, panels, cell, shelters, dist } from "./map.js";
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
  scene.fog = new T.FogExp2(0x030509, 0.112);
  scene.add(cam, new T.HemisphereLight(0xb4c9ff, 0x89715c, 0.19));
  const sun = new T.DirectionalLight(0xa6c8ef, 0.11);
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
  for (const r of rooms) {
    const groups = [[], [], []];
    for (const b of blocks)
      if (
        Math.min(6, Math.floor(b.x / 16)) +
          7 * Math.min(6, Math.floor(b.z / 16)) ===
        r.id
      )
        groups[b.c === 0xff9635 ? 2 : Math.max(b.w, b.d) > 3 ? 0 : 1].push(b);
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
  const boards = panels.map((b) => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(
      new T.PlaneGeometry(3, 0.75),
      new T.MeshBasicMaterial({ map: t }),
    );
    sign.position.set(b.x, 2.69, b.z + 0.5);
    scene.add(sign);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#41251e";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#ffdb99";
    ctx.font = "bold 33px monospace";
    ctx.textAlign = "center";
    ctx.fillText(b.name.toUpperCase(), 128, 44);
    return part(scene, b.x, 1.8, b.z + 0.57, 1.22, 0.13, 0.06, 0xff6633, true);
  });
  const objects = Array.from({ length: 50 }, () => {
    const g = new T.Group();
    scene.add(g);
    part(g, 0, 0.26, 0, 0.19, 0.49, 0.19, 0xc8ae78);
    g.band = part(g, 0, 0.26, 0, 0.21, 0.26, 0.21, 0xffcb67, true);
    part(g, 0, 0.54, 0, 0.12, 0.07, 0.12, 0xffdd94, true);
    return g;
  });
  const warm = new T.PointLight(0xff6a28, 5, 7);
  scene.add(warm);
  function draw(s, p, pitch, t, moving) {
    const h = shelters[p.hide],
      bob = moving ? Math.sin(t * (p.running ? 14 : 9)) * 0.041 : 0;
    cam.position.set(
      p.x,
      p.down
        ? 0.32
        : h
          ? h.kind === "Skriňa"
            ? 1.45
            : 0.41
          : p.crouch
            ? 0.86
            : 1.62 + bob,
      p.z,
    );
    if (h && !h.low) {
      // View from inside the cabinet or below the seat.
      cam.position.x = h.x;
      cam.position.z = h.z;
      if (h.kind === "Skriňa") cam.position.z += 0.81;
    }
    cam.rotation.set(
      pitch,
      p.yaw + (h && !h.low ? Math.PI : 0),
      bob * 0.27,
      "YXZ",
    );
    lamp.intensity = p.light
      ? p.charge > 0
        ? 145
        : 3 + 1.6 * Math.sin(t * 23)
      : 0;
    const r = rooms[cell(p)];
    warm.position.set(r.x + (p.x > r.x ? 3 : -3), 2.3, r.z - 6.8);
    warm.intensity = 6 + Math.sin(t * 13) * 0.61;
    sister.position.set(s.npc.x, 0.04 * Math.sin(t * 10), s.npc.z);
    sister.rotation.y = s.npc.yaw;
    people.forEach((a) => (a.visible = false));
    for (const q of s.players) {
      if (q.id === p.id || q.hide >= 0 || q.dead) continue;
      const a = people[q.slot];
      a.visible = true;
      a.position.set(q.x, 0, q.z);
      a.rotation.y = q.yaw + Math.PI;
      a.scale.y = q.down ? 0.22 : q.crouch ? 0.58 : 1;
      a.torch.visible = q.light;
    }
    boards.forEach((m, i) =>
      m.material.color.set(
        s.boards[i].trip
          ? 0xff1111
          : s.boards[i].count === 8
            ? 0x6fff89
            : 0xff9f40,
      ),
    );
    objects.forEach((g, i) => {
      const o = s.items[i];
      g.visible = !!o;
      if (!o) return;
      g.position.set(o.x, 0.04, o.z);
      g.scale.setScalar(o.type === "heavy" ? 1.55 : o.type === "aa" ? 0.78 : 1);
      g.band.material.color.set(
        o.type === "aa" ? 0x82e0ec : o.type === "bad" ? 0xb96c49 : 0xffce65,
      );
    });
    gl.render(scene, cam);
  }
  return draw;
}
