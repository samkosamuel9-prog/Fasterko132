import { audio } from "./sound.js";
let score;
import { network } from "./net.js";
import {
  dist,
  rooms,
  cell,
  panels,
  shelters,
  walls,
  doors,
  jail,
  gate,
} from "./map.js";
import { player, simulation, focus, label, letter } from "./world.js";
import { renderer } from "./render.js";
const $ = (id) => document.getElementById(id);
let host = false,
  me = 0,
  code = "",
  sim,
  s,
  draw,
  ac,
  pitch = 0,
  yaw = 0,
  lastSent = 0,
  lastStep = 0,
  lastNotice = 0,
  panic = false,
  lastGate = 0;
let players = [],
  held = new Set(),
  locked = false,
  finished = false;
const mine = () => s?.players.find((p) => p.id === me);
const net = network(receive, leave, failure);
if (new URLSearchParams(location.search).has("local"))
  $("info").textContent = "Test v kartách • len v tomto prehliadači";
function failure(text) {
  if (s) return finish(text);
  $("info").textContent = text;
  $("back").hidden = false;
}
function init() {
  ac ??= new AudioContext();
  score ??= audio(ac);
  ac.resume();
  try {
    draw ??= renderer($("view"));
  } catch (e) {
    failure("WebGL 2 nie je dostupné. Skontroluj hardvérovú akceleráciu.");
    throw e;
  }
}
function tone(type, volume = 1) {
  if (!ac) return;
  score.play(type, volume);
  const [a, b, d, w] = {
    lamp: [1300, 290, 0.058, "square"],
    step: [104, 31, 0.13, "triangle"],
    door: [185, 46, 0.46, "sawtooth"],
    fuse: [730, 82, 0.17, "square"],
    hit: [194, 21, 0.82, "sawtooth"],
    alarm: [80, 460, 0.58, "sawtooth"],
    save: [280, 520, 0.19, "sine"],
  }[type] || [80, 40, 0.12, "triangle"];
  const o = ac.createOscillator(),
    v = ac.createGain(),
    t = ac.currentTime;
  o.type = w;
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + d);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(
    (type === "step" ? 0.18 : 0.064) * volume,
    t + 0.009,
  );
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(v).connect(ac.destination);
  o.start();
  o.stop(t + d);
}
function event(e) {
  const p = mine();
  if (!p) return;
  if (e.text && e.id === me) {
    $("notice").textContent = e.text;
    lastNotice = performance.now();
  } else if (!e.text && dist(p, e) < 19) tone(e.sound, 1 - dist(p, e) / 20);
}
function emit(sound, p, text) {
  const e = { sound, x: p.x, z: p.z, id: p.id, text };
  event(e);
  net.broadcast({ event: e });
}
function lobby() {
  $("entry").hidden = true;
  $("room").hidden = false;
  $("pin").textContent = code;
  $("start").hidden = !host;
  $("back").hidden = false;
  $("roster").textContent = players
    .map(
      (p) =>
        (p.id === me ? "▸ " : "  ") + p.name + (p.id === 0 ? " • HOST" : ""),
    )
    .join("\n");
  $("info").textContent = host
    ? "Pošli kód kamarátom. Po štarte sa lobby uzamkne."
    : "Čakáš na hostiteľa…";
  if (host) net.broadcast({ roster: players });
}
function receive(id, m) {
  if (!m || typeof m !== "object") return;
  if (host) {
    if (m.join && !players.some((p) => p.id === id)) {
      if (sim || players.length >= 5)
        return net.send({ error: "Noc už začala alebo je plno." }, id);
      const slot = [1, 2, 3, 4].find((i) => !players.some((p) => p.slot === i));
      players.push(player(id, String(m.join).slice(0, 16), slot));
      net.send({ id }, id);
      lobby();
    } else if (m.key) sim?.command(id, m.key);
  } else {
    if (m.id) me = m.id;
    if (m.roster) {
      players = m.roster;
      lobby();
    }
    if (m.world) {
      if (!s) begin(m.world);
      else s = m.world;
    }
    if (m.event) event(m.event);
  }
}
function leave(id) {
  const p = players.find((q) => q.id === id);
  if (!p) return;
  if (sim) sim.remove(p);
  else {
    players = players.filter((q) => q !== p);
    lobby();
  }
}
function enter(mode) {
  code = $("code").value.trim().toUpperCase();
  if (mode === "join" && !/^[A-Z0-9]{6}$/.test(code))
    return failure("Zadaj šesť znakov kódu.");
  init();
  host = mode !== "join";
  $("entry").hidden = true;
  $("info").textContent = "Pripájam…";
  const name = $("nick").value.trim() || "Pútnik";
  if (host) {
    players = [player(0, name, 0)];
    code = Array.from(
      crypto.getRandomValues(new Uint8Array(6)),
      (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32],
    ).join("");
    if (mode === "solo") return start();
  }
  net.connect(code, host, () => (host ? lobby() : net.send({ join: name })));
}
for (const mode of ["solo", "host", "join"])
  $(mode).onclick = () => enter(mode);
