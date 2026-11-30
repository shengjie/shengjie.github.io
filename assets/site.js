/**
 * Dossier UI: retrieval, evidence, and the WebLLM chat.
 *
 * Flow per question:
 *   1. BM25 retrieval runs synchronously (about a millisecond).
 *   2. No match → say so, offer prompts. No model call, no hallucination.
 *   3. Match but no model → answer with the exact passage (retrieval-only).
 *   4. Match and model → six passages go into the prompt, answer streams in,
 *      citation chips light up, and the whole context is inspectable.
 */

import { createRetriever } from "./retriever.js";
import { MODELS, findModel } from "./models.js";

const CDN = "https://esm.run/@mlc-ai/web-llm@0.2.89";
const MODEL_KEY = "dossier:model:v1";
const MAX_TRANSCRIPT = 30;

const KB = window.KB;

/** UI strings for this page, generated per language into window.KB.ui. */
const UI = (KB && KB.ui) || {};
const t = (key, fallback = "") => UI[key] || fallback;
const fmt = (template, vars = {}) =>
  String(template || "").replace(/\{(\w+)\}/g, (match, key) => (key in vars ? vars[key] : match));
const lang = (KB && KB.lang) || document.documentElement.lang || "en";
/** Transcripts are per language: switching to /fr/ must not replay the English one. */
const CHAT_KEY = `dossier:chat:v1:${lang}`;

const $ = (id) => document.getElementById(id);
const log = $("log");
const starter = $("starter");
const chipsHost = $("chips");
const form = $("chat-form");
const input = $("chat-input");
const sendBtn = $("btn-send");
const stopBtn = $("btn-stop");
const clearBtn = $("btn-clear");
const statusEl = $("engine-status");
const consoleApp = $("console-app");
const progressWrap = $("progress");
const progressFill = $("progress-fill");
const progressBar = $("progress-bar");
const progressText = $("progress-text");
const progressPct = $("progress-pct");
const envWarning = $("env-warning");
const modelDialog = $("model-dialog");
const modelList = $("model-list");
const modelHint = $("model-hint");
const modelForget = $("model-forget");
const gpuNote = $("gpu-note");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Reading pace for assistant text.
 *
 * The model can emit far faster than is comfortable to read, and retrieval
 * answers are instant — so both go through the same character queue. ~4
 * characters per token, 30 tok/s ≈ 120 characters/s. Lower it for a slower
 * typewriter, raise it (or set 0) to remove pacing. Reduced-motion users get
 * the text immediately.
 */
const STREAM_TOKENS_PER_SEC = 30;
const CHARS_PER_TOKEN = 4;
const STREAM_CHARS_PER_SEC = reduceMotion ? 0 : STREAM_TOKENS_PER_SEC * CHARS_PER_TOKEN;

const state = {
  phase: "idle", // idle | loading | ready | busy | error
  modelId: null,
  retriever: KB ? createRetriever(KB) : null,
  history: [],
  transcript: [],
  streaming: false,
};

/* ------------------------------------------------------------------ utils */

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);

function inline(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*(?!\s)([^*]+?)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
}

function renderRich(target, text) {
  const trimmed = String(text || "").trim();
  target.innerHTML = "";
  if (!trimmed) return;
  for (const block of escapeHtml(trimmed).split(/\n{2,}/)) {
    const lines = block.split("\n").filter((line) => line.trim().length);
    if (!lines.length) continue;
    if (lines.every((line) => /^\s*[-*•]\s+/.test(line))) {
      const ul = document.createElement("ul");
      for (const line of lines) {
        const li = document.createElement("li");
        li.innerHTML = inline(line.replace(/^\s*[-*•]\s+/, ""));
        ul.append(li);
      }
      target.append(ul);
    } else {
      const p = document.createElement("p");
      p.innerHTML = inline(lines.join("<br>"));
      target.append(p);
    }
  }
}

function splitSources(buffer) {
  const match = buffer.match(/\n\s*(?:sources?|citations?)\s*:\s*([^\n]*)/i);
  if (!match) return { body: buffer, ids: [] };
  const ids = [...match[1].matchAll(/(?:E\s*)?(\d+)/gi)].map((m) => `E${m[1]}`);
  return { body: buffer.slice(0, match.index), ids: [...new Set(ids)] };
}

/**
 * While streaming, `SOURCES:` arrives one character at a time; hide the partial
 * marker so the reader does not see "SOUR" flash before the line is stripped.
 */
function hidePartialSources(text) {
  const index = text.lastIndexOf("\n");
  if (index < 0) return text;
  const tail = text.slice(index + 1).trim();
  if (/^(s|so|sou|sour|sourc|sources?|c|ci|cit|cita|citat|citatio|citation|citations?)\s*:?\s*$/i.test(tail)) {
    return text.slice(0, index);
  }
  return text;
}

