export const blocks = [],
  walls = [],
  barrels = [],
  rooms = [],
  doors = [],
  shelters = [],
  panels = [],
  slots = [],
  marks = [];
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const X = [0, 17, 23, 46, 66, 79, 83, 112],
  Z = [0, 15, 20, 39, 63, 69, 96, 112];
const names = [
  "Cela|Chodba|Ošetrovňa|Archív|WC|Chodba|Práčovňa",
  "Chodba|Chodba|Galéria|Spojnica|Galéria|Chodba|Chodba",
  "Kotolňa|Chodba|Kuchyňa|Jedáleň|Sprchy|Chodba|Kaplnka",
  "Katakomby|Chodba|Knižnica|Nádvorie|Spálňa|Chodba|Cintorín",
  "Pivnica|Chodba|Galéria|Chodba|Galéria|Chodba|Chodba",
  "Sklad|Chodba|Spálňa|Krížová sieň|Kancelária|Chodba|Katakomby",
  "WC|Chodba|Ošetrovňa|Vrátnica|Sklad|Chodba|Refektár",
]
  .join("|")
  .split("|");
export function cell(p) {
  return (
    X.slice(1).filter((x) => x <= p.x).length +
    7 * Z.slice(1).filter((z) => z <= p.z).length
  );
}
export const starts = [
    [34, 12],
    [95, 12],
    [8, 109],
    [97, 109],
    [56, 89],
  ],
  gate = { x: 56, z: 111 },
  jail = { x: 17, z: 7.5 };
const wood = 0x674737,
  iron = 0x40393a,
  stone = 0x787776,
  white = 0xbeb9a3,
  rust = 0x833e28;
