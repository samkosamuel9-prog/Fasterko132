import { dist, free, clear, rooms, move, doors } from "./map.js";
// Precomputed walkable grid. Use the nearest reachable node for edge targets.
const side = 112,
  edges = [];
for (let i = 0; i < side * side; i++) {
  const x = i % side,
    z = Math.floor(i / side);
  edges[i] = [i - 1, i + 1, i - side, i + side].filter((j) =>
    free(j % side, Math.floor(j / side), 0.38),
  );
}
function route(a, b) {
  const q = [],
    prev = new Int32Array(edges.length).fill(-1);
  let best = -1,
    min = Infinity;
  for (let z = Math.floor(a.z) - 1; z <= Math.ceil(a.z) + 1; z++)
    for (let x = Math.floor(a.x) - 1; x <= Math.ceil(a.x) + 1; x++) {
      const d = dist(a, { x, z });
      if (d < min && free(x, z, 0.38) && clear(a, { x, z })) {
        min = d;
        best = z * side + x;
      }
    }
  if (best < 0) return [];
  prev[best] = best;
  q.push(best);
  min = Infinity;
  for (let k = 0; k < q.length; k++) {
    const i = q[k],
      d = Math.hypot((i % side) - b.x, Math.floor(i / side) - b.z);
    if (d < min) {
      best = i;
      min = d;
      if (d < 0.74) break;
    }
    for (const j of edges[i])
      if (prev[j] === -1) {
        prev[j] = i;
        q.push(j);
      }
  }
  const path = [];
  for (let i = best; ; i = prev[i]) {
    path.push({ x: i % side, z: Math.floor(i / side) });
    if (prev[i] === i) break;
  }
  return path;
}
export function brain(states) {
  const npc = { x: 56, z: 56, yaw: 0, state: "PATROL", target: -1 };
  let trail = [],
    repath = 0,
    goal = null,
    until = 0,
    cool = 0,
    seen = -1,
    witness = -1;
  function hear(p, r, t, force = false) {
    if (!force && npc.listen > t) return;
    if (
      dist(npc, p) > r ||
      witness >= 0 ||
      (!force && npc.state === "CHASE" && t < until)
    )
      return;
    if (force) npc.listen = t + 8;
    goal = { x: p.x, z: p.z };
    until = t + 10;
    repath = 0;
  }
  function sees(p) {
    const d = dist(npc, p);
    return (
      !p.down &&
      !p.dead &&
      d < (p.light ? 19 : p.crouch ? 6 : 13) &&
      clear(npc, p, states)
    );
  }
  function hide(p) {
    if (sees(p) || seen === p.id) {
      witness = p.id;
      repath = 0;
    }
  }
  function tick(s, dt, hit) {
    const t = s.time,
      active = s.players.filter((p) => !p.dead && !p.down);
    const power = s.boards.filter((b) => b.on).length;
    const rage = s.open > 0 || power === 3 || s.rage > t;
    if (t < cool) {
      npc.target = -1;
      npc.state = "PATROL";
      return;
    }
    const caught = active.find((p) => p.id === witness && p.hide >= 0);
    if (!caught) witness = -1;
    const visible = active
      .filter((p) => p.hide < 0 && sees(p))
      .sort((a, b) => dist(npc, a) - dist(npc, b))[0];
    seen = visible?.id ?? -1;
    const target = caught || visible;
    npc.target = target?.id ?? -1;
    if (!target && active.some((p) => p.hide >= 0 && dist(npc, p) < 3.3)) {
      if (!(npc.nextCheck > t)) {
        npc.pause = t + 1.6;
        npc.nextCheck = t + 18;
      }
      if (npc.pause > t) {
        npc.state = "INVESTIGATE";
        npc.yaw += dt * 1.35;
        return;
      }
    }
    if (target) {
      goal = { x: target.x, z: target.z };
      until = t + 5;
      if (dist(npc, target) < 1.26 && clear(npc, target, states)) {
        hit(target);
        cool = t + 3;
        witness = seen = -1;
        until = 0;
        goal = null;
        return;
      }
    } else if (s.open > 0) {
      goal = { x: 56, z: 110 };
      until = t + 6;
    } else if (
      !goal ||
      dist(npc, goal) < 1.1 ||
      (t > until && npc.state === "INVESTIGATE")
    ) {
      const pool =
        rage && active.some((p) => p.hide < 0)
          ? active.filter((p) => p.hide < 0)
          : rooms.slice(1);
      const r = pool[Math.floor(Math.random() * pool.length)];
      goal = { x: r.x, z: r.z };
      until = 0;
      repath = 0;
    }
    npc.state = rage
      ? "BLOODLUST"
      : target
        ? "CHASE"
        : until > t
          ? "INVESTIGATE"
          : "PATROL";
    if (t >= repath) {
      trail = route(npc, goal);
      repath = t + (target ? 0.42 : 1.55);
    }
    while (trail.length && dist(npc, trail.at(-1)) < 0.13) trail.pop();
    const node = dist(npc, goal) < 2 && clear(npc, goal) ? goal : trail.at(-1);
    if (!node) {
      goal = null;
      return;
    }
    const speed =
      (rage ? 4.7 : target ? 3.96 : until > t ? 3.3 : 2.55) + power * 0.12;
    const step = Math.min(dist(npc, node), speed * dt);
    npc.yaw = Math.atan2(node.x - npc.x, node.z - npc.z);
    doors.forEach((d, i) => {
      if (!states[i] && dist(npc, d) < 1.55) {
        states[i] = true;
        s.creak = i;
      }
    });
    move(npc, step * Math.sin(npc.yaw), step * Math.cos(npc.yaw));
  }
  return { npc, hear, hide, tick };
}