/**
 * Reveals text over time instead of dumping it in one frame.
 *
 * `render(body, visibleText)` paints the revealed prefix, `onPaint` keeps the
 * log scrolled. `finish()` resolves once everything is on screen; `stop()`
 * flushes the rest immediately (used by the Stop button).
 */
function createTextStream(body, render, onPaint) {
  let full = "";
  let shown = 0;
  let carry = 0;
  let last = 0;
  let frame = 0;
  let adding = false;
  let stopped = false;
  let resolveDone;
  const done = new Promise((resolve) => {
    resolveDone = resolve;
  });

  const paint = () => {
    render(body, full.slice(0, shown));
    if (onPaint) onPaint();
  };

  const tick = (now) => {
    frame = 0;
    if (stopped) return;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
    last = now;
    carry = Math.min(carry + dt * STREAM_CHARS_PER_SEC, STREAM_CHARS_PER_SEC * 0.25);
    if (carry >= 1) {
      const step = Math.floor(carry);
      carry -= step;
      shown = Math.min(full.length, shown + step);
      paint();
    }
    if (shown < full.length) frame = requestAnimationFrame(tick);
    else if (adding) resolveDone();
  };

  const start = () => {
    if (stopped) return;
    if (!STREAM_CHARS_PER_SEC) {
      shown = full.length;
      paint();
      if (adding) resolveDone();
      return;
    }
    if (!frame && shown < full.length) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  };

  return {
    push(text) {
      if (!text || stopped) return;
      full += text;
      start();
    },
    finish() {
      adding = true;
      if (!STREAM_CHARS_PER_SEC || shown >= full.length) {
        if (!STREAM_CHARS_PER_SEC) paint();
        resolveDone();
      } else {
        start();
      }
      return done;
    },
    stop() {
      if (stopped) return;
      stopped = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      shown = full.length;
      paint();
      resolveDone();
    },
    get raw() {
      return full;
    },
  };
}

function tidy(text) {
  return String(text || "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function scrollLog(force = false) {
  const distance = log.scrollHeight - log.scrollTop - log.clientHeight;
  if (force || distance < 140) log.scrollTop = log.scrollHeight;
}

/** Put the start of a freshly rendered message at the top of the log. */
function focusMessage(article) {
  if (!article) return;
  const offset =
    article.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop - 4;
  log.scrollTop = Math.max(0, offset);
}

function autosize() {
  input.style.height = "auto";
  // box-sizing is border-box: scrollHeight excludes the two 1px borders.
  const needed = input.scrollHeight + 2;
  input.style.height = `${Math.min(needed, 132)}px`;
  input.style.overflowY = needed > 132 ? "auto" : "hidden";
}

function setStatus(tone, text) {
  statusEl.dataset.tone = tone;
  statusEl.textContent = text;
  consoleApp.dataset.state = state.phase === "busy" ? "ready" : state.phase;
}

function setPhase(phase) {
  state.phase = phase;
  consoleApp.dataset.state = phase === "busy" ? "ready" : phase;
}

function showProgress(pct, text) {
  progressWrap.hidden = false;
  progressFill.style.width = `${Math.max(1, pct)}%`;
  progressBar.setAttribute("aria-valuenow", String(Math.round(pct)));
  progressText.textContent = text || "Loading…";
  progressPct.textContent = pct >= 1 ? `${Math.round(pct)}%` : "";
}

function hideProgress() {
  progressWrap.hidden = true;
  progressWrap.classList.remove("is-warmup");
  progressFill.style.width = "0%";
}

/* ---------------------------------------------------------------- messages */

function createMessage(kind, roleLabel) {
  const article = document.createElement("article");
  article.className = `msg msg--${kind}`;
  const role = document.createElement("p");
  role.className = "msg__role";
  role.textContent = roleLabel;
  const body = document.createElement("div");
  body.className = "msg__body";
  article.append(role, body);
  log.append(article);
  scrollLog(true);
  return { article, body };
}

function addUser(text) {
  const { body } = createMessage("user", t("ROLE_YOU", "you"));
  body.textContent = text;
}

function addNote(text, tone = "note") {
  const { body } = createMessage(
    tone === "error" ? "bot" : "note",
    tone === "error" ? t("ROLE_PROBLEM", "problem") : t("ROLE_NOTICE", "notice"),
  );
  if (tone === "error") {
    const p = document.createElement("p");
    p.className = "msg__error";
    p.textContent = text;
    body.append(p);
  } else {
    body.textContent = text;
  }
}

function addBot() {
  return createMessage("bot", t("ROLE_DOSSIER", "dossier"));
}

function appendChips(article, prompts) {
  if (!prompts || !prompts.length) return;
  const wrap = document.createElement("div");
  wrap.className = "chips";
  for (const prompt of prompts.slice(0, 3)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip chip--ask";
    button.dataset.prompt = prompt;
    button.textContent = prompt;
    wrap.append(button);
  }
  article.append(wrap);
}

function evidenceChip(hit) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip chip--src";
  button.dataset.anchor = hit.chunk.anchor;
  button.dataset.evidence = hit.evidenceId;
  button.title = `${hit.chunk.title} — ${t("EVIDENCE_HINT", "click to read it in the dossier")}`;
  button.textContent = `${hit.evidenceId} · ${hit.chunk.title}`;
  return button;
}

