// Opens the downloaded video in headless Chrome, seeks to each time given and saves a screenshot.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const [dir, profile, ...times] = process.argv.slice(2);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", "--window-size=1920,1080", "--remote-debugging-port=9334", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  let tab;
  for (let i = 0; i < 40 && !tab; i++) { await sleep(250); try { tab = (await (await fetch("http://127.0.0.1:9334/json")).json()).find((t) => t.type === "page"); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d.result); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
  await send("Page.enable");
  await send("Page.navigate", { url: `file://${dir}/player.html` });
  await sleep(2000);
  console.log("video:", await js(`(() => { const v = document.getElementById('v'); return v.videoWidth + 'x' + v.videoHeight + ' ' + v.duration + ' err ' + (v.error && v.error.message); })()`));
  for (const t of times) {
    const ok = await js(`new Promise((r) => { const v = document.getElementById('v'); const done = () => requestAnimationFrame(() => requestAnimationFrame(() => r(v.currentTime))); v.addEventListener('seeked', done, { once: true }); setTimeout(() => r('timeout'), 15000); v.currentTime = ${t}; })`);
    await sleep(300);
    const p = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(`${dir}/fr/f${t}.png`, Buffer.from(p.data, "base64"));
    console.log(t, ok);
  }
} finally { chrome.kill(); }
