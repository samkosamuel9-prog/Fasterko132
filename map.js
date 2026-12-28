// Shared geometry for collision, visibility, navigation and rendering.
export const barrels = [],
  walls = [],
  shelters = [],
  rooms = [],
  panels = [],
  blocks = [],
  slots = [];
export const starts = [
  [8, 12],
  [104, 12],
  [8, 108],
  [104, 108],
  [56, 12],
];
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const cell = (p) => Math.floor(p.x / 16) + 7 * Math.floor(p.z / 16);
export const gate = { x: 56, z: 110 };
function box(x, z, w, d, h, c, y = 0, solid = false) {
  blocks.push({ x, z, w, d, h, c, y });
  if (solid) walls.push({ x, z, a: w / 2, b: d / 2, h });
}
const solid = (...v) => box(...v, 0, true);
const oak = 0x654333,
  iron = 0x383538,
  stone = 0x77726c,
  bone = 0xb0a18a;
function cross(x, z, y, s = 1) {
  box(x, z, 0.13 * s, 0.12 * s, 1.3 * s, iron, y);
  box(x, z, 0.84 * s, 0.13 * s, 0.13 * s, iron, y + 0.82 * s);
}
function partition(x, z, vertical, closed) {
  function beam(offset, w, h, c, y = 0, collide = false) {
    box(
      x + (vertical ? 0 : offset),
      z + (vertical ? offset : 0),
      vertical ? 0.42 : w,
      vertical ? w : 0.42,
      h,
      c,
      y,
      collide,
    );
  }
  if (closed) return beam(0, 16, 5, stone, 0, true);
  for (const sign of [-1, 1]) {
    beam(sign * 5, 6, 5, stone, 0, true);
    beam(sign * 1.93, 0.48, 3.8, iron, 0, true);
    beam(sign * 1.68, 0.64, 0.34, bone, 3.1);
    beam(sign * 1.45, 0.76, 0.35, bone, 3.44);
  }
  beam(0, 4, 1.22, stone, 3.78);
}
for (let j = 0; j < 7; j++)
  for (let i = 0; i < 7; i++) {
    const id = 7 * j + i,
      x = i * 16 + 8,
      z = j * 16 + 8;
    const zone =
      j < 2
        ? "Katakomby"
        : i > 4 && j < 5
          ? "Cintorín"
          : i >= 2 && i <= 4 && j >= 2 && j <= 4
            ? "Dvor"
            : j >= 5
              ? "Južné krídlo"
              : "Kláštor";
    const out = ["Dvor", "Cintorín"].includes(zone);
    const left = i === 0 || (j % 2 === 1 && i % 3 === 2),
      up = j === 0 || (i % 2 === 1 && j % 3 === 0);
    rooms.push({ x, z, id, zone, left, up });
    partition(x - 8, z, true, left);
    partition(x, z - 8, false, up);
    if (i === 6) partition(x + 8, z, true, true);
    if (j === 6) partition(x, z + 8, false, true);
    box(x, z, 16, 16, 0.2, out ? 0x495349 : 0x625e59, -0.2);
    if (!out) box(x, z, 16, 16, 0.2, iron, 5);
    // Recesses leave the central aisles open in both directions.
    for (let k = 0; k < 4; k++) {
      const a = k % 2 ? 1 : -1,
        b = k >= 2 ? 1 : -1,
        u = x + 4.7 * a,
        v = z + 4.7 * b;
      slots.push({ x: u - 1.95 * a, z: v - 1.65 * b, id });
      const type = k === 0 ? (out ? 3 : id % 3) : 3 + ((id + k) % 5);
      if (type < 3)
        shelters.push({
          x: u,
          z: v,
          kind: ["Skriňa", "Posteľ", "Lavica"][type],
        });
      if (type === 0) {
        solid(u, v, 2, 1.3, 2.85, oak);
        for (const s of [-1, 1]) {
          box(u + s * 0.48, v + 0.67, 0.89, 0.06, 2.53, 0x49332b, 0.12);
          box(u + s * 0.12, v + 0.73, 0.07, 0.07, 0.3, 0xe3b664, 1.2);
        }
        box(u, v, 2.2, 1.45, 0.16, iron, 2.84);
      } else if (type < 3 || type === 5) {
        const h = type === 1 ? 0.79 : type === 2 ? 0.65 : 1.04;
        walls.push({ x: u, z: v, a: 1.5, b: 0.59, h });
        box(u, v, 3, 1.18, 0.17, oak, h - 0.17);
        for (const s of [-1, 1])
          for (const t of [-1, 1])
            box(u + 1.32 * s, v + 0.44 * t, 0.16, 0.16, h, iron);
        if (type === 1) {
          box(u, v, 2.9, 1.1, 0.16, bone, h);
          box(u - 1, v, 0.68, 0.94, 0.18, 0xd1c4aa, h + 0.16);
        }
        if (type === 2) box(u, v - 0.51, 3, 0.14, 0.8, oak, h);
        if (type === 5) {
          box(u, v, 0.12, 0.12, 0.45, bone, h);
          box(u, v, 0.08, 0.08, 0.14, 0xff9635, h + 0.45);
        }
      } else if (type === 3 || type === 4) {
        shelters.push({
          x: u,
          z: v,
          kind: type === 3 ? "Debny" : "Sudy",
          low: true,
        });
        if (type === 3) solid(u, v, 1.6, 1.6, 1.65, oak);
        if (type === 3) {
          for (const y of [0.08, 1.41])
            box(u, v, 1.68, 1.68, 0.16, 0x93724b, y);
          box(u + 0.24, v, 0.95, 0.95, 0.85, 0x503829, 1.65);
        } else {
          barrels.push({ x: u, z: v });
          walls.push({ x: u, z: v, a: 0.8, b: 0.8, h: 1.65 });
        }
      } else if (out || j < 2) {
        solid(u, v, 1.35, 0.8, 1.46, stone);
        box(u, v, 1.6, 1, 0.22, bone, 1.45);
        cross(u, v, 1.67);
        solid(u + 1.45 * a, v + 1.5 * b, 0.86, 0.54, 1.15, stone);
      } else {
        solid(u, v, 2.6, 0.8, 2.72, 0x392722);
        for (let n = 0; n < 4; n++) {
          box(u, v, 2.75, 0.97, 0.12, oak, n * 0.65 + 0.1);
          for (let l = 0; l < 7; l++)
            box(
              u - 1 + l * 0.31,
              v + 0.37,
              0.24,
              0.21,
              0.3 + (l % 3) * 0.08,
              [0x693531, 0x918066, 0x46534a][l % 3],
              n * 0.65 + 0.21,
            );
        }
      }
    }
    if (!out) {
      for (const a of [-1, 1]) {
        box(x + 3.1 * a, z, 0.32, 16, 0.37, 0x483633, 4.64);
        box(x, z + 3.1 * a, 16, 0.32, 0.28, 0x483633, 4.71);
      }
      // A hanging iron chandelier over the central aisle.
      box(x, z, 0.065, 0.065, 1.28, iron, 3.72);
      box(x, z, 1.7, 0.1, 0.1, iron, 3.67);
      for (const a of [-1, 1]) {
        box(x + 0.76 * a, z, 0.12, 0.12, 0.31, bone, 3.77);
        box(x + 0.76 * a, z, 0.07, 0.07, 0.15, 0xff9635, 4.08);
      }
    }
    if (j < 2) {
      for (const a of [-1, 1])
        for (const y of [0.6, 1.67, 2.74]) {
          box(x + 7.72 * a, z + 4.8, 0.22, 4, 0.85, 0x231f21, y);
          box(x + 7.55 * a, z + 4.8, 0.32, 4, 0.11, bone, y);
          box(x + 7.51 * a, z + 4.8, 0.28, 2.36, 0.41, 0x716156, y + 0.12);
        }
    }
    if (id === 0 || id === 45 || id === 13) {
      for (const a of [-1, 1]) {
        box(x + a * 4.68, z - 7.63, 1.1, 0.08, 3.86, 0x732f29, 0.84);
        box(x + a * 4.68, z - 7.55, 0.09, 0.08, 1.47, bone, 2.28);
        box(x + a * 4.68, z - 7.55, 0.65, 0.08, 0.09, bone, 3.24);
      }
      box(x, z, 2.55, 14, 0.026, 0x742f2a);
    }
    if (id === 7) {
      for (let k = 0; k < 4; k++)
        box(x - 7.46, z, 0.42, 15, 0.36, 0x834f36, 1.2 + k * 0.64);
    }
    // Sconces, stone plinths and devotional crosses.
    for (const s of [-1, 1]) {
      box(x + s * 3, z - 7.63, 0.24, 0.26, 0.81, iron, 1.84);
      box(x + s * 3, z - 7.46, 0.16, 0.12, 0.43, 0xff9635, 2.12);
      box(x + s * 5, z - 7.72, 5.8, 0.24, 0.41, iron);
    }
    cross(x - 5, z - 7.63, 1.42, 1.45);
  }
