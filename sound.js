import { dist } from "./map.js";
export function audio(ac) {
  const master = ac.createGain(),
    lim = ac.createDynamicsCompressor();
  master.gain.value = 0.64;
  master.connect(lim).connect(ac.destination);
  const tracks = [];
  for (const n of [30, 24]) {
    const filter = ac.createBiquadFilter(),
      v = ac.createGain();
    filter.type = "lowpass";
    filter.frequency.value = 12000;
    v.gain.value = 0;
    filter.connect(v).connect(master);
    tracks.push({ v, filter });
    fetch("./media/" + n + ".mp3")
      .then((r) => r.arrayBuffer())
      .then((b) => ac.decodeAudioData(b))
      .then((buffer) => {
        const src = ac.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.connect(filter);
        src.start();
      });
  }
  const hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
    data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function fx(a, b, d, vol, kind = "sine", delay = 0) {
    const t = ac.currentTime + delay,
      g = ac.createGain();
    let src, f;
    if (kind === "noise") {
      src = ac.createBufferSource();
      src.buffer = hiss;
      const filter = ac.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.6;
      src.connect(filter).connect(g);
      f = filter.frequency;
    } else {
      src = ac.createOscillator();
      src.type = kind;
      src.connect(g);
      f = src.frequency;
    }
    f.setValueAtTime(a, t);
    f.exponentialRampToValueAtTime(b, t + d);
    g.gain.setValueAtTime(0.00001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.00002, vol), t + 0.019);
    g.gain.exponentialRampToValueAtTime(0.00001, t + d);
    g.connect(master);
    src.start(t);
    src.stop(t + d);
  }
  function play(type, v = 1) {
    if (type === "door") {
      fx(147, 54, 0.88, 0.12 * v, "sawtooth");
      fx(690, 179, 0.69, 0.32 * v, "noise");
      fx(95, 44, 0.34, 0.31 * v, "triangle", 0.49);
    }
    if (type === "shatter" || type === "metal") {
      for (let i = 0; i < 10; i++) {
        let f = (type === "metal" ? 420 : 2100) + Math.random() * 2400;
        fx(f, f * 0.94, 0.42, 0.071 * v, "sine", Math.random() * 0.24);
      }
      fx(4000, 740, 0.54, 0.42 * v, "noise");
    }
    if (type === "engine") {
      for (let i = 0; i < 11; i++)
        fx(85 + i * 4, 32, 0.41, 0.21 * v, "sawtooth", i * 0.102);
    }
    if (type === "hit") {
      fx(101, 28, 1.3, 0.57 * v, "sawtooth");
      for (let i = 0; i < 5; i++)
        fx(
          510 + i * 15,
          1130 + i * 40,
          1.45,
          0.082 * v,
          "sawtooth",
          0.16 + i * 0.022,
        );
      fx(3400, 970, 1.9, 0.7 * v, "noise", 0.2);
    }
  }
  let beat = 0,
    breath = 0,
    pour = 0,
    base = 0;
  function mix(s, p) {
    const t = ac.currentTime,
      d = dist(p, s.npc),
      chase = s.npc.target === p.id && !p.down;
    const proximity = Math.max(0, Math.min(1, (26 - d) / 18));
    tracks[0].filter.frequency.setTargetAtTime(380 + proximity * 8200, t, 0.36);
    tracks[0].v.gain.setTargetAtTime(
      chase || p.attack ? 0 : 0.105 + proximity * 0.43,
      t,
      0.39,
    );
    tracks[1].v.gain.setTargetAtTime(chase ? 0.74 : 0, t, 0.2);
    if ((d < 9 || p.hide >= 0) && t > beat) {
      fx(89, 37, 0.26, 0.38);
      fx(78, 39, 0.2, 0.29, "sine", 0.17);
      beat = t + (d < 9 ? 0.52 : 0.89);
    }
    if (p.hide >= 0 && t > breath) {
      fx(680, 1400, 1.06, 0.16, "noise");
      fx(1230, 470, 1.32, 0.16, "noise", 1);
      breath = t + 2.6;
    }
    if (p.task?.startsWith("Benzín") && t > pour) {
      fx(560, 280, 0.49, 0.42, "noise");
      fx(180, 390, 0.17, 0.13, "sine", 0.06);
      pour = t + 0.125 + Math.random() * 0.16;
    }
    if (t > base) {
      base = t + 0.22;
      for (const q of s.players)
        if (q.task?.startsWith("Štart") && dist(q, p) < 20)
          fx(97, 48, 0.31, 0.095, "sawtooth");
    }
  }
  return { mix, play };
}
