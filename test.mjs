import assert from "node:assert/strict";
import { simulation, player, focus } from "./world.js";
import {
  scatter,
  panels,
  gate,
  free,
  shelters,
  rooms,
  doors,
  dist,
  slots,
  jail,
} from "./map.js";
const p = player(0, "Test", 0),
  q = player(1, "Medic", 1),
  game = simulation([p, q]),
  { s } = game;
const cmd = (action = "E", hold = false, who = p) =>
  game.command(who.id, { yaw: who.yaw, action, hold });
function hold(t, who = p) {
  for (let i = 0; i < Math.round(t * 40); i++) {
    if (i % 6 === 0) cmd("", true, who);
    game.tick(0.025);
  }
  cmd("", false, who);
}
const face = (o, d = 1.5) => Object.assign(p, { x: o.x, z: o.z + d, yaw: 0 });
for (let n = 0; n < 100; n++) {
  const st = simulation([player(0, "", 0)]).s;
  assert.equal(st.items.filter((o) => o.type === "fuel").length, 12);
  for (const o of st.items) assert(free(o.x, o.z));
  for (const i of st.hides)
    for (const j of st.hides)
      if (i !== j) assert(dist(shelters[i], shelters[j]) >= 16);
}
const list = [[34, 12]],
  seen = new Set();
for (const [x, z] of list)
  for (const [a, b] of [
    [x + 1, z],
    [x - 1, z],
    [x, z + 1],
    [x, z - 1],
  ])
    if (free(a, b, 0.38) && !seen.has(a + "," + b)) {
      list.push([a, b]);
      seen.add(a + "," + b);
    }
for (const o of [
  ...rooms.slice(1),
  ...slots.filter((o) => o.id),
  ...shelters,
  ...panels,
  gate,
  jail,
])
  assert(list.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < 2.1));
for (const d of doors) {
  Object.assign(p, {
    x: d.x + (d.v ? 1.7 : 0),
    z: d.z + (d.v ? 0 : 1.7),
    yaw: d.v ? Math.PI / 2 : 0,
  });
  assert.equal(focus(s, p).type, "door");
  cmd();
  assert(free(d.x, d.z, 0.34, s.doors));
  cmd();
  assert(!free(d.x, d.z, 0.34, s.doors));
}
console.log("PASS: navigation, 100 layouts, doors");
p.safe = q.safe = 999;
for (const o of [...s.items].filter((o) => o.type === "fuel")) {
  face(o, 0);
  cmd();
  assert.equal(p.item?.type, "fuel");
  const i = s.boards.findIndex((b) => !b.on),
    b = s.boards[i];
  face(panels[i], 1.7);
  hold(1);
  game.tick(0.025);
  assert.equal(p.progress, 0);
  hold(6.1);
  assert(!p.item);
  if (b.count === 4) {
    hold(4.1);
    assert(b.on);
  }
}
Object.assign(p, { x: 56, z: 109.8, yaw: Math.PI });
hold(15.05);
assert.equal(s.end, "Brána je otvorená");
console.log("PASS: pickups, interrupted pour, 3 generators, win");
for (const solo of [false, true]) {
  const v = player(0, "Test", 0),
    w = player(1, "Medic", 1),
    night = simulation(solo ? [v] : [v, w]),
    state = night.s;
  const spin = (n, who = v) => {
    for (let i = 0; i < n * 40; i++) {
      if (i % 5 === 0) night.command(who.id, { yaw: who.yaw, hold: true });
      night.tick(0.025);
    }
  };
  const i = state.hides[0],
    h = shelters[i];
  Object.assign(v, { x: h.x, z: h.z + 1.66, item: { type: "fuel" } });
  Object.assign(state.npc, { x: v.x, z: v.z + 0.63 });
  night.command(0, { yaw: 0, action: "E" });
  assert.equal(v.hide, i);
  spin(3);
  assert(v.caged && v.lives === 1 && !v.item);
  Object.assign(w, { x: jail.x + 1.6, z: jail.z, yaw: Math.PI / 2 });
  Object.assign(state.npc, { x: 56, z: 56 });
  spin(solo ? 7.2 : 5.2, solo ? v : w);
  assert(!v.down);
  Object.assign(state.npc, { x: v.x, z: v.z + 0.66 });
  v.safe = 0;
  spin(3);
  assert(v.dead);
}
const r = player(0, "Drop", 0),
  g = simulation([r]);
Object.assign(g.s.npc, { x: 34, z: 24 });
r.item = { type: "bottle" };
g.command(0, { action: "throw", yaw: 0 });
for (let i = 0; i < 40; i++) g.tick(0.025);
assert.equal(g.s.glass.length, 1);
assert.equal(g.s.npc.state, "INVESTIGATE");
console.log(
  "PASS: capture, fuel drop, rescue, solo escape, death, thrown glass",
);