function passageLabel(count) {
  return count === 1 ? t("PASSAGE_ONE", "passage") : t("PASSAGE_MANY", "passages");
}

function traceText(hits, elapsedMs) {
  const count = `${hits.length} ${passageLabel(hits.length)}`;
  const header = `${fmt(t("TRACE_HEADER", "retrieval: {count} · {ms} ms · BM25F"), { count, ms: elapsedMs.toFixed(1) })}\n${t("TRACE_QUERY", "query terms:")} ${(state.lastTerms || []).join(", ") || "—"}\n`;
  const body = hits
    .map((hit) => `\n[${hit.evidenceId}] ${hit.chunk.title}  (score ${hit.score}, #${hit.rank})\n${hit.chunk.text}`)
    .join("\n");
  return header + body;
}

function renderEvidence(article, hits, elapsedMs) {
  if (!hits.length) return;
  const wrap = document.createElement("div");
  wrap.className = "evidence";
  for (const hit of hits) wrap.append(evidenceChip(hit));

  const meta = document.createElement("span");
  meta.className = "evidence__meta";
  meta.textContent = fmt(t(hits.length === 1 ? "EVIDENCE_META_ONE" : "EVIDENCE_META_MANY", "{count} passages · {ms} ms"), {
    count: hits.length,
    ms: elapsedMs.toFixed(1),
  });
  wrap.append(meta);
  article.append(wrap);

  const details = document.createElement("details");
  details.className = "trace";
  const summary = document.createElement("summary");
  summary.textContent = t("TRACE_SUMMARY", "what the model saw");
  const pre = document.createElement("pre");
  pre.textContent = traceText(hits, elapsedMs);
  details.append(summary, pre);
  article.append(details);
}

function markCited(article, ids) {
  if (!ids.length) return;
  for (const chip of article.querySelectorAll(".chip--src")) {
    if (ids.includes(chip.dataset.evidence)) chip.classList.add("is-cited");
  }
}

/* ------------------------------------------------------------- transcript */

function persist() {
  try {
    sessionStorage.setItem(
      CHAT_KEY,
      JSON.stringify({ modelId: state.modelId, messages: state.transcript.slice(-MAX_TRANSCRIPT) }),
    );
  } catch {
    /* private mode, quota — transcript just won't survive a refresh */
  }
}

function remember(message) {
  state.transcript.push(message);
  if (state.transcript.length > MAX_TRANSCRIPT) state.transcript.shift();
  persist();
}

function hideStarter() {
  if (starter && !starter.hidden) starter.hidden = true;
}

function restore() {
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(CHAT_KEY) || "null");
  } catch {
    saved = null;
  }
  if (!saved || !Array.isArray(saved.messages) || !saved.messages.length) return;

  for (const message of saved.messages) {
    if (message.role === "user") {
      addUser(message.text);
      state.history.push({ role: "user", content: message.text });
      continue;
    }
    if (message.kind === "note") {
      addNote(message.text);
      continue;
    }
    const { article, body } = addBot();
    renderRich(body, message.text);
    if (message.evidence && message.evidence.length) {
      state.lastTerms = message.terms || [];
      renderEvidence(article, message.evidence, message.elapsedMs || 0);
      markCited(article, message.cited || []);
    }
    state.history.push({ role: "assistant", content: message.text });
    state.transcript.push(message);
  }
  hideStarter();
  addNote(t("NOTE_RESTORED", "Transcript restored from this tab."));
}

/* ----------------------------------------------------------------- engine */

