// Opens a test browser, for a site on this machine or a website on the agent's list. On GitHub an agent's only way out is a proxy, which browsers do not use by themselves.
// import { launch } from "<project>/.agentic/scripts/browser.mjs"; const browser = await launch("webkit");    chromium, firefox or webkit
import { loadPlaywright, readConfig } from "./lib.mjs";
export function proxyFor(env) {
  const way = env.HTTPS_PROXY || env.https_proxy; if (!way) return {};
  const u = new URL(way), login = u.username ? { username: decodeURIComponent(u.username), password: decodeURIComponent(u.password) } : {};
  return { proxy: { server: `${u.protocol}//${u.host}`, bypass: "localhost,127.0.0.1", ...login } };
}
export async function launch(engine = "chromium", options = {}) {
  if (!["chromium", "firefox", "webkit"].includes(engine)) throw new Error("Choose chromium, firefox or webkit");
  return loadPlaywright(readConfig())[engine].launch({ ...proxyFor(process.env), ...options });
}
