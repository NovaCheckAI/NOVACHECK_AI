// Real Chromium smoke test. Temporary synthetic inputs/downloads stay in /tmp.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import WebSocket from "ws";
import sharp from "sharp";

const directory = await mkdtemp(join(tmpdir(), "novacheck-evidence-"));
const origin = process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : "http://127.0.0.1:5000";
const browser = spawn("chromium", ["--headless", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=0", `--user-data-dir=${join(directory, "browser")}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
let socket;
try {
  const endpoint = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Chromium did not start")), 15000);
    browser.on("error", reject);
    browser.stderr.on("data", data => {
      const match = data.toString().match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
  let id = 0;
  const pending = new Map();
  const errors = [];
  socket.on("message", raw => {
    const message = JSON.parse(raw.toString());
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
    const promise = pending.get(message.id);
    if (promise) {
      pending.delete(message.id);
      message.error ? promise.reject(new Error(JSON.stringify(message.error))) : promise.resolve(message.result);
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const next = ++id; pending.set(next, { resolve, reject });
    socket.send(JSON.stringify({ id: next, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  const evaluate = async expression => {
    const result = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const wait = async expression => {
    for (let i = 0; i < 150; i++) {
      if (await evaluate(expression)) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error(`UI condition timed out: ${expression}`);
  };
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: directory });
  await call("Page.navigate", { url: `${origin}/` });
  await wait("Boolean(document.querySelector('button'))");
  assert.equal(await evaluate("Boolean(document.querySelector('a[href=\"/development/line-evidence\"]'))"), false, "Technical workbench must not be promoted in routine welcome navigation");
  await call("Page.navigate", { url: `${origin}/development/line-evidence` });
  await wait("Boolean(document.querySelector('.ev-image-stage img')?.complete)");
  assert.ok(await evaluate("document.querySelector('.ev-shell').getBoundingClientRect().width > 900"), "Direct workbench navigation must use desktop layout");
  const run = async () => {
    await evaluate("document.querySelector('.ev-run').click()");
    await wait("Boolean(document.querySelector('.ev-status'))");
    return evaluate("document.querySelector('.ev-status').textContent");
  };
  assert.equal(await run(), "stable signal");
  assert.equal(await evaluate("document.querySelectorAll('.ev-table tbody tr').length"), 9);
  await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Download JSON')).click()");
  let reportFile;
  for (let i = 0; i < 50; i++) {
    reportFile = (await readdir(directory)).find(name => name.endsWith(".json"));
    if (reportFile) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(reportFile, "Report download exists");
  const report = JSON.parse(await readFile(join(directory, reportFile), "utf8"));
  assert.equal(report.status, "stable-signal");
  assert.ok(!("image" in report));
  await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Blank window').click()");
  assert.equal(await evaluate("Boolean(document.querySelector('.ev-status'))"), false, "Changed input clears old report");
  assert.equal(await run(), "no localised signal");
  await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Isolated spot').click()");
  assert.notEqual(await run(), "stable signal");
  const pixels = Buffer.alloc(320 * 240 * 3, 232);
  for (let y = 114; y <= 126; y++) for (let x = 0; x < 320; x++) {
    const at = (y * 320 + x) * 3;
    pixels[at] = 217; pixels[at + 1] = 205; pixels[at + 2] = 215;
  }
  const filename = join(directory, "synthetic-upload.png");
  await sharp(pixels, { raw: { width: 320, height: 240, channels: 3 } }).png().toFile(filename);
  const { root } = await call("DOM.getDocument");
  const { nodeId } = await call("DOM.querySelector", { nodeId: root.nodeId, selector: 'input[type="file"]' });
  await call("DOM.setFileInputFiles", { nodeId, files: [filename] });
  await wait("document.querySelector('.ev-image-stage img')?.alt.startsWith('User upload')");
  assert.equal(await run(), "stable signal");
  await call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  assert.ok(await evaluate("document.documentElement.scrollWidth <= 390"), "Mobile page must not overflow horizontally");
  const invalidFile = join(directory, "not-an-image.txt");
  await writeFile(invalidFile, "synthetic invalid input");
  await call("DOM.setFileInputFiles", { nodeId, files: [invalidFile] });
  await wait("Boolean(document.querySelector('[role=\"alert\"]'))");
  assert.ok(await evaluate("document.querySelector('.ev-run').disabled"), "Invalid upload cannot be submitted");
  assert.deepEqual(errors, []);
  console.log("PASS: workbench absent from welcome, direct desktop access, three real synthetic measurements, nine variants, JSON download, report invalidation, image upload, mobile overflow and invalid-file handling.");
} finally {
  socket?.close();
  browser.kill("SIGTERM");
  await new Promise(resolve => browser.once("close", resolve));
  await rm(directory, { recursive: true, force: true });
}
