// A local proxy that connects only to public addresses. It checks every connection, so redirects, frames and changed DNS answers cannot get around it.
import dns from "node:dns/promises";
import http from "node:http";
import net from "node:net";
import { privateAddress } from "./lib.mjs";

/** The checked address to connect to, or an error. */
export async function publicAddress(host) {
  const all = await dns.lookup(host.replace(/^\[|\]$/g, ""), { all: true });
  if (!all.length || all.some((a) => privateAddress(a.address))) throw new Error(`${host} is not on the public internet`);
  return all[0].address;
}
/** only: the websites it connects to, on port 443. Without it, every public address. */
export async function startProxy({ only } = {}) {
  const listed = (host, port) => { if (only && !(only.includes(host.toLowerCase()) && port === 443)) throw new Error("not on the list"); };
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url);
      if (u.protocol !== "http:" || !["GET", "HEAD"].includes(req.method)) throw new Error("not allowed");
      listed(u.hostname, 80);
      const up = http.request({ host: await publicAddress(u.hostname), port: u.port || 80, method: req.method, path: u.pathname + u.search, headers: { ...req.headers, host: u.host } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
      up.on("error", () => res.destroy()); req.pipe(up);
    } catch { res.writeHead(403); res.end(); }
  });
  // closeAllConnections() leaves these open, and one that never ends would keep the finished run waiting.
  const tunnels = new Set();
  server.on("connect", async (req, client, head) => {
    client.on("error", () => {}); tunnels.add(client); client.on("close", () => tunnels.delete(client));
    try {
      const u = new URL(`http://${req.url}`); listed(u.hostname, Number(u.port || 80)); const up = net.connect(Number(u.port || 80), await publicAddress(u.hostname));
      up.on("error", () => client.destroy()); client.on("close", () => up.destroy()); if (client.destroyed) up.destroy();
      up.on("connect", () => { client.write("HTTP/1.1 200 Connection Established\r\n\r\n"); up.write(head); up.pipe(client); client.pipe(up); });
    } catch { client.end("HTTP/1.1 403 Forbidden\r\n\r\n"); }
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => { server.close(); server.closeAllConnections(); for (const t of tunnels) t.destroy(); } };
}

/** One GET, with no redirects followed. It connects to the address that was checked. */
export async function getPublic(address) {
  const u = new URL(address), ip = await publicAddress(u.hostname);
  const { request } = u.protocol === "https:" ? await import("node:https") : http;
  const lookup = (_host, o, done) => { const family = net.isIP(ip); o.all ? done(null, [{ address: ip, family }]) : done(null, ip, family); };
  return new Promise((ok, fail) => {
    const req = request(u, { lookup, agent: false, signal: AbortSignal.timeout(15000), headers: { "user-agent": "Mozilla/5.0", "accept-encoding": "identity" } }, (r) => {
      const parts = []; let size = 0;
      r.on("data", (d) => { size += d.length; size > 20e6 ? req.destroy(new Error("The file is too large")) : parts.push(d); });
      r.on("error", fail); r.on("end", () => ok({ status: r.statusCode, location: r.headers.location, robots: r.headers["x-robots-tag"], text: Buffer.concat(parts).toString("utf8") }));
    });
    req.on("error", fail); req.end();
  });
}
