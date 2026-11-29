/**
 * End-to-end WebLLM check (slow, opt-in).
 *
 *   node tools/e2e-model.mjs http://127.0.0.1:4173/ [modelId]
 *
 * Downloads the smallest model, waits for the engine to become ready, asks one
 * question and reads back the streamed answer. This proves the worker protocol,
 * the progress UI, streaming and citation parsing — not just the layout.
 * Uses a throwaway Chrome profile, so cached weights are deleted afterwards.
 */

import { spawn } from "node:child_process";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const CHROME_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

const target = process.argv[2] || "http://127.0.0.1:4173/";
const modelId = process.argv[3] || "Qwen2.5-0.5B-Instruct-q4f16_1-MLC";
const question = process.argv[4] || "What does Shengjie actually own at Dailymotion?";
const chromePath = process.env.CHROME || CHROME_CANDIDATES.find((p) => existsSync(p));
const port = 9334;
const outDir = ".preview";

if (!chromePath) {
  console.error("No Chrome or Edge found.");
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profileDir = path.join(os.tmpdir(), `dossier-e2e-${Date.now()}`);

const browser = spawn(
  chromePath,
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--hide-scrollbars",
    "--enable-unsafe-webgpu",
    "--window-size=1440,1000",
    "about:blank",
  ],
  { stdio: "ignore" },
);

let socket;
let nextId = 0;
const pending = new Map();
const errors = [];

function send(method, params = {}) {
  const id = ++nextId;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }
    }, 30000);
  });
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || "evaluate failed");
  }
  return result.result.value;
}

async function findPageTarget() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = targets.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) return page;
    } catch {
      /* starting */
    }
    await sleep(250);
  }
  throw new Error("Chrome never exposed a page target");
}

async function screenshot(name, width, height) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await writeFile(path.join(outDir, name), Buffer.from(shot.data, "base64"));
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const page = await findPageTarget();
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
      return;
    }
    if (message.method === "Runtime.exceptionThrown") {
      errors.push(message.params.exceptionDetails.exception?.description || "exception");
    }
    if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
      errors.push(`${message.params.entry.text} ${message.params.entry.url || ""}`.trim());
    }
  });

  await send("Runtime.enable");
  await send("Log.enable");
  await send("Page.enable");
  await send("Page.navigate", { url: target });
  await sleep(2000);

  console.log(`model: ${modelId}`);
  await evaluate(`document.getElementById('model-open').click(); true`);
  await sleep(600);
  await evaluate(`(() => {
    const button = document.querySelector('[data-model="${modelId}"]');
    if (!button) throw new Error('model option not found');
    button.click();
    return true;
  })()`);

  const started = Date.now();
  let ready = false;
  let lastText = "";
  for (let i = 0; i < 300; i += 1) {
    await sleep(2500);
    const probe = await evaluate(`(() => ({
      status: document.getElementById('engine-status').textContent,
      tone: document.getElementById('engine-status').dataset.tone,
      progress: document.getElementById('progress-text').textContent,
      pct: document.getElementById('progress-pct').textContent,
      log: document.getElementById('log').innerText.slice(-500)
    }))()`);
    const elapsed = ((Date.now() - started) / 1000).toFixed(0);
    if (probe.status !== lastText) {
      console.log(`  [${elapsed}s] ${probe.status} — ${probe.progress} ${probe.pct}`);
      lastText = probe.status;
    }
    if (probe.tone === "ready") {
      ready = true;
      console.log(`\n  engine ready after ${elapsed}s`);
      break;
    }
    if (probe.tone === "error") {
      console.log(`\n  engine FAILED:\n${probe.log}`);
      break;
    }
  }

  if (!ready) {
    await screenshot("e2e-failure.png", 1440, 1000);
    await cleanup();
    process.exit(2);
  }

  await evaluate(`document.getElementById('model-dialog').close(); true`);
  await sleep(300);
  await evaluate(`(() => {
    const input = document.getElementById('chat-input');
    input.value = ${JSON.stringify(question)};
    document.getElementById('chat-form').requestSubmit();
    return true;
  })()`);

  let answer = "";
  const answerStarted = Date.now();
  for (let i = 0; i < 120; i += 1) {
    await sleep(1000);
    const probe = await evaluate(`(() => {
      const bodies = [...document.querySelectorAll('.msg--bot .msg__body')];
      const last = bodies[bodies.length - 1];
      return {
        streaming: !!document.querySelector('.msg__body.is-streaming'),
        text: last ? last.innerText : '',
        cited: document.querySelectorAll('.chip--src.is-cited').length,
        chips: document.querySelectorAll('.chip--src').length
      };
    })()`);
    answer = probe.text;
    if (i % 5 === 0) console.log(`  streaming ${((Date.now() - answerStarted) / 1000).toFixed(0)}s · ${answer.length} chars`);
    if (!probe.streaming && answer.length > 0) {
      console.log(`\n  answer after ${((Date.now() - answerStarted) / 1000).toFixed(0)}s`);
      console.log(`  cited ${probe.cited}/${probe.chips} evidence chips`);
      break;
    }
  }

  console.log(`\n--- answer ---\n${answer}\n--------------`);

  await evaluate(`document.getElementById('console').scrollIntoView({ block: 'start' }); true`);
  await sleep(500);
  await screenshot("e2e-answer.png", 1440, 1000);

  await cleanup();
  if (errors.length) {
    console.log(`\nconsole errors (${errors.length}):`);
    for (const error of errors) console.log(` - ${error}`);
    process.exitCode = 1;
  } else {
    console.log("\nno console errors");
  }
}

async function cleanup() {
  try {
    socket?.close();
  } catch {
    /* ignore */
  }
  try {
    browser.kill();
  } catch {
    /* ignore */
  }
  await sleep(300);
  await rm(profileDir, { recursive: true, force: true }).catch(() => {});
}

main().catch(async (error) => {
  console.error(`\ne2e failed: ${error.message}`);
  await cleanup();
  process.exit(1);
});