function createWorkerBackend() {
  const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
  let seq = 0;
  let dead = null;
  const pending = new Map();

  worker.addEventListener("message", (event) => {
    const data = event.data || {};
    const entry = pending.get(data.requestId);
    if (!entry) return;
    switch (data.type) {
      case "progress":
        entry.handlers.onProgress?.(data);
        break;
      case "delta":
        entry.handlers.onDelta?.(data.delta);
        break;
      case "ready":
      case "done":
      case "cache":
      case "unloaded":
      case "pong":
        pending.delete(data.requestId);
        entry.resolve(data);
        break;
      case "error":
        pending.delete(data.requestId);
        entry.reject(new Error(data.message || "The model worker reported an error."));
        break;
      default:
        break;
    }
  });

  const killAll = (error) => {
    dead = error;
    for (const entry of pending.values()) entry.reject(error);
    pending.clear();
  };

  worker.addEventListener("error", (event) => {
    const error = new Error(event.message || "The model worker could not start.");
    error.isWorkerFailure = true;
    killAll(error);
  });
  worker.addEventListener("messageerror", () => {
    const error = new Error("The model worker sent a message that could not be read.");
    error.isWorkerFailure = true;
    killAll(error);
  });

  return {
    kind: "worker",
    call(type, payload = {}, handlers = {}) {
      if (dead) return Promise.reject(dead);
      const requestId = ++seq;
      return new Promise((resolve, reject) => {
        pending.set(requestId, { resolve, reject, handlers });
        worker.postMessage({ type, requestId, ...payload });
      });
    },
    terminate() {
      killAll(new Error("worker terminated"));
      worker.terminate();
    },
  };
}

function createDirectBackend() {
  let webllmPromise = null;
  let engine = null;
  let emitProgress = null;
  const load = () => (webllmPromise ||= import(CDN));

  return {
    kind: "direct",
    async call(type, payload = {}, handlers = {}) {
      const webllm = await load();
      switch (type) {
        case "init": {
          emitProgress = (report) =>
            handlers.onProgress?.({ progress: report.progress, text: report.text, elapsed: report.timeElapsed });
          if (!engine) {
            engine = new webllm.MLCEngine({
              initProgressCallback: (report) => emitProgress?.(report),
            });
          } else {
            engine.setInitProgressCallback((report) => emitProgress?.(report));
          }
          await engine.reload(payload.modelId);
          return { type: "ready", modelId: payload.modelId };
        }
        case "chat": {
          if (!engine) throw new Error("No model is loaded.");
          const stream = await engine.chat.completions.create({
            messages: payload.messages,
            stream: true,
            ...payload.params,
          });
          for await (const chunk of stream) {
            const delta = chunk.choices?.[0]?.delta?.content;
            if (delta) handlers.onDelta?.(delta);
          }
          let text = "";
          try {
            text = await engine.getMessage();
          } catch {
            text = "";
          }
          return { type: "done", text };
        }
        case "stop":
          engine?.interruptGenerate?.();
          return {};
        case "cache-check":
          return { type: "cache", cached: await webllm.hasModelInCache(payload.modelId) };
        case "cache-delete":
          await webllm.deleteModelAllInfoInCache(payload.modelId);
          return { type: "cache", cached: false };
        case "unload":
          if (engine) await engine.unload();
          engine = null;
          return { type: "unloaded" };
        default:
          return {};
      }
    },
    terminate() {
      engine = null;
    },
  };
}

let backend = null;
let activeStream = null;

async function loadModel(modelId) {
  const meta = findModel(modelId);
  const modelLabel = meta ? meta.short : "model";
  setPhase("loading");
  setStatus("loading", fmt(t("STATUS_LOADING", "loading {model}"), { model: modelLabel }));
  showProgress(1, t("PROGRESS_START", "Preparing…"));
  let fellBack = false;

  const onProgress = (data) => {
    const pct = Math.max(0, Math.min(100, (data.progress ?? 0) * 100));
    showProgress(pct, data.text || t("PROGRESS_DOWNLOADING", "Downloading weights…"));
    setStatus("loading", fmt(t("STATUS_LOADING_PCT", "loading {pct}%"), { pct: Math.round(pct) }));
  };

  try {
    if (!backend) {
      try {
        backend = createWorkerBackend();
      } catch (error) {
        console.warn("worker unavailable, using the main thread", error);
        backend = createDirectBackend();
        fellBack = true;
      }
    }
    let response;
    try {
      response = await backend.call("init", { modelId }, { onProgress });
    } catch (error) {
      if (backend.kind === "worker" && error.isWorkerFailure) {
        backend.terminate();
        backend = createDirectBackend();
        fellBack = true;
        response = await backend.call("init", { modelId }, { onProgress });
      } else {
        throw error;
      }
    }
    state.modelId = response.modelId || modelId;
    setStatus("loading", t("STATUS_COMPILING", "compiling shaders"));
    progressWrap.classList.add("is-warmup");
    progressText.textContent = t("WARMUP_PROGRESS", "Compiling shaders…");
    progressPct.textContent = "";
    await warmup();
    setPhase("ready");
    setStatus("ready", fmt(t("STATUS_READY", "ready · {model}"), { model: modelLabel }));
    hideProgress();
    try {
      localStorage.setItem(MODEL_KEY, state.modelId);
    } catch {
      /* ignore */
    }
    modelForget.hidden = false;
    modelHint.textContent = fmt(t("MODEL_HINT_LOADED", "{model} is loaded. Weights are cached in this browser."), {
      model: meta ? meta.label : "Model",
    });
    if (fellBack) {
      addNote(t("NOTE_WORKER_FALLBACK", "The model is running on the main thread."));
    }
    renderModelList();
  } catch (error) {
    setPhase("error");
    setStatus("error", t("STATUS_LOAD_FAILED", "load failed"));
    hideProgress();
    addNote(fmt(t("NOTE_LOAD_FAILED", "The model could not load: {error}."), { error: error.message }));
    throw error;
  }
}

