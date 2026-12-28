// PeerJS carries commands upstream and host snapshots downstream.
export function network(receive, leave, status) {
  if (new URLSearchParams(location.search).has("local"))
    return tabs(receive, leave, status);
  let peer,
    server,
    seq = 1;
  const links = new Map();
  function attach(c, hosting) {
    let id = 0;
    c.on("open", () => {
      if (hosting) {
        if (links.size >= 4) {
          c.send({ error: "Miestnosť je plná." });
          setTimeout(() => c.close(), 500);
          return;
        }
        id = seq++;
        links.set(id, c);
      } else server = c;
    });
    c.on("data", (msg) => {
      if (msg?.error && !hosting) return status(msg.error);
      if (!hosting || id) receive(id, msg);
    });
    c.on("close", () => {
      if (hosting) {
        if (links.delete(id)) leave(id);
      } else status("Hostiteľ ukončil spojenie.");
    });
    c.on("error", () => {
      if (!hosting) status("Spojenie zlyhalo. Skús inú sieť.");
    });
  }
  function connect(code, hosting, ready) {
    const name = "vigilia-v3-" + code;
    peer = hosting ? new Peer(name) : new Peer();
    peer.on("error", (e) => {
      if (hosting && peer.open && e.type === "webrtc") return;
      status("PeerJS · " + e.type + " — skontroluj kód a internet.");
    });
    peer.on("open", () => {
      if (hosting) return ready();
      const c = peer.connect(name, { reliable: true });
      attach(c, false);
      c.on("open", ready);
    });
    peer.on("connection", (c) => (hosting ? attach(c, true) : c.close()));
    setTimeout(() => {
      if (hosting ? !peer.open : !server?.open)
        status("Čas spojenia vypršal. Skontroluj sieť a kód.");
    }, 18000);
  }
  function send(msg, id) {
    const c = id ? links.get(id) : server;
    if (c?.open) c.send(msg);
  }
  function broadcast(msg) {
    for (const c of links.values())
      if (c.open && (!msg.world || c.dataChannel.bufferedAmount < 64000))
        c.send(msg);
  }
  return { connect, send, broadcast };
}

// Explicit same-origin test mode. No signalling server or Internet needed.
function tabs(receive, leave, status) {
  let bus,
    host,
    ready,
    joined = false,
    seq = 0;
  const token = crypto.getRandomValues(new Uint32Array(4)).join("-"),
    ids = new Map();
  function connect(code, hosting, callback) {
    host = hosting;
    ready = callback;
    bus = new BroadcastChannel("vigilia-test3-" + code);
    bus.onmessage = ({ data: d }) => {
      if (host) {
        if (!d.from) return;
        if (d.hello) {
          if (ids.size >= 4) return bus.postMessage({ to: d.from, full: true });
          ids.set(d.from, ++seq);
          bus.postMessage({ to: d.from, ok: true });
        } else if (ids.has(d.from)) {
          const id = ids.get(d.from);
          if (d.bye) {
            ids.delete(d.from);
            leave(id);
          } else receive(id, d.msg);
        }
      } else if (!d.from && (!d.to || d.to === token)) {
        if (d.bye || d.full || d.msg?.error)
          return status(
            d.msg?.error ||
              (d.full ? "Miestnosť je plná." : "Hostiteľ odišiel."),
          );
        if (d.ok) {
          joined = true;
          ready();
        } else if (joined) receive(0, d.msg);
      }
    };
    if (host) ready();
    else {
      bus.postMessage({ from: token, hello: true });
      setTimeout(() => {
        if (!joined) status("Skontroluj kód a režim kariet.");
      }, 4000);
    }
    addEventListener(
      "pagehide",
      () => {
        bus.postMessage(host ? { bye: true } : { from: token, bye: true });
        bus.close();
      },
      { once: true },
    );
  }
  function send(msg, id) {
    if (!host) bus.postMessage({ from: token, msg });
    else for (const [to, n] of ids) if (n === id) bus.postMessage({ to, msg });
  }
  return { connect, send, broadcast: (msg) => bus?.postMessage({ msg }) };
}