function box(x, z, w, d, h, c, y = 0, solid = false) {
  blocks.push({ x, z, w, d, h, c, y });
  if (solid) walls.push({ x, z, a: w / 2, b: d / 2, h });
}
const solid = (...v) => box(...v, 0, true);
function wall(x, z, len, v, kind) {
  function beam(off, l, h, y = 0, c = stone, hit = false) {
    box(
      x + (v ? 0 : off),
      z + (v ? off : 0),
      v ? 0.32 : l,
      v ? l : 0.32,
      h,
      c,
      y,
      hit,
    );
  }
  if (!kind) return beam(0, len, 5, 0, stone, true);
  for (let s of [-1, 1]) {
    beam((s * (len + 2.6)) / 4, (len - 2.6) / 2, 5, 0, stone, true);
    beam(s * 1.3, 0.22, 3.3, 0, iron, true);
    beam(s * 1.05, 0.5, 0.32, 2.85, wood);
  }
  beam(0, 2.6, 1.83, 3.17);
  if (kind === 2) doors.push({ x, z, v });
  if (kind === 3)
    for (let k = -5; k <= 5; k++) beam(k * 0.22, 0.09, 3.2, 0, iron, true);
}
function cross(x, z, y, c = iron) {
  box(x, z, 0.11, 0.13, 1.2, c, y);
  box(x, z, 0.7, 0.14, 0.12, c, y + 0.74);
}
function table(x, z, w = 3, d = 1.3, h = 1, c = wood) {
  walls.push({ x, z, a: w / 2, b: d / 2, h });
  box(x, z, w, d, 0.15, c, h - 0.15);
  for (let a of [-1, 1])
    for (let b of [-1, 1])
      box(
        x + a * (w / 2 - 0.14),
        z + b * (d / 2 - 0.14),
        0.12,
        0.12,
        h - 0.15,
        iron,
      );
}
function furnish(x, z, type, k) {
  const side = k % 2 ? 1 : -1;
  switch (type) {
    case "WC":
      solid(x, z, 0.88, 1.16, 0.52, white);
      box(x, z - 0.46, 0.91, 0.26, 1.14, white);
      box(x, z + 0.09, 0.61, 0.68, 0.03, iron, 0.52);
      for (let a of [-1, 1]) solid(x + a * 1.02, z, 0.09, 2.4, 2.33, 0x596a64);
      box(x, z - 1.16, 2, 0.1, 2.3, 0x596a64);
      break;
    case "Umývadlo":
      solid(x, z, 1.65, 0.85, 0.85, white);
      box(x, z, 1.32, 0.6, 0.03, 0x554544, 0.85);
      box(x, z - 0.39, 0.1, 0.1, 0.4, iron, 0.86);
      box(x, z - 0.53, 1.52, 0.11, 1.2, 0x799291, 1.35);
      break;
    case "Sprchy":
      solid(x, z, 2, 0.17, 2.9, 0x7d928e);
      box(x, z + 0.16, 0.1, 0.11, 2.51, iron);
      box(x, z + 0.43, 0.29, 0.63, 0.1, iron, 2.42);
      box(x, z + 0.9, 1.94, 1.7, 0.04, white);
      break;
    case "Posteľ":
    case "Ošetrovňa":
      table(x, z, 3.1, 1.58, 0.85, iron);
      box(x, z, 3.1, 1.58, 0.25, white, 0.85);
      box(x - 1, z, 0.66, 1.27, 0.17, white, 1.1);
      box(
        x + 0.5,
        z,
        1.95,
        1.62,
        0.12,
        type === "Posteľ" ? 0x58413a : 0x586964,
        1.1,
      );
      box(x - 1.5, z, 0.12, 1.59, 1.5, iron);
      break;
    case "Knižnica":
    case "Archív":
      solid(x, z, 2.76, 0.7, 3.46, wood);
      for (let l = 0; l < 5; l++) {
        box(x, z, 2.95, 1, 0.1, iron, l * 0.65 + 0.12);
        for (let m = 0; m < 10; m++)
          box(
            x - 1.22 + m * 0.27,
            z + 0.4,
            0.22,
            0.23,
            0.29 + ((l + m) % 3) * 0.1,
            [0x6a2c25, 0x907952, 0x415344][(m + l) % 3],
            0.22 + l * 0.65,
          );
      }
      break;
    case "Katakomby":
    case "Cintorín":
    case "Nádvorie":
      solid(x, z, 1.45, 0.65, 1.48, stone);
      box(x, z, 1.63, 0.88, 0.18, white, 1.42);
      cross(x, z, 1.6);
      break;
    case "Kaplnka":
    case "Krížová sieň":
      table(x, z, 3.4, 0.91, 0.61);
      box(x, z - 0.42, 3.4, 0.13, 1.05, wood, 0.5);
      break;
    case "Kuchyňa":
    case "Práčovňa":
      solid(x, z, 2.48, 1.15, 1.25, white);
      for (let a of [-1, 1]) {
        box(x + 0.56 * a, z + 0.59, 0.94, 0.06, 0.74, iron, 0.24);
        box(x + 0.56 * a, z + 0.63, 0.59, 0.05, 0.4, 0x18202a, 0.4);
        box(x + 0.56 * a, z, 0.74, 0.72, 0.05, iron, 1.25);
        for (let m = 0; m < 3; m++)
          box(
            x + 0.56 * a + m * 0.18 - 0.18,
            z + 0.63,
            0.1,
            0.08,
            0.08,
            rust,
            1.06,
          );
      }
      break;
    case "Kotolňa":
    case "Sklad":
    case "Pivnica":
      barrels.push({ x, z });
      walls.push({ x, z, a: 0.84, b: 0.84, h: 1.6 });
      solid(x + side * 1.53, z, 1.24, 1.32, 1.14, wood);
      for (let y of [0.15, 0.91])
        box(x + side * 1.53, z, 1.29, 1.4, 0.12, iron, y);
      break;
    case "Debny":
      solid(x, z, 2.1, 1.3, 1.74, wood);
      for (const y of [0.12, 1.45]) box(x, z, 2.2, 1.4, 0.15, 0x966847, y);
      solid(x + 1.6, z, 0.9, 1, 1.1, wood);
      break;
    case "Skriňa":
      solid(x, z - 0.6, 2, 0.18, 2.6, wood);
      for (let a of [-1, 1]) box(x + a * 0.94, z, 0.13, 1.28, 2.6, wood);
      box(x, z, 2, 1.34, 0.14, wood, 2.54);
      walls.push({ x, z, a: 1, b: 0.65, h: 2.6 });
      break;
    default:
      table(x, z);
      for (let m = -1; m <= 1; m++)
        box(x + m * 0.83, z, 0.48, 0.44, 0.05, m === 0 ? white : 0x856853, 1);
      box(x, z, 0.12, 0.12, 0.42, white, 1.06);
      box(x, z, 0.07, 0.07, 0.14, 0xff9635, 1.48);
      if (type !== "Stôl") {
        solid(x + 0.7, z + 1.15, 0.66, 0.64, 0.54, wood);
        box(x + 0.7, z + 1.43, 0.67, 0.1, 1.09, wood);
      }
  }
}
for (let j = 0; j < 7; j++)
  for (let i = 0; i < 7; i++) {
    const id = i + 7 * j,
      L = X[i],
      R = X[i + 1],
      N = Z[j],
      B = Z[j + 1],
      x = (L + R) / 2,
      z = (N + B) / 2,
      w = R - L,
      d = B - N,
      zone = names[id],
      hall = w <= 6 || d <= 6,
      out = ["Cintorín", "Nádvorie"].includes(zone);
    rooms.push({ x, z, id, zone, L, R, N, B });
    wall(
      L,
      z,
      d,
      true,
      !i
        ? 0
        : id === 1
          ? 3
          : [2, 4, 6, 15, 16, 19, 23, 25, 36, 37, 39, 41, 43, 46].includes(id)
            ? 2
            : [11, 20, 38, 47].includes(id)
              ? 0
              : 1,
    );
    wall(
      x,
      N,
      w,
      false,
      !j || id === 7
        ? 0
        : [9, 10, 13, 14, 18, 24, 27, 35, 40, 44, 48].includes(id)
          ? 2
          : [17, 26, 30, 42].includes(id)
            ? 0
            : 1,
    );
    if (i === 6) wall(R, z, d, true, 0);
    if (j === 6) wall(x, B, w, false, 0);
    box(x, z, w, d, 0.2, out ? 0x45513f : id % 2 ? 0x57534c : 0x766758, -0.2);
    if (!out) box(x, z, w, d, 0.16, iron, 5);
    if (!out && id % 3 !== 1)
      box(x, z, Math.min(w - 1, 2.3), d - 0.6, 0.02, 0x712726);
    if (hall) {
      if (d >= 14)
        for (let m of [-1, 1]) {
          const u = L + 0.57,
            v = z + m * 3.1;
          solid(u, v, 0.49, 1.39, 0.88, wood);
          box(u, v, 0.14, 0.14, 0.52, white, 0.88);
          box(u, v, 0.08, 0.08, 0.17, 0xff9635, 1.4);
        }
      if (w >= 12)
        for (let a of [-1, 1]) {
          cross(x + a * 3, N + 0.31, 1.4);
          box(x + a * 3, N + 0.24, 1.38, 0.1, 2, wood, 1);
        }
      continue;
    }
    slots.push({ id, x: L + 3, z: z - 1.8 }, { id, x: R - 3, z: z + 1.85 });
    const gen = [14, 20, 45].includes(id);
    if (gen) panels.push({ x: R - 3, z: N + 2, name: zone });
    const count = Math.floor(d / 5);
    let k = 0;
    for (let row = 0; row < count; row++)
      for (let a of [-1, 1]) {
        const u = a < 0 ? L + 3 : R - 3,
          v = N + 2.25 + (row * (d - 4.5)) / (count - 1);
        if (Math.abs(v - z) < 2.9 || (gen && a > 0 && !row)) continue;
        let type = zone;
        if (!row && a < 0 && !gen && id !== 0) {
          type = [21, 35, 41].includes(id)
            ? "Debny"
            : zone === "WC"
              ? "WC"
              : zone === "Spálňa" || zone === "Ošetrovňa"
                ? "Posteľ"
                : zone === "Jedáleň" || zone === "Refektár"
                  ? "Stôl"
                  : "Skriňa";
          shelters.push({ x: u, z: v, kind: type, id });
        } else if (zone === "WC" && a > 0) type = "Umývadlo";
        else if (zone === "Spálňa") type = "Posteľ";
        else if (zone === "Ošetrovňa" && row % 2) type = "Umývadlo";
        furnish(u, v, type, k++);
      }
    if (zone === "Kaplnka") {
      cross(x - 3, N + 0.41, 2.32, 0xc0ad83);
      box(x - 3, N + 0.25, 2.8, 0.1, 4, 0x5c1a21, 0.5);
      for (const a of [-1, 1])
        for (let n = 0; n < 4; n++) {
          box(x + a * 2.7 + n * 0.18, N + 0.64, 0.12, 0.12, 0.42, white, 1.31);
          box(
            x + a * 2.7 + n * 0.18,
            N + 0.64,
            0.073,
            0.08,
            0.14,
            0xff9635,
            1.73,
          );
        }
    }
    if (zone === "Kuchyňa" || zone === "Práčovňa") {
      box(x + 3, B - 0.69, 2.15, 1, 2.94, white, 0, true);
      for (let y of [0.8, 2.27]) {
        box(x + 3, B - 1.22, 2, 0.07, 1.35, 0x69716b, y - 0.7);
        box(x + 2.35, B - 1.31, 0.1, 0.1, 0.68, iron, y - 0.41);
      }
    }
    if (zone === "Ošetrovňa" || zone === "Spálňa") {
      for (let a of [-1, 1]) {
        const u = x + a * 3.1;
        box(u, N + 0.46, 2.4, 0.25, 2.62, 0x485b5b, 0.97);
        for (let n = 0; n < 6; n++)
          box(u - 1 + n * 0.4, N + 0.62, 0.14, 0.12, 2.57, 0x7d8d85, 1);
        box(u, N + 0.5, 2.76, 0.2, 0.13, iron, 3.55);
        if (zone === "Ošetrovňa") {
          box(u, N + 0.72, 0.22, 0.1, 1.06, 0x862b21, 1.74);
          box(u, N + 0.72, 1.06, 0.1, 0.22, 0x862b21, 2.16);
        }
      }
    }
    if (zone === "Knižnica") {
      for (let a of [-1, 1])
        box(R - 0.44, z - 3 + a * 0.54, 0.17, 0.16, 3.71, wood);
      for (let n = 0; n < 9; n++)
        box(R - 0.44, z - 3, 0.14, 1.14, 0.11, wood, n * 0.4 + 0.3);
    }
    if (w > 19)
      for (let a of [-1, 1])
        for (let b of [-1, 1]) {
          const u = x + a * 4.4,
            v = z + b * 4;
          if (
            zone === "Kaplnka" ||
            zone === "Knižnica" ||
            zone === "Jedáleň" ||
            zone === "Cintorín"
          )
            furnish(u, v, zone, 1);
          else {
            solid(u, v, 0.87, 0.87, 5, stone);
            box(u, v, 1.23, 1.23, 0.35, iron, 4.6);
            box(u, v, 1.13, 1.13, 0.37, iron);
          }
        }
    if (zone === "Kotolňa" || zone === "Pivnica" || zone === "Práčovňa")
      for (let k = 0; k < 4; k++)
        box(L + 0.41, z, 0.23, d, 0.21, rust, 3.1 + k * 0.36);
    for (let a of [-1, 1]) {
      box(x + a * 2.7, N + 0.31, 0.18, 0.22, 0.76, iron, 1.74);
      box(x + a * 2.7, N + 0.48, 0.13, 0.14, 0.39, 0xff9635, 2);
      cross(x + a * 4.4, N + 0.33, 2.38);
    }
    if (!out) {
      box(x, z, 0.08, 0.08, 1.43, iron, 3.55);
      box(x, z, 1.71, 0.16, 0.13, wood, 3.56);
    }
    if (!out)
      for (let k = 0; k < 2; k++) {
        const u = x + (k ? 1 : -1) * 3.25;
        box(u, B - 0.3, 1.84, 0.17, 2.26, wood, 1.39);
        box(u, B - 0.42, 1.59, 0.07, 2.01, 0x251e19, 1.51);
        cross(u, B - 0.54, 1.86, 0xc0aa7c);
      }
    for (let m = 0; m < 10; m++)
      marks.push({
        x: L + 1 + (((id * 17 + m * 43) % 97) / 97) * (w - 2),
        z: N + 1 + (((id * 31 + m * 19) % 89) / 89) * (d - 2),
        m,
      });
  }