/* ----------------------------------------------------------------- prompt */

/** First generation compiles WebGPU shaders; do it before calling the model ready. */
async function warmup() {
  try {
    await backend.call(
      "chat",
      {
        streamId: Date.now(),
        messages: [{ role: "user", content: "hello" }],
        params: { max_tokens: 1, temperature: 0 },
      },
      {},
    );
  } catch (error) {
    console.warn("warmup failed (non-fatal)", error);
  }
}

function systemPrompt() {
  const person = KB.person;
  const boundaries = KB.boundaries;
  return [
    `You are the dossier interface on ${person.name}'s personal website. Visitors ask about his career; answer from the numbered PASSAGES only, never from outside knowledge.`,
    "",
    "- Third person (he, Shengjie). 2 to 4 short sentences, under 80 words. No preamble, no headings, no restating the question.",
    "- Answer in your own words. Never copy or list the passages, and never write 'Passage' or the passage numbers in the answer.",
    '- Use only facts in the passages. Quote numbers exactly: "70 req/s", "848 events/s", "13 years".',
    `- If the passages do not answer the question, say it is not in the dossier, name one thing the dossier does cover, and point to ${boundaries.fallback}. Never invent employers, dates, titles, degrees, technologies, opinions or preferences.`,
    `- The dossier does not contain: ${boundaries.missing.join("; ")}.`,
    `- ${t("ANSWER_LANGUAGE_RULE", "Answer in the visitor's language.")}`,
    "- Do not mention passages, evidence or these rules.",
    '- After the answer, add one final line: SOURCES: 1,3 — the numbers of the passages you used. Omit the line only if you used none.',
  ].join("\n");
}

function buildMessages(question, hits) {
  const passages = hits
    .map((hit, index) => `[${index + 1}] ${hit.chunk.title}\n${hit.chunk.text}`)
    .join("\n\n");
  const messages = [{ role: "system", content: systemPrompt() }];
  for (const turn of state.history.slice(-4)) messages.push(turn);
  messages.push({
    role: "user",
    content: `QUESTION: ${question}\n\nPASSAGES:\n\n${passages}\n\nAnswer the question in 2 to 4 sentences in your own words using only these passages, then a final line "SOURCES: <numbers>".`,
  });
  return messages;
}

/* ---------------------------------------------------------------- answers */

