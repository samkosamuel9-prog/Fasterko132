import {
  dist,
  move,
  clear,
  starts,
  gate,
  panels,
  scatter,
  shelters,
} from "./map.js";
import { brain } from "./enemy.js";
export const letter = (i) => "ABC"[i];
export function label(o) {
  return !o
    ? "Voľné ruky"
    : o.type === "aa"
      ? "AA batéria"
      : (o.type === "heavy"
          ? "Ťažká poistka "
          : o.type === "bad"
            ? "Očadená poistka "
            : "Poistka ") + letter(o.circuit);
}
export function player(id, name, slot) {
  const [x, z] = starts[slot];
  return {
    id,
    name,
    slot,
    x,
    z,
    yaw: 0,
    light: true,
    charge: 100,
    energy: 100,
    down: 0,
    dead: false,
    hide: -1,
    item: null,
    crouch: false,
    running: false,
  };
}
export function focus(s, p) {
  if (p.dead || p.down) return;
  if (p.hide >= 0) return { text: "Vyliezť", type: "exit" };
  const opts = [];
  function offer(type, obj, text, r = 2.3) {
    const d = dist(p, obj);
    if (d > r) return;
    const facing =
      (-(obj.x - p.x) * Math.sin(p.yaw) - (obj.z - p.z) * Math.cos(p.yaw)) /
      (d || 1);
    if (facing < 0.25 && d > 0.82) return;
    if (type !== "hide" && type !== "panel" && !clear(p, obj)) return;
    opts.push({
      type,
      obj,
      text,
      score: d - facing - (type === "save" ? 6 : 0),
    });
  }
  for (const q of s.players) if (q.down) offer("save", q, "Pomôž • " + q.name);
  for (const o of s.items) offer("take", o, label(o));
  shelters.forEach((h, i) => {
    if (!s.players.some((q) => q.hide === i))
      offer(
        "hide",
        h,
        h.kind + (h.low && !p.crouch ? " • najprv čupni" : " • ukryť sa"),
        2.22,
      );
  });
  panels.forEach((b, i) =>
    offer(
      "panel",
      b,
      letter(i) +
        " • " +
        (s.boards[i].trip ? "Nahodiť istič" : "Vložiť poistku"),
      2.48,
    ),
  );
  offer("gate", gate, "Drž E • otvoriť bránu", 2.4);
  return opts.sort((a, b) => a.score - b.score)[0];
}
export function walk(p, k, dt) {
  p.yaw = k.yaw;
  if (p.dead || p.down || p.hide >= 0) return;
  p.crouch = k.low;
  const n = Math.hypot(k.x, k.z);
  p.running = !!(k.run && n && !k.low && !p.tired && p.energy > 0);
  p.energy = Math.max(0, Math.min(100, p.energy + dt * (p.running ? -16 : 9)));
  if (!p.energy) p.tired = true;
  if (p.energy > 24) p.tired = false;
  const v =
    ((p.crouch ? 1.38 : p.running ? 5.55 : 2.86) *
      (p.item?.type === "heavy" ? 0.6 : 1) *
      dt) /
    (n || 1);
  const a = Math.sin(p.yaw),
    b = Math.cos(p.yaw);
  move(p, (b * k.x + a * k.z) * v, (b * k.z - a * k.x) * v);
}
export function simulation(players, emit) {
  const ai = brain(),
    keys = new Map(),
    s = {
      players,
      items: scatter(),
      npc: ai.npc,
      boards: panels.map(() => ({ count: 0, trip: false })),
      open: 0,
      time: 0,
      rage: 0,
      end: "",
    };
  function drop(p) {
    if (p.item) s.items.push({ ...p.item, x: p.x, z: p.z });
    p.item = null;
  }
  function command(id, k) {
    const p = players.find((q) => q.id === id);
    if (!p || p.dead || p.down || s.end || !Number.isFinite(k?.yaw)) return;
    const key = {
      x: Math.sign(Number(k.x) || 0),
      z: Math.sign(Number(k.z) || 0),
      yaw: k.yaw,
      run: !!k.run,
      low: !!k.low,
      hold: !!k.hold,
      time: s.time,
    };
    keys.set(id, key);
    p.yaw = k.yaw;
    const say = (text) => emit("msg", p, text);
    if (k.action === "F" && p.hide < 0) {
      p.light = !p.light;
      emit("lamp", p);
    }
    if (k.action === "G" && p.hide < 0) drop(p);
    if (k.action !== "E") return;
    const a = focus(s, p);
    if (!a) return;
    const o = a.obj;
    switch (a.type) {
      case "exit":
        p.hide = -1;
        emit("door", p);
        break;
      case "save":
        o.down = 0;
        o.safe = s.time + 4;
        emit("save", o);
        break;
      case "hide":
        if (o.low && !p.crouch) return say("Podrž C a stlač E");
        ai.hide(p);
        p.hide = shelters.indexOf(o);
        p.light = false;
        p.running = false;
        emit("door", p);
        break;
      case "take":
        if (o.type === "aa") p.charge = Math.min(100, p.charge + 48);
        else if (p.item) return say("Plné ruky • G položí predmet");
        else p.item = o;
        s.items.splice(s.items.indexOf(o), 1);
        emit("lamp", p);
        break;
      case "panel": {
        const i = panels.indexOf(o),
          b = s.boards[i];
        if (b.trip) b.trip = false;
        else if (b.count >= 8) return say("Rozvádzač je zapnutý");
        else if (!p.item || p.item.circuit !== i)
          return say("Potrebuješ poistku " + letter(i));
        else {
          if (p.item.type === "bad") {
            b.trip = true;
            say("Skrat! Znova stlač E.");
          } else if (++b.count === 8) s.rage = s.time + 38;
          p.item = null;
        }
        ai.hear(p, 54, s.time);
        emit(b.trip ? "alarm" : "fuse", p);
        break;
      }
      case "gate":
        if (!ready()) say("Najprv zapni všetky rozvádzače");
    }
  }
  const ready = () => s.boards.every((b) => b.count === 8 && !b.trip);
  function tick(dt) {
    if (s.end) return;
    s.time += dt;
    let opening = false;
    for (const p of players) {
      if (p.dead) continue;
      if (p.down) {
        p.down = Math.max(0, p.down - dt);
        if (!p.down) p.dead = true;
        continue;
      }
      const k = keys.get(p.id);
      const live = k && s.time - k.time < 0.55;
      walk(p, live ? k : { x: 0, z: 0, yaw: p.yaw, low: false }, dt);
      if (p.hide >= 0) continue;
      if (p.light) p.charge = Math.max(0, p.charge - dt * 0.24);
      if ((p.running || p.light) && s.time >= (p.noise || 0)) {
        ai.hear(p, p.running ? 29 : 12, s.time);
        p.noise = s.time + 0.85;
      }
      if (
        live &&
        k.hold &&
        dist(p, gate) < 2.4 &&
        ready() &&
        focus(s, p)?.type === "gate"
      )
        opening = true;
    }
    if (opening && !s.open) emit("alarm", gate);
    s.open = opening ? s.open + dt : 0;
    if (s.open >= 15) {
      s.end = "Brána je otvorená";
      return;
    }
    ai.tick(s, dt, (p) => {
      if (p.safe > s.time) return;
      drop(p);
      p.hide = -1;
      p.light = false;
      p.down = 45;
      p.running = false;
      keys.delete(p.id);
      emit("hit", p);
    });
    if (players.every((p) => p.down || p.dead)) s.end = "Kláštor stíchol";
  }
  return {
    s,
    tick,
    command,
    remove(p) {
      drop(p);
      keys.delete(p.id);
      players.splice(players.indexOf(p), 1);
    },
  };
}