for (let i = -6; i <= 6; i++) box(56 + i * 0.32, 111.62, 0.13, 0.18, 4, iron);
cross(56, 111.4, 1.8, white);
for (const p of panels) walls.push({ ...p, a: 1.26, b: 0.7, h: 1.51 });
const near = rooms.map((r) =>
  walls.filter(
    (w) =>
      w.x + w.a >= r.L - 1 &&
      w.x - w.a <= r.R + 1 &&
      w.z + w.b >= r.N - 1 &&
      w.z - w.b <= r.B + 1,
  ),
);
export function free(x, z, r = 0.34, states) {
  if (x <= 0 || z <= 0 || x >= 112 || z >= 112) return false;
  if (
    near[cell({ x, z })].some(
      (w) => Math.abs(x - w.x) < w.a + r && Math.abs(z - w.z) < w.b + r,
    )
  )
    return false;
  return (
    !states ||
    !doors.some(
      (d, i) =>
        !states[i] &&
        Math.abs(x - d.x) < (d.v ? 0.12 : 1.2) + r &&
        Math.abs(z - d.z) < (d.v ? 1.2 : 0.12) + r,
    )
  );
}
export function move(p, x, z, states) {
  if (free(p.x + x, p.z, 0.34, states)) p.x += x;
  if (free(p.x, p.z + z, 0.34, states)) p.z += z;
}
export function clear(a, b, states) {
  const n = Math.ceil(dist(a, b) * 7);
  for (let i = 1; i < n; i++)
    if (
      !free(
        a.x + ((b.x - a.x) * i) / n,
        a.z + ((b.z - a.z) * i) / n,
        0.01,
        states,
      )
    )
      return false;
  return true;
}
export function scatter() {
  const pick = (a) => a.splice(Math.floor(Math.random() * a.length), 1)[0];
  const loot = [],
    pool = rooms.filter((r) => r.id && slots.some((o) => o.id === r.id));
  while (pool.length) {
    const r = pick(pool),
      list = slots.filter((o) => o.id === r.id);
    loot.push({ ...pick(list), type: loot.length < 24 ? "fuel" : "aa" });
    loot.push({
      ...list[0],
      type: ["bottle", "book", "vase", "pot", "plate", "tin"][r.id % 6],
    });
  }
  return loot;
}