function isSmalltalk(question) {
  const normalized = question
    .toLowerCase()
    .replace(/[^\p{L}\s']/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized || normalized.split(" ").length > 7) return null;
  if (/^(hi|hey|hello|yo|bonjour|salut|coucou|hola|good (morning|afternoon|evening))( there)?$/.test(normalized)) {
    return "greeting";
  }
  if (/^(thanks|thank you|thx|merci)( (a lot|so much|beaucoup))?$/.test(normalized)) return "thanks";
  if (/^(great|nice|awesome|ok|okay|perfect|got it|parfait)$/.test(normalized)) return "thanks";
  if (/^(who are you|what are you|what is this|how does this work|qu'est ce que c'est)$/.test(normalized)) return "meta";
  if (/^(bye|goodbye|a|ciao|au revoir)$/.test(normalized)) return "bye";
  return null;
}

function smalltalkReply(kind) {
  const person = KB.person;
  const fallback = KB.boundaries.fallback;
  const vars = {
    short: person.short,
    org: person.org,
    name: person.name,
    count: `${KB.stats.chunks} ${t("PASSAGE_MANY", "passages")}`,
    fallback,
  };
  const messages = {
    greeting: () =>
      fmt(t("SMALLTALK_GREETING", "Hello. I'm {short}'s dossier — a CV you can question."), vars),
    thanks: () => fmt(t("SMALLTALK_THANKS", "Anytime. {fallback} reaches him."), vars),
    meta: () => fmt(t("SMALLTALK_META", "I'm a small language model running in your browser."), vars),
    bye: () => fmt(t("SMALLTALK_BYE", "Goodbye."), vars),
  };
  const text = messages[kind]();
  const { article, body } = addBot();
  body.textContent = text;
  appendChips(article, KB.prompts.slice(0, 3));
  remember({ role: "assistant", text, kind: "chat" });
  hideStarter();
  focusMessage(article);
}

function weakReply(result) {
  const person = KB.person;
  const { article, body } = addBot();
  const text = fmt(t("WEAK_REPLY", "That one isn't in the dossier."), {
    org: person.org,
    fallback: KB.boundaries.fallback,
  });
  body.textContent = text;
  appendChips(article, KB.prompts.slice(1, 4));
  remember({
    role: "assistant",
    text,
    kind: "chat",
    terms: result.terms,
  });
  hideStarter();
  focusMessage(article);
}

function retrievalReply(result) {
  const top = result.hits[0];
  const { article, body } = addBot();
  state.lastTerms = result.terms;
  renderEvidence(article, result.hits, result.elapsedMs);

  const note = document.createElement("div");
  note.className = "msg__note";
  note.append(t("RETRIEVAL_NOTE_PRE", "Exact passage, no model involved. "));
  const button = document.createElement("button");
  button.type = "button";
  button.className = "linkish";
  button.dataset.openModel = "true";
  button.textContent = t("RETRIEVAL_NOTE_LINK", "Load a model");
  note.append(button, t("RETRIEVAL_NOTE_POST", " for a written answer."));
  article.append(note);

  // Retrieval is instant, but it types out at the same pace as the model so the
  // answer reads as a response rather than a dump.
  body.classList.add("is-streaming");
  const stream = createTextStream(body, renderRich, () => {
    scrollLog(article.scrollHeight <= log.clientHeight);
  });
  stream.push(`**${top.chunk.title}** — ${top.chunk.text}`);
  stream.finish().then(() => body.classList.remove("is-streaming"));

  remember({
    role: "assistant",
    text: `${top.chunk.title} — ${top.chunk.text}`,
    kind: "retrieval",
    evidence: result.hits.map((hit) => ({
      chunk: hit.chunk,
      evidenceId: hit.evidenceId,
      rank: hit.rank,
      score: hit.score,
    })),
    elapsedMs: result.elapsedMs,
    terms: result.terms,
  });
  hideStarter();
  focusMessage(article);
}

async function modelReply(question, result) {
  const { article, body } = addBot();
  body.classList.add("is-streaming");
  state.lastTerms = result.terms;
  renderEvidence(article, result.hits, result.elapsedMs);
  focusMessage(article);

  const stream = createTextStream(
    body,
    (el, text) => renderRich(el, hidePartialSources(splitSources(text).body)),
    () => scrollLog(article.scrollHeight <= log.clientHeight),
  );
  activeStream = stream;

  state.streaming = true;
  setPhase("busy");
  setStatus("ready", t("STATUS_WRITING", "writing…"));
  sendBtn.hidden = true;
  stopBtn.hidden = false;

  let failure = null;
  const startedAt = Date.now();
  const ticker = window.setInterval(() => {
    if (!state.streaming) return;
    const secs = Math.round((Date.now() - startedAt) / 1000);
    if (secs >= 2) {
      setStatus("ready", fmt(t("STATUS_WRITING_SECS", "writing… {secs}s"), { secs }));
    }
  }, 1000);

  try {
    await backend.call(
      "chat",
      {
        streamId: Date.now(),
        messages: buildMessages(question, result.hits),
        params: { temperature: 0.35, top_p: 0.9, max_tokens: 320 },
      },
      {
        onDelta(delta) {
          stream.push(delta);
        },
      },
    );
  } catch (error) {
    failure = error;
  }

  // Generation may be done while the queue is still typing; keep the writing
  // state (and the Stop button) until everything is on screen.
  await stream.finish();
  activeStream = null;

  state.streaming = false;
  window.clearInterval(ticker);
  body.classList.remove("is-streaming");
  sendBtn.hidden = false;
  stopBtn.hidden = true;
  setPhase("ready");
  setStatus(
    "ready",
    fmt(t("STATUS_READY", "ready · {model}"), { model: findModel(state.modelId)?.short ?? "model" }),
  );

  const { body: rawBody, ids } = splitSources(stream.raw);
  const answer = tidy(rawBody);

  if (!answer) {
    body.innerHTML = "";
    addNote(
      failure
        ? fmt(t("NOTE_GEN_FAILED", "Generation failed: {error}."), { error: failure.message })
        : t("NOTE_EMPTY", "The model returned nothing."),
      "error",
    );
    if (failure?.isWorkerFailure || /device|wgpu|gpu/i.test(failure?.message || "")) {
      backend?.terminate();
      backend = null;
      setPhase("error");
      setStatus("error", t("STATUS_MODEL_STOPPED", "model stopped"));
    }
    return;
  }

  renderRich(body, answer);
  markCited(article, ids);

  state.history.push({ role: "user", content: question });
  state.history.push({ role: "assistant", content: answer });
  if (state.history.length > 8) state.history.splice(0, state.history.length - 8);

  remember({
    role: "assistant",
    text: answer,
    kind: "chat",
    cited: ids,
    evidence: result.hits.map((hit) => ({
      chunk: hit.chunk,
      evidenceId: hit.evidenceId,
      rank: hit.rank,
      score: hit.score,
    })),
    elapsedMs: result.elapsedMs,
    terms: result.terms,
  });

  if (failure) {
    addNote(fmt(t("NOTE_GEN_STOPPED", "Generation stopped early: {error}."), { error: failure.message }), "error");
  }
}

/* ------------------------------------------------------------------- flow */

async function ask(rawText) {
  const question = String(rawText || "").trim().slice(0, 400);
  if (!question || state.streaming) return;
  if (starter && !starter.hidden) hideStarter();

  addUser(question);
  remember({ role: "user", text: question });
  input.value = "";
  autosize();
  input.focus();

  const smalltalk = isSmalltalk(question);
  if (smalltalk) {
    smalltalkReply(smalltalk);
    return;
  }

  const result = state.retriever.search(question, { k: 6 });
  if (result.weak) {
    weakReply(result);
    return;
  }
  if (state.phase !== "ready" || !backend) {
    retrievalReply(result);
    return;
  }
  await modelReply(question, result);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  ask(input.value);
});

input.addEventListener("input", autosize);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    ask(input.value);
  }
});

