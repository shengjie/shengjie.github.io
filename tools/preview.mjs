/**
 * Headless preview + smoke test over the Chrome DevTools Protocol.
 *
 *   node tools/preview.mjs http://127.0.0.1:4173/ .preview
 *
 * Loads the page, fails loudly on console errors or uncaught exceptions,
 * exercises the retrieval-only chat path, and writes full-page screenshots.
 * This needs a local Chrome; it is a development tool, not part of the site.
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
const outDir = process.argv[3] || ".preview";
const chromePath = process.env.CHROME || CHROME_CANDIDATES.find((p) => existsSync(p));
const port = 9333;

if (!chromePath) {
  console.error("No Chrome or Edge found. Set CHROME=/path/to/chrome");
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profileDir = path.join(os.tmpdir(), `dossier-preview-${Date.now()}`);

const browser = spawn(
  chromePath,
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--disable-extensions",
    "--hide-scrollbars",
    "--window-size=1440,1000",
    "about:blank",
  ],
  { stdio: "ignore" },
);

let socket;
let nextId = 0;
const pending = new Map();
const consoleErrors = [];
const pageErrors = [];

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
    }, 20000);
  });
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || "evaluate failed");
  }
  return result.result.value;
}

async function findPageTarget() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await response.json();
      const page = targets.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) return page;
    } catch {
      /* browser still starting */
    }
    await sleep(250);
  }
  throw new Error("Chrome did not expose a page target");
}

async function fullScreenshot(name) {
  const metrics = await send("Page.getLayoutMetrics");
  const size = metrics.cssContentSize;
  const width = Math.min(Math.ceil(size.width), 1600);
  const height = Math.min(Math.ceil(size.height), 9000);
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(250);
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  const file = path.join(outDir, name);
  await writeFile(file, Buffer.from(shot.data, "base64"));
  console.log(`  screenshot ${file} (${width}x${height})`);
}

async function viewportScreenshot(name, width, height, mobile = true) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  await sleep(300);
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await writeFile(path.join(outDir, name), Buffer.from(shot.data, "base64"));
  console.log(`  screenshot ${path.join(outDir, name)} (${width}x${height})`);
}

