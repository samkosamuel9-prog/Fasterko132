import {
  dist,
  move,
  clear,
  free,
  starts,
  gate,
  panels,
  scatter,
  shelters,
  doors,
  jail,
} from "./map.js";
import { brain } from "./enemy.js";
export const letter = (i) => "ABC"[i];
const types = {
  fuel: ["Benzín", 20],
  aa: ["Batéria AA", 1],
  bottle: ["Fľaša", 25],
  plate: ["Tanier", 20],
  vase: ["Váza", 30],
  tin: ["Plechovka", 15],
  pot: ["Hrniec", 30],
  book: ["Kniha", 8],
};
export const label = (o) => (o ? types[o.type][0] : "Voľné ruky");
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
    hide: -1,
    lives: 2,
    item: null,
    progress: 0,
    down: false,
    dead: false,
  };
}
export function focus(s, p) {
  if (p.dead || p.attack) return;
  if (p.down)
    return s.solo ? { type: "escape", text: "Drž E • vypáčiť zámok" } : null;
  if (p.hide >= 0) return { type: "exit", text: "Vyjsť" };
  const opts = [];
  function offer(type, obj, text, r = 2.1, priority = 0, target = obj) {
    const d = dist(p, obj);
    if (d > r) return;
    const dot =
      (-(obj.x - p.x) * Math.sin(p.yaw) - (obj.z - p.z) * Math.cos(p.yaw)) /
      (d || 1);
    if (dot < 0.15 && d > 0.76) return;
    if (
      type === "hide" &&
      shelters.includes(obj) &&
      obj.kind === "Debny" &&
      p.z < obj.z
    )
      return;
    if (type === "item" && !clear(p, obj, s.doors)) return;
    opts.push({ type, obj: target, text, score: d - dot - priority });
  }
  for (const q of s.players)
    if (q.caged) offer("save", jail, "Drž E • oslobodiť " + q.name, 2.7, 4, q);
  doors.forEach((d, i) => offer("door", d, s.doors[i] ? "Zavrieť" : "Otvoriť"));
  for (const i of s.hides)
    if (!s.players.some((q) => q.hide === i))
      offer("hide", shelters[i], shelters[i].kind + " • ukryť sa", 2.45);
  for (const o of s.items) if (!o.air) offer("item", o, label(o));
  panels.forEach((d, i) => {
    const b = s.boards[i];
    offer(
      "gen",
      d,
      letter(i) +
        " • " +
        (b.on
          ? "Beží"
          : b.count === 4
            ? "Drž E • štart"
            : p.item?.type === "fuel"
              ? "Drž E • naliať"
              : "Prines benzín"),
      2.55,
    );
  });
  offer(
    "gate",
    gate,
    s.boards.every((b) => b.on)
      ? "Drž E • otvoriť bránu"
      : "Spusť tri generátory",
    2.5,
  );
  return opts.sort((a, b) => a.score - b.score)[0];
}
export function simulation(players, emit = () => {}) {
  const states = doors.map(() => false),
    ai = brain(states),
    inputs = new Map(),
    hides = [];
  const shuffled = shelters.map((_, i) => i).sort(() => Math.random() - 0.5);
  for (const i of new Set([
    ...["WC", "Skriňa", "Posteľ", "Stôl", "Debny"].map((kind) =>
      shuffled.find((i) => shelters[i].kind === kind),
    ),
    ...shuffled,
  ])) {
    const h = shelters[i];
    if (
      hides.length < 11 &&
      hides.every((j) => dist(h, shelters[j]) >= 16) &&
      panels.every((d) => dist(h, d) > 12)
    )
      hides.push(i);
  }
  const s = {
    time: 0,
    solo: players.length === 1,
    players,
    doors: states,
    hides,
    items: scatter(),
    glass: [],
    boards: panels.map(() => ({ count: 0, on: false })),
    npc: ai.npc,
    open: 0,
    rage: 0,
    end: "",
  };
  function noise(sound, p, r, force) {
    emit(sound, p);
    ai.hear(p, r, s.time, force);
  }
  function drop(p, thrown = false) {
    if (!p.item) return;
    const speed = thrown ? (p.item.type === "fuel" ? 5 : 10) : 0;
    s.items.push({
      type: p.item.type,
      x: p.x,
      z: p.z,
      y: 1.14,
      air: true,
      vx: -Math.sin(p.yaw) * speed,
      vz: -Math.cos(p.yaw) * speed,
      vy: thrown ? 3 : 0,
    });
    p.item = null;
  }
  function command(id, k) {
    const p = players.find((q) => q.id === id);
    if (!p || p.dead || p.attack || !Number.isFinite(k?.yaw) || s.end) return;
    p.yaw = k.yaw;
    inputs.set(id, {
      x: Math.sign(+k.x || 0),
      z: Math.sign(+k.z || 0),
      low: !!k.low,
      run: !!k.run,
      hold: !!k.hold,
      t: s.time,
    });
    if (p.down) return;
    if (p.hide < 0) {
      if (k.action === "F") {
        p.light = !p.light;
        emit("lamp", p);
      }
      if (k.action === "G" || k.action === "throw")
        drop(p, k.action === "throw");
    }
    if (k.action !== "E") return;
    const a = focus(s, p);
    if (!a) return;
    const o = a.obj;
    switch (a.type) {
      case "door": {
        const i = doors.indexOf(o);
        if (
          states[i] &&
          [...players, s.npc, ...s.items].some(
            (q) =>
              Math.abs(q.x - o.x) < (o.v ? 0.51 : 1.51) &&
              Math.abs(q.z - o.z) < (o.v ? 1.51 : 0.51),
          )
        )
          return emit("msg", p, "Dvere sú zablokované");
        states[i] = !states[i];
        noise("door", o, 9);
        break;
      }
      case "hide":
        ai.hide(p);
        p.hide = shelters.indexOf(o);
        p.enter = s.time;
        p.angle = p.yaw;
        p.light = false;
        p.running = false;
        emit("door", p);
        break;
      case "exit":
        p.left = p.hide;
        p.leave = s.time;
        p.hide = -1;
        emit("door", p);
        break;
      case "item":
        if (o.type === "aa") p.charge = Math.min(100, p.charge + 48);
        else if (p.item) return emit("msg", p, "Plné ruky • G položiť");
        else p.item = { type: o.type };
        s.items.splice(s.items.indexOf(o), 1);
        emit("lamp", p);
        break;
    }
  }
  function hit(p) {
    if (p.safe > s.time) return;
    drop(p);
    p.down = true;
    p.attack = 2.75;
    p.from = p.hide;
    p.hide = -1;
    p.light = false;
    p.lives--;
    p.running = false;
    p.progress = 0;
    inputs.delete(p.id);
    emit("hit", p);
  }
  function release(q) {
    q.caged = q.down = false;
    q.safe = s.time + 6;
    q.x = 19;
    q.z = 7.5;
    q.progress = 0;
    emit("save", q);
  }
  function tick(dt) {
    if (s.end) return;
    s.time += dt;
    for (const o of [...s.items])
      if (o.air) {
        const x = o.x + o.vx * dt,
          z = o.z + o.vz * dt;
        if (free(x, z, 0.24, states)) {
          o.x = x;
          o.z = z;
        } else {
          o.vx *= -0.33;
          o.vz *= -0.33;
        }
        o.vy -= 13 * dt;
        o.y += o.vy * dt;
        if (o.y <= 0) {
          const broken = ["plate", "vase", "bottle"].includes(o.type);
          if (!o.bounce)
            noise(
              broken
                ? "shatter"
                : o.type === "book" || o.type === "fuel"
                  ? "step"
                  : "metal",
              o,
              types[o.type][1],
              true,
            );
          if (broken) {
            s.glass.push({ x: o.x, z: o.z });
            s.items.splice(s.items.indexOf(o), 1);
          } else if (!o.bounce) {
            o.bounce = true;
            o.vy *= -0.29;
            o.y = 0.01;
            o.vx *= 0.37;
            o.vz *= 0.37;
          } else {
            o.air = false;
            o.y = 0;
          }
        }
      }
    let opening = false;
    for (const p of players) {
      if (p.dead) continue;
      if (p.attack) {
        p.attack = Math.max(0, p.attack - dt);
        if (!p.attack) {
          if (!p.lives) {
            p.dead = true;
            p.down = false;
          } else {
            p.caged = true;
            p.x = 13;
            p.z = 7.5;
            p.yaw = -Math.PI / 2;
          }
        }
        continue;
      }
      const raw = inputs.get(p.id),
        k = raw && s.time - raw.t < 0.55 ? raw : { x: 0, z: 0 };
      if (!p.down && p.hide < 0) {
        p.crouch = !!k.low;
        const n = Math.hypot(k.x, k.z);
        p.running = !!(k.run && n && !k.low && !p.tired);
        p.energy = Math.max(
          0,
          Math.min(100, p.energy + dt * (p.running ? -16 : 9)),
        );
        if (!p.energy) p.tired = true;
        if (p.energy > 24) p.tired = false;
        const v =
          ((p.crouch ? 1.32 : p.running ? 5.8 : 2.86) *
            (p.item?.type === "fuel" ? 0.81 : 1) *
            dt) /
          (n || 1);
        const a = Math.sin(p.yaw),
          b = Math.cos(p.yaw);
        move(p, (b * k.x + a * k.z) * v, (b * k.z - a * k.x) * v, states);
        if (p.light) p.charge = Math.max(0, p.charge - dt * 0.24);
        if (s.time >= (p.noise || 0)) {
          if (n && s.glass.some((g) => dist(g, p) < 0.8))
            noise("shatter", p, 16);
          else if (p.running || p.light)
            ai.hear(p, p.running ? 29 : 12, s.time);
          p.noise = s.time + 0.65;
        }
      }
      const f = k.hold && focus(s, p);
      let task = "",
        duration = 1,
        done;
      if (f && f.type === "gen") {
        const i = panels.indexOf(f.obj),
          b = s.boards[i];
        if (!b.on && b.count === 4) {
          task = "Štart " + i;
          duration = 4;
          done = () => {
            b.on = true;
            s.rage = s.time + 28;
            noise("engine", f.obj, 200, true);
          };
        } else if (!b.on && p.item?.type === "fuel") {
          task = "Benzín " + i;
          duration = 6;
          done = () => {
            b.count++;
            p.item = null;
            emit("save", p);
          };
        }
      } else if (f && f.type === "save") {
        task = "Záchrana " + f.obj.id;
        duration = 5;
        done = () => release(f.obj);
      } else if (f && f.type === "escape" && p.caged) {
        task = "Zámok";
        duration = 7;
        done = () => release(p);
      } else if (f && f.type === "gate" && s.boards.every((b) => b.on)) {
        task = "Brána";
        duration = 15;
        done = () => (s.end = "Brána je otvorená");
      }
      if (!task || task !== p.task) p.progress = 0;
      p.task = task;
      if (task) {
        if (!p.progress && task !== "Zámok" && !task.startsWith("Benzín"))
          noise(
            task.startsWith("Štart") ? "engine" : "door",
            p,
            task.startsWith("Štart") ? 200 : 25,
            task.startsWith("Štart"),
          );
        p.progress += dt / duration;
        if (task === "Brána") opening = Math.max(opening, p.progress * 15);
        if (p.progress >= 1 - 1e-8) {
          done();
          p.progress = 0;
          p.task = "";
        }
      }
    }
    s.open = opening || 0;
    ai.tick(s, dt, hit);
    if (s.creak != null) {
      emit("door", doors[s.creak]);
      delete s.creak;
    }
    if (
      !players.some((p) => p.attack) &&
      players.every((p) => p.dead || (p.caged && !s.solo))
    )
      s.end = "Kláštor stíchol";
  }
  return {
    s,
    tick,
    command,
    remove(p) {
      drop(p);
      inputs.delete(p.id);
      players.splice(players.indexOf(p), 1);
    },
  };
}