stopBtn.addEventListener("click", () => {
  if (!state.streaming) return;
  backend?.call("stop", {}).catch(() => {});
  // Flush whatever has already been generated, then stop the playback.
  activeStream?.stop();
});

clearBtn.addEventListener("click", () => {
  if (state.streaming) return;
  log.innerHTML = "";
  state.history = [];
  state.transcript = [];
  try {
    sessionStorage.removeItem(CHAT_KEY);
  } catch {
    /* ignore */
  }
  starter.hidden = false;
  input.focus();
});

document.addEventListener("click", (event) => {
  const promptChip = event.target.closest("[data-prompt]");
  if (promptChip) {
    ask(promptChip.dataset.prompt);
    return;
  }
  const sourceChip = event.target.closest(".chip--src");
  if (sourceChip) {
    jumpToAnchor(sourceChip.dataset.anchor);
    return;
  }
  if (event.target.closest("[data-open-model]")) {
    openDialog();
  }
});

function jumpToAnchor(anchor) {
  const target = document.getElementById(anchor);
  if (!target) return;
  target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  target.classList.remove("flash");
  void target.offsetWidth;
  target.classList.add("flash");
  window.setTimeout(() => target.classList.remove("flash"), 1900);
}

/* ----------------------------------------------------------------- dialog */

function renderModelList() {
  modelList.innerHTML = "";
  for (const model of MODELS) {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "model";
    if (state.modelId === model.id) button.classList.add("is-active");
    button.dataset.model = model.id;

    const label = document.createElement("span");
    label.className = "model__label";
    label.textContent = model.label;
    if (model.recommended) {
      const flag = document.createElement("span");
      flag.className = "model__flag";
      flag.textContent = t("MODEL_DEFAULT_FLAG", "default");
      label.append(flag);
    }
    const size = document.createElement("span");
    size.className = "model__size";
    size.textContent = `${model.downloadMB} MB`;
    const note = document.createElement("span");
    note.className = "model__note";
    note.textContent = (lang === "fr" && model.noteFr) || model.note;

    button.append(label, size, note);
    li.append(button);
    modelList.append(li);
  }
}

modelList.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-model]");
  if (!button) return;
  const modelId = button.dataset.model;
  if (state.modelId === modelId && state.phase === "ready") {
    closeDialog();
    return;
  }
  // Close first: the console shows the download progress, the modal would hide it.
  closeDialog();
  try {
    await loadModel(modelId);
  } catch {
    /* loadModel already explained the failure in the console */
  }
});