async function elementShot(selector, name, pad = 8) {
  const box = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x + window.scrollX, y: r.y + window.scrollY, w: r.width, h: r.height };
  })()`);
  if (!box || !box.w) {
    console.log(`  (element not found: ${selector})`);
    return;
  }
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: {
      x: Math.max(0, box.x - pad),
      y: Math.max(0, box.y - pad),
      width: box.w + pad * 2,
      height: box.h + pad * 2,
      scale: 1,
    },
  });
  await writeFile(path.join(outDir, name), Buffer.from(shot.data, "base64"));
  console.log(`  screenshot ${path.join(outDir, name)} (${Math.round(box.w)}x${Math.round(box.h)})`);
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
      pageErrors.push(message.params.exceptionDetails.exception?.description || "exception");
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(" "));
    }
    if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
      consoleErrors.push(`${message.params.entry.text} ${message.params.entry.url || ""}`.trim());
    }
  });

  await send("Runtime.enable");
  await send("Log.enable");
  await send("Page.enable");
  await send("Page.navigate", { url: target });
  await sleep(2200);

  const probe = await evaluate(`(() => ({
    title: document.title,
    kb: !!window.KB,
    chunks: window.KB ? window.KB.stats.chunks : 0,
    chips: document.querySelectorAll('.chip--ask').length,
    sections: document.querySelectorAll('.dsection').length,
    roles: document.querySelectorAll('.role').length,
    projects: document.querySelectorAll('.project').length,
    skills: document.querySelectorAll('.skill').length,
    hidden: [...document.querySelectorAll('.reveal')].filter(el => getComputedStyle(el).opacity === '0').length,
    gpu: 'gpu' in navigator,
    dialog: !!document.getElementById('model-dialog'),
    contactImgs: document.querySelectorAll('[data-contact] img').length,
    contactLeak: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}/.test(document.documentElement.innerHTML),
    location: (document.querySelector('.hero__role') || {}).textContent || '',
    prompts: [...document.querySelectorAll('.chip--ask')].map((b) => b.textContent),
    skillGroups: [...document.querySelectorAll('.skillgroup__title')].map((h) => h.textContent),
    composer: (() => {
      const el = document.getElementById('chat-input');
      return {
        overflowY: getComputedStyle(el).overflowY,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        scrollbar: el.scrollHeight > el.clientHeight
      };
    })(),
    photo: (() => { const img = document.querySelector('.hero__photo'); return img ? img.complete && img.naturalWidth > 0 : false; })()
  }))()`);
  console.log("\n  page probe:", JSON.stringify(probe, null, 2));

  await fullScreenshot("desktop.png");

  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(250);
  await elementShot(".hero", "hero.png");
  await elementShot("#console-app", "console.png", 12);
  await elementShot(".dsection#experience .role:first-child", "role.png");
  await elementShot("#skills", "skills.png");
  await elementShot(".audit", "audit.png");

  // Exercise the no-model path end to end.
  await evaluate(`(() => {
    const input = document.getElementById('chat-input');
    input.value = 'Does he know Kubernetes, and where does he use it?';
    document.getElementById('chat-form').requestSubmit();
    return true;
  })()`);
  await sleep(250);
  const earlyChars = await evaluate(`(() => {
    const bodies = [...document.querySelectorAll('.msg--bot .msg__body')];
    return bodies.length ? bodies[bodies.length - 1].innerText.length : 0;
  })()`);
  await sleep(1100);

  const askResult = await evaluate(`(() => {
    const msgs = [...document.querySelectorAll('.msg')];
    const last = msgs[msgs.length - 1];
    const chip = document.querySelector('.chip--src');
    return {
      messages: msgs.length,
      chips: document.querySelectorAll('.chip--src').length,
      trace: !!document.querySelector('.trace pre'),
      streamedChars: (() => {
        const bodies = [...document.querySelectorAll('.msg--bot .msg__body')];
        return bodies.length ? bodies[bodies.length - 1].innerText.length : 0;
      })(),
      lastText: last ? last.innerText.slice(0, 220) : '',
      chipAnchor: chip ? chip.dataset.anchor : null,
      status: document.getElementById('engine-status').textContent,
      meta: (document.querySelector('.evidence__meta') || {}).textContent || ''
    };
  })()`);
  console.log("\n  retrieval path:", JSON.stringify({ earlyChars, ...askResult }, null, 2));

  await evaluate(`(() => {
    const input = document.getElementById('chat-input');
    input.value = 'What is his salary expectation?';
    document.getElementById('chat-form').requestSubmit();
    return true;
  })()`);
  await sleep(700);

  const weakResult = await evaluate(`(() => {
    const msgs = [...document.querySelectorAll('.msg')];
    const last = msgs[msgs.length - 1];
    return { messages: msgs.length, lastText: last ? last.innerText.slice(0, 220) : '' };
  })()`);
  console.log("\n  refusal path:", JSON.stringify(weakResult, null, 2));

  await evaluate(`(() => {
    const input = document.getElementById('chat-input');
    input.value = 'Why should we hire him?';
    document.getElementById('chat-form').requestSubmit();
    return true;
  })()`);
  await sleep(700);

  const hireResult = await evaluate(`(() => {
    const msgs = [...document.querySelectorAll('.msg')];
    const last = msgs[msgs.length - 1];
    return { messages: msgs.length, lastText: last ? last.innerText.slice(0, 260) : '' };
  })()`);
  console.log("\n  hire path:", JSON.stringify(hireResult, null, 2));

  await evaluate(`(() => {
    const input = document.getElementById('chat-input');
    input.value = 'hi there';
    document.getElementById('chat-form').requestSubmit();
    return true;
  })()`);
  await sleep(500);

  const greetingResult = await evaluate(`(() => {
    const msgs = [...document.querySelectorAll('.msg')];
    const last = msgs[msgs.length - 1];
    return { lastText: last ? last.innerText.slice(0, 200) : '' };
  })()`);
  console.log("\n  greeting path:", JSON.stringify(greetingResult, null, 2));

  await elementShot("#contact", "contact.png");
  const contactResult = await evaluate(`(() => {
    const button = document.querySelector('button[data-contact="email"]');
    const images = document.querySelectorAll('[data-contact] img').length;
    if (button) button.click();
    const link = document.querySelector('.contact-revealed');
    return {
      images,
      href: link ? link.getAttribute('href') : null,
      revealedTextPresent: !!link
    };
  })()`);
  console.log(
    "\n  contact reveal:",
    JSON.stringify(
      { ...contactResult, href: contactResult.href ? contactResult.href.replace(/[^:]+:/, "scheme:") : null },
      null,
      2,
    ),
  );

  await elementShot("#console-app", "console-active.png", 12);

  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await sleep(300);
  await evaluate(`document.getElementById('console').scrollIntoView({ block: 'start' }); true`);
  await sleep(450);
  await viewportScreenshot("mobile-console.png", 390, 844);
  await evaluate(`window.scrollTo(0, 0); true`);
  await sleep(300);
  await viewportScreenshot("mobile.png", 390, 844);
  await elementShot(".hero__card", "mobile-card.png");
  await elementShot("#skills", "mobile-skills.png");
  await elementShot("#contact", "mobile-contact.png");

  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(250);
  await evaluate(`document.getElementById('model-open').click(); true`);
  await sleep(800);
  await viewportScreenshot("dialog.png", 1280, 900, false);

  await evaluate(`document.getElementById('model-dialog').close(); true`);
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.navigate", { url: new URL("cv.html", target).href });
  await sleep(1400);
  const cvProbe = await evaluate(`(() => ({
    contactImgs: document.querySelectorAll('[data-contact] img').length,
    contactLeak: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}/.test(document.documentElement.innerHTML)
  }))()`);
  console.log("\n  cv contact:", JSON.stringify(cvProbe));
  await fullScreenshot("cv.png");
  await send("Emulation.setEmulatedMedia", { media: "print" });
  await sleep(400);
  await fullScreenshot("cv-print.png");

  const pdf = await send("Page.printToPDF", {
    printBackground: true,
    preferCSSPageSize: true,
    paperWidth: 8.27,
    paperHeight: 11.69,
  });
  const pdfBuffer = Buffer.from(pdf.data, "base64");
  await writeFile(path.join(outDir, "cv.pdf"), pdfBuffer);
  const pdfText = pdfBuffer.toString("latin1");
  const counts = [...pdfText.matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
  console.log(`  cv.pdf ${(pdfBuffer.length / 1024).toFixed(0)} kB · pages: ${Math.max(0, ...counts)}`);
  await send("Emulation.setEmulatedMedia", { media: "" });

  /* ------------------------------------------------------------ French */
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.navigate", { url: new URL("fr/", target).href });
  await sleep(1800);
  const frProbe = await evaluate(`(() => ({
    lang: document.documentElement.lang,
    title: document.title,
    kbLang: window.KB && window.KB.lang,
    chips: document.querySelectorAll('.chip--ask').length,
    contactImgs: document.querySelectorAll('[data-contact] img').length,
    contactLeak: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}/.test(document.documentElement.innerHTML),
    langSwitch: (document.querySelector('.top__lang') || {}).textContent || '',
    hreflangFr: (document.querySelector('link[hreflang="fr"]') || {}).href || '',
    location: (document.querySelector('.hero__role') || {}).textContent.replace(/\\s+/g, ' ').trim(),
    status: document.getElementById('engine-status').textContent
  }))()`);
  console.log("\n  fr probe:", JSON.stringify(frProbe, null, 2));

  await evaluate(`(() => {
    const input = document.getElementById('chat-input');
    input.value = 'Que possède Shengjie chez Dailymotion ?';
    document.getElementById('chat-form').requestSubmit();
    return true;
  })()`);
  await sleep(900);
  const frAnswer = await evaluate(`(() => {
    const msgs = [...document.querySelectorAll('.msg')];
    const last = msgs[msgs.length - 1];
    return {
      messages: msgs.length,
      lastText: last ? last.innerText.slice(0, 220) : '',
      role: (document.querySelector('.msg--bot .msg__role') || {}).textContent || ''
    };
  })()`);
  console.log("\n  fr answer:", JSON.stringify(frAnswer, null, 2));

  await evaluate(`document.getElementById('console').scrollIntoView({ block: 'start' }); true`);
  await sleep(400);
  await elementShot("#console-app", "fr-console.png", 12);
  await evaluate(`window.scrollTo(0, 0); true`);
  await sleep(300);
  await fullScreenshot("fr-desktop.png");

  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await sleep(300);
  await evaluate(`document.getElementById('console').scrollIntoView({ block: 'start' }); true`);
  await sleep(450);
  await viewportScreenshot("fr-mobile-console.png", 390, 844);
  await evaluate(`window.scrollTo(0, 0); true`);
  await sleep(300);
  await viewportScreenshot("fr-mobile.png", 390, 844);

  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.navigate", { url: new URL("fr/cv.html", target).href });
  await sleep(1400);
  const frCvProbe = await evaluate(`(() => ({
    lang: document.documentElement.lang,
    contactImgs: document.querySelectorAll('[data-contact] img').length,
    contactLeak: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}/.test(document.documentElement.innerHTML),
    sections: [...document.querySelectorAll('.cv-section h2')].map(h => h.textContent).join(' / ')
  }))()`);
  console.log("\n  fr cv:", JSON.stringify(frCvProbe, null, 2));
  await fullScreenshot("fr-cv.png");

  const frPdf = await send("Page.printToPDF", {
    printBackground: true,
    preferCSSPageSize: true,
    paperWidth: 8.27,
    paperHeight: 11.69,
  });
  const frPdfBuffer = Buffer.from(frPdf.data, "base64");
  await writeFile(path.join(outDir, "cv-fr.pdf"), frPdfBuffer);
  const frCounts = [...frPdfBuffer.toString("latin1").matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
  console.log(`  cv-fr.pdf ${(frPdfBuffer.length / 1024).toFixed(0)} kB · pages: ${Math.max(0, ...frCounts)}`);

  console.log(`\n  console errors: ${consoleErrors.length}`);
  for (const error of consoleErrors) console.log(`   - ${error}`);
  console.log(`  page exceptions: ${pageErrors.length}`);
  for (const error of pageErrors) console.log(`   - ${error}`);

  socket.close();
  browser.kill();
  await sleep(200);
  await rm(profileDir, { recursive: true, force: true }).catch(() => {});

  if (consoleErrors.length || pageErrors.length) process.exitCode = 1;
}

main().catch(async (error) => {
  console.error(`\npreview failed: ${error.message}`);
  try {
    browser.kill();
  } catch {
    /* ignore */
  }
  await rm(profileDir, { recursive: true, force: true }).catch(() => {});
  process.exit(1);
});
