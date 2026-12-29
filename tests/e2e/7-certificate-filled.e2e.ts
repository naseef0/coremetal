import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";

// The certificate has no expiry date or PDF yet, so this test starts a second copy of the site with made-up ones.
type Doc = { _id: string; _type?: string; expiryDate?: string; pdf?: object; url?: string };
const PDF = "https://cdn.sanity.io/files/test/test/certificate.pdf";
let site = "", server: ChildProcess | undefined, folder = "", log = "";

test.beforeAll(async () => {
  test.setTimeout(90_000);
  const docs = new Map(["1", "3"].flatMap((ticket) => fs.readFileSync(`studio/import/${ticket}.ndjson`, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Doc)).map((d) => [d._id, d]));
  const certificate = docs.get("certificate-iso-9001");
  if (!certificate) throw new Error("The import files have no certificate");
  certificate.expiryDate = "2028-01-31";
  certificate.pdf = { _type: "file", asset: { _type: "reference", _ref: "file-certificate-pdf" } };
  docs.set("file-certificate-pdf", { _id: "file-certificate-pdf", _type: "sanity.fileAsset", url: PDF });
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "certificate-"));
  const file = path.join(folder, "content.ndjson");
  fs.writeFileSync(file, [...docs.values()].map((d) => JSON.stringify(d)).join("\n"));
  const port = await new Promise<number>((ok) => { const s = net.createServer().listen(0, () => { const { port } = s.address() as net.AddressInfo; s.close(() => ok(port)); }); });
  site = `http://localhost:${port}/`;
  server = spawn("bunx", ["--no-install", "streak-forge", "dev"], { env: { ...process.env, PORT: String(port), SANITY_CONTENT_FILE: file }, detached: true, stdio: ["pipe", "pipe", "pipe"] });
  for (const s of [server.stdout, server.stderr]) s?.on("data", (d) => (log += d));
  await expect.poll(() => fetch(site).then((r) => r.status, () => 0), { timeout: 60_000, message: `The copy did not start: ${log.slice(-500)}` }).toBe(200);
});
test.afterAll(() => {
  try { if (server?.pid) process.kill(-server.pid, "SIGTERM"); } catch { /* already stopped */ }
  if (folder) fs.rmSync(folder, { recursive: true, force: true });
});

test("AC-2: an expiry date and a PDF link are also white on the blue", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("site-consent", "declined"));
  await page.goto(site);
  const band = page.locator("main section").filter({ has: page.getByRole("heading", { name: "Certified Quality", exact: true }) });
  await expect(band).toHaveCSS("background-color", "rgb(3, 78, 161)");
  const date = band.getByText("Valid until 31 January 2028", { exact: true }), link = band.getByRole("link", { name: "View certificate (PDF): ISO 9001:2015", exact: true });
  await expect(date).toBeVisible();
  await expect(date).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(link).toHaveAttribute("href", PDF);
  await expect(link).toHaveCSS("color", "rgb(255, 255, 255)");});