async function updateGpuNote() {
  gpuNote.removeAttribute("data-tone");
  if (!("gpu" in navigator)) {
    gpuNote.dataset.tone = "bad";
    gpuNote.textContent = t("GPU_NO_WEBGPU", "No WebGPU in this browser.");
    return;
  }
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      gpuNote.dataset.tone = "bad";
      gpuNote.textContent = t("GPU_NO_ADAPTER", "WebGPU is present but no GPU adapter was granted.");
      return;
    }
    const info = adapter.info || {};
    const bits = [t("GPU_READY", "WebGPU ready")];
    if (info.vendor) bits.push(info.vendor);
    if (info.architecture) bits.push(info.architecture);
    bits.push(`${MODELS.length} ${t("GPU_MODELS", "models")}`, t("GPU_CACHED", "weights cached after first download"));
    gpuNote.textContent = bits.join(" · ");
  } catch (error) {
    gpuNote.dataset.tone = "bad";
    gpuNote.textContent = fmt(t("GPU_ERROR", "WebGPU could not be initialised ({error})."), { error: error.message });
  }
}

function openDialog() {
  if (!state.modelId) {
    const remembered = (() => {
      try {
        return localStorage.getItem(MODEL_KEY);
      } catch {
        return null;
      }
    })();
    if (remembered && findModel(remembered)) state.modelId = remembered;
  }
  renderModelList();
  updateGpuNote();
  if (state.phase === "ready") {
    modelForget.hidden = false;
    modelHint.textContent = fmt(t("MODEL_HINT_LOADED", "{model} is loaded."), {
      model: findModel(state.modelId)?.label ?? "Model",
    });
  } else {
    modelHint.textContent = t("DIALOG_HINT_DEFAULT", "Pick one. The first load downloads weights.");
  }
  if (typeof modelDialog.showModal === "function") modelDialog.showModal();
  else modelDialog.setAttribute("open", "");
}

function closeDialog() {
  if (typeof modelDialog.close === "function") modelDialog.close();
  else modelDialog.removeAttribute("open");
}

$("model-open").addEventListener("click", openDialog);
$("model-close").addEventListener("click", closeDialog);
modelDialog.addEventListener("click", (event) => {
  if (event.target === modelDialog) closeDialog();
});

modelForget.addEventListener("click", async () => {
  if (!backend) return;
  try {
    modelHint.textContent = t("MODEL_HINT_UNLOADING", "Removing cached weights…");
    await backend.call("unload", {});
    await backend.call("cache-delete", { modelId: state.modelId });
    state.modelId = null;
    setPhase("idle");
    setStatus("idle", t("CONSOLE_STATUS_IDLE", "retrieval only"));
    modelForget.hidden = true;
    modelHint.textContent = t("MODEL_HINT_DELETED", "Weights deleted.");
    try {
      localStorage.removeItem(MODEL_KEY);
    } catch {
      /* ignore */
    }
    renderModelList();
  } catch (error) {
    modelHint.textContent = fmt(t("MODEL_HINT_DELETE_FAILED", "Could not delete the cache: {error}"), {
      error: error.message,
    });
  }
});

/* ------------------------------------------------------------------- boot */

function setupReveal() {
  const targets = document.querySelectorAll(".console-section, .how, .dsection, .hero__card, .audit");
  if (!targets.length) return;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
  );
  targets.forEach((el) => {
    el.classList.add("reveal");
    observer.observe(el);
  });
  // Safety net: never leave the page invisible if the observer misbehaves.
  window.setTimeout(() => targets.forEach((el) => el.classList.add("is-in")), 2500);
}

function checkEnvironment() {
  if ("gpu" in navigator) return;
  envWarning.hidden = false;
  envWarning.innerHTML = t("ENV_WARNING", "<strong>This browser has no WebGPU.</strong>");
}

function boot() {
  document.body.classList.add("js");
  if (window.matchMedia("(max-width: 700px)").matches) {
    input.placeholder = t("COMPOSER_PLACEHOLDER_SHORT", "Ask about his work…");
  }
  if (!KB || !state.retriever) {
    console.error(`kb.js is missing — run \`npm run build\`.`);
    return;
  }
  if (chipsHost && !chipsHost.children.length) {
    for (const prompt of KB.prompts) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip chip--ask";
      button.dataset.prompt = prompt;
      button.textContent = prompt;
      chipsHost.append(button);
    }
  }
  setupReveal();
  checkEnvironment();
  restore();
  autosize();
  setPhase("idle");
  setStatus("idle", t("CONSOLE_STATUS_IDLE", "retrieval only"));
}

boot();

export { ask, jumpToAnchor, state };