$("start").onclick = start;
function start() {
  sim = simulation(players, emit);
  begin(sim.s);
  net.broadcast({ world: s });
  lock();
}
function begin(world) {
  s = world;
  $("menu").hidden = true;
  $("hud").hidden = false;
  $("pause").hidden = false;
}
function lock() {
  if (finished) return location.reload();
  ac.resume();
  const req = $("view").requestPointerLock();
  req?.catch(() => {
    $("title").textContent = "Klikni znova pre ovládanie";
  });
}
$("resume").onclick = lock;
function finish(text) {
  if (finished) return;
  finished = true;
  ac.suspend();
  document.exitPointerLock();
  $("pause").hidden = false;
  $("title").textContent = text;
  $("help").textContent = "Čas v kláštore " + clock(s.time);
  $("resume").textContent = "Späť do menu";
}
document.addEventListener("pointerlockchange", () => {
  locked = !!document.pointerLockElement;
  held.clear();
  $("pause").hidden = locked && !finished;
  if (!locked && !finished) $("title").textContent = "Noc pokračuje";
});
document.addEventListener("mousemove", (e) => {
  if (!locked) return;
  yaw -= e.movementX * 0.0021;
  pitch = Math.max(-1.48, Math.min(1.48, pitch - e.movementY * 0.0021));
});
const down = (k) => held.has(k);
addEventListener("mousedown", (e) => {
  if (locked && e.button === 0) input("throw");
});
function input(action) {
  if (!s || finished) return;
  const key = {
    x: +down("KeyD") - down("KeyA"),
    z: +down("KeyS") - down("KeyW"),
    yaw,
    low: down("ControlLeft") || down("KeyC"),
    run: down("ShiftLeft") || down("ShiftRight"),
    hold: down("KeyE"),
    action,
  };
  if (host) sim.command(0, key);
  else net.send({ key });
}
addEventListener("keydown", (e) => {
  if (!locked || finished) return;
  e.preventDefault();
  held.add(e.code);
  if (!e.repeat)
    input(
      ["KeyF", "KeyG", "KeyE"].includes(e.code) ? e.code.slice(-1) : undefined,
    );
});
addEventListener("keyup", (e) => {
  held.delete(e.code);
  if (locked) input();
});
addEventListener("blur", () => held.clear());
function chart(p) {
  const g = $("chart").getContext("2d");
  g.fillStyle = "#141419";
  g.fillRect(0, 0, 420, 420);
  g.save();
  g.scale(3.75, 3.75);
  g.fillStyle = "#a2856b";
  for (const w of walls)
    if (w.h === 5)
      g.fillRect(
        w.x - w.a,
        w.z - w.b,
        Math.max(w.a * 2, 0.45),
        Math.max(w.b * 2, 0.45),
      );
  g.fillStyle = "#c87742";
  doors.forEach((d, i) => {
    if (!s.doors[i])
      g.fillRect(
        d.x - (d.v ? 0.38 : 1.2),
        d.z - (d.v ? 1.2 : 0.38),
        d.v ? 0.76 : 2.4,
        d.v ? 2.4 : 0.76,
      );
  });
  g.font = "bold 4px monospace";
  g.fillStyle = "#ebad84";
  panels.forEach((b, i) => g.fillText(letter(i), b.x - 1, b.z + 3));
  g.fillText("CELA", 2, 5);
  g.fillText("BRÁNA", 50, 110);
  for (const q of s.players)
    if (!q.dead) {
      g.fillStyle = q.down ? "#f54737" : q.id === p.id ? "#ffd976" : "white";
      g.beginPath();
      g.arc(q.x, q.z, 1.32, 0, 7);
      g.fill();
    }
  g.strokeStyle = "#ffcd75";
  g.lineWidth = 0.42;
  g.beginPath();
  g.moveTo(p.x, p.z);
  g.lineTo(p.x - Math.sin(yaw) * 4, p.z - Math.cos(yaw) * 4);
  g.stroke();
  g.restore();
}
function clock(t) {
  return [Math.floor(t / 60), Math.floor(t % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
const noise = $("noise").getContext("2d"),
  pixels = noise.createImageData(240, 135),
  bytes = new Uint32Array(pixels.data.buffer);
setInterval(() => {
  for (let i = 0; i < bytes.length; i++)
    bytes[i] = 0xff000000 + 0x010101 * Math.floor(Math.random() * 170);
  noise.putImageData(pixels, 0, 0);
}, 95);
let before = performance.now(),
  lastNet = 0;
// A background host may receive fewer timer callbacks than a visible tab.
function advance(dt, now) {
  for (let d = dt; d > 0; d -= 0.025) sim.tick(Math.min(d, 0.025));
  if (now - lastNet >= 49 || s.end) {
    net.broadcast({ world: s });
    lastNet = now;
  }
}
setInterval(() => {
  if (!document.hidden || !sim || finished || s.end) return;
  const now = performance.now();
  advance(Math.min(1, (now - before) / 1000), now);
  before = now;
}, 50);
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - before) / 1000);
  before = now;
  if (!s || finished) return;
  if (now - lastSent > 32) {
    input();
    lastSent = now;
  }
  if (host) advance(dt, now);
  if (s.end) return finish(s.end);
  const p = mine();
  if (!p) return;
  const eye = p.dead ? s.players.find((q) => !q.dead && !q.down) || p : p;
  const moving =
    locked &&
    !p.dead &&
    !p.down &&
    p.hide < 0 &&
    ["KeyW", "KeyS", "KeyA", "KeyD"].some(down);
  const local = {
    ...p,
    yaw: p.caged ? -0.5 * Math.PI + Math.sin(yaw) * 0.76 : yaw,
  };
  score.mix(s, eye);
  draw(s, p.dead ? eye : local, pitch, now / 1000, moving);
  if (moving && now - lastStep > (p.running ? 276 : p.crouch ? 674 : 456)) {
    tone("step", p.crouch ? 0.24 : 1);
    lastStep = now;
  }
  const danger = s.npc.target === me;
  if (danger && !panic) tone("alarm");
  panic = danger;
  if (s.open && now - lastGate > 700 && dist(p, { x: 56, z: 110 }) < 28) {
    tone("door");
    lastGate = now;
  }
  $("top").textContent =
    "● REC  " +
    clock(s.time) +
    "   " +
    rooms[cell(eye)].zone.toUpperCase() +
    "\n" +
    s.boards
      .map((b, i) => letter(i) + " " + (b.on ? "ON" : b.count + "/4"))
      .join("   ");
  $("bottom").textContent =
    "ŽIVOTY " +
    p.lives +
    "   " +
    (p.light ? "LÚČ " : "VYP ") +
    Math.ceil(p.charge) +
    "%   DYCH " +
    Math.ceil(p.energy) +
    "%   [M] PLÁN\n" +
    label(p.item);
  $("team").textContent = s.players
    .map(
      (q) =>
        q.name +
        "  " +
        (q.dead
          ? "†"
          : q.caged
            ? "CELA"
            : q.attack
              ? "!"
              : q.hide >= 0
                ? "◌"
                : q.item
                  ? label(q.item)
                  : "·"),
    )
    .join("\n");
  const a = focus(s, local);
  $("hint").textContent = p.attack
    ? ""
    : p.dead
      ? "Sleduješ • " + eye.name
      : p.progress
        ? p.task + "   " + Math.floor(p.progress * 100) + " %"
        : p.caged && !s.solo
          ? "Cela • čakaj na pomoc pri mreži"
          : a
            ? (a.text.startsWith("Drž") ? "" : "[E] ") + a.text
            : "";
  $("plan").hidden = !down("KeyM") || !!p.attack;
  if (!$("plan").hidden) chart(p);
  if (now - lastNotice > 2200)
    $("notice").textContent = danger
      ? "VIDÍ ŤA"
      : s.npc.state === "BLOODLUST"
        ? "KRVAVÁ NOC"
        : "";
  $("hud").style.opacity = p.attack ? 0 : 1;
  $("tape").style.boxShadow =
    danger || p.attack ? "inset 0 0 12vw #a00a" : "none";
  $("tape").style.backgroundColor = p.attack
    ? "rgba(0,0,0," + Math.max(0, 1 - p.attack * 1.6) + ")"
    : "transparent";
  $("noise").style.opacity = p.attack ? 0.15 : 0.012;
}
requestAnimationFrame(frame);
