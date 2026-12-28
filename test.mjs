import assert from "node:assert/strict";
import { simulation, player, walk, focus } from "./world.js";
import { scatter, panels, gate, free, shelters, rooms } from "./map.js";
for (let n = 0; n < 100; n++) {
  const items = scatter();
  for (let i = 0; i < 3; i++)
    assert.equal(
      items.filter((o) => o.circuit === i && o.type !== "bad").length,
      8,
    );
  assert.equal(items.filter((o) => o.type === "bad").length, 2);
  assert.equal(items.filter((o) => o.type === "heavy").length, 2);
  for (const o of items) assert.ok(free(o.x, o.z));
}
const p = player(0, "Test", 0),
  q = player(1, "Medic", 1),
  game = simulation([p, q], () => {}),
  { s } = game;
const cmd = (action = "E", hold = false) =>
  game.command(0, { yaw: p.yaw, action, hold });
const face = (o, d = 1.5) => Object.assign(p, { x: o.x, z: o.z + d, yaw: 0 });
for (let i = 0; i < 250; i++)
  walk(p, { x: 0, z: -1, yaw: 0, run: true }, 0.025);
assert(p.z < 1 && p.z > 0.45);
face(shelters[0]);
cmd();
assert.equal(p.hide, 0);
cmd();
assert.equal(p.hide, -1);
face(s.items[0], 0.4);
cmd();
assert(p.item);
Object.assign(s.npc, { x: p.x, z: p.z + 0.4 });
game.tick(0.02);
assert(p.down && !p.item && s.items.length === 46);
Object.assign(q, { x: p.x, z: p.z + 0.5 });
game.command(1, { yaw: 0, action: "E" });
assert.equal(p.down, 0);
Object.assign(s.npc, { x: 56, z: 56 });
for (const o of [...s.items].sort(
  (a, b) => Number(b.type === "bad") - Number(a.type === "bad"),
)) {
  if (o.type === "aa") continue;
  face(o, 0.35);
  cmd();
  assert.equal(p.item, o);
  face(panels[o.circuit]);
  cmd();
  assert(!p.item);
  if (o.type === "bad") {
    assert(s.boards[o.circuit].trip);
    cmd();
    assert(!s.boards[o.circuit].trip);
  }
}
assert(s.boards.every((b) => b.count === 8));
Object.assign(p, { x: 56, z: 108.7, yaw: Math.PI });
p.safe = 100;
for (let i = 0; i < 302; i++) {
  cmd("", true);
  game.tick(0.05);
}
assert.equal(s.end, "Brána je otvorená");
const r = player(2, "Drop", 2),
  g = simulation([q, r], () => {});
r.item = g.s.items.pop();
g.remove(r);
assert.equal(g.s.items.length, 46);
console.log(
  "PASS: scatter, collision, hiding, down/drop, revive, breakers, gate, disconnect",
);
// Confirm a continuous route to every sector and pickup.
const queue = [[8, 8]],
  seen = new Set(["8,8"]);
for (const [x, z] of queue) {
  for (const [a, b] of [
    [x - 1, z],
    [x + 1, z],
    [x, z - 1],
    [x, z + 1],
  ]) {
    if (!seen.has(a + "," + b) && free(a, b, 0.38)) {
      queue.push([a, b]);
      seen.add(a + "," + b);
    }
  }
}
for (const { x, z } of [...rooms, ...scatter(), ...panels, gate]) {
  assert(queue.some(([a, b]) => Math.hypot(a - x, b - z) < 1.9));
}
const v = player(0, "Test", 0),
  ally = player(1, "Test2", 1),
  night = simulation([v, ally], () => {});
const h = shelters[0];
Object.assign(v, { x: h.x, z: h.z + 1.6 });
Object.assign(night.s.npc, { x: v.x, z: v.z + 4 });
night.command(0, { yaw: 0, action: "E" });
assert.equal(v.hide, 0);
for (let i = 0; i < 80; i++) night.tick(0.025);
assert(v.down && v.hide === -1);
console.log("PASS: navigation and witnessed hiding");