for (const [id, name] of [
  [7, "Kotolňa"],
  [13, "Kaplnka"],
  [45, "Brána"],
]) {
  const { x, z } = rooms[id];
  panels.push({ x: x + 3, z: z - 7, name, id });
  solid(x + 3, z - 7, 1.76, 0.77, 2.2, iron);
  box(x + 3, z - 6.57, 1.52, 0.13, 1.51, 0x786146, 0.56);
  for (let k = 0; k < 4; k++)
    box(x + 2.55 + k * 0.3, z - 6.44, 0.15, 0.13, 0.54, iron, 0.92);
}
for (let i = -6; i <= 6; i++) box(56 + i * 0.32, 111.57, 0.14, 0.28, 4.7, iron);
for (const y of [1, 3]) box(56, 111.5, 4.2, 0.25, 0.19, iron, y);
cross(56, 111.25, 2, 1.64);
export const near = rooms.map((r) =>
  walls.filter(
    (w) => Math.abs(r.x - w.x) < 10 + w.a && Math.abs(r.z - w.z) < 10 + w.b,
  ),
);
export function free(x, z, r = 0.34) {
  return (
    x > 0 &&
    z > 0 &&
    x < 112 &&
    z < 112 &&
    !near[cell({ x, z })].some(
      (w) => Math.abs(w.x - x) < w.a + r && Math.abs(w.z - z) < w.b + r,
    )
  );
}
export function move(p, dx, dz) {
  if (free(p.x + dx, p.z)) p.x += dx;
  if (free(p.x, p.z + dz)) p.z += dz;
}
export function clear(a, b) {
  const n = Math.ceil(dist(a, b) * 5);
  for (let i = 1; i < n; i++)
    if (!free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0.01))
      return false;
  return true;
}
export function scatter() {
  const items = [],
    pool = rooms.map((r) => r.id).filter((i) => ![7, 13, 45].includes(i));
  function take(list) {
    return list.splice(Math.floor(Math.random() * list.length), 1)[0];
  }
  function add(id, type, circuit = -1) {
    const s = take(slots.filter((s) => s.id === id));
    items.push({ ...s, type, circuit });
  }
  // Eight good fuses per circuit, mostly far from the matching board.
  for (let round = 0; round < 8; round++)
    for (let c = 0; c < 3; c++) {
      const far = pool.filter((i) => dist(rooms[i], panels[c]) > 58);
      const id = take(far.length ? far : pool.slice());
      pool.splice(pool.indexOf(id), 1);
      add(id, round === 1 && c !== 1 ? "heavy" : "fuse", c);
    }
  for (let c = 0; c < 2; c++) add(take(pool), "bad", c);
  while (pool.length) add(take(pool), "aa");
  return items;
}
