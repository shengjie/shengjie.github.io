/**
 * WebLLM worker.
 *
 * Runs the model off the main thread so streaming never stutters the page.
 * The main thread speaks a tiny protocol (init / chat / stop / unload /
 * cache-check / cache-delete) and never imports WebLLM itself.
 */

import * as webllm from "https://esm.run/@mlc-ai/web-llm@0.2.89";

const post = (message) => self.postMessage(message);

let engine = null;
let loadedModel = null;
let pendingProgress = null;
let activeStream = 0;

const fail = (requestId, error) =>
  post({
    type: "error",
    requestId,
    message: error && error.message ? error.message : String(error),
  });

self.addEventListener("message", (event) => {
  const message = event.data || {};
  handle(message).catch((error) => fail(message.requestId, error));
});

async function handle(message) {
  switch (message.type) {
    case "init":
      return init(message);
    case "chat":
      return chat(message);
    case "stop":
      activeStream = 0;
      if (engine) engine.interruptGenerate();
      return;
    case "unload":
      activeStream = 0;
      if (engine) {
        await engine.unload();
        engine = null;
        loadedModel = null;
      }
      return post({ type: "unloaded", requestId: message.requestId });
    case "cache-check": {
      const cached = await webllm.hasModelInCache(message.modelId);
      return post({ type: "cache", requestId: message.requestId, modelId: message.modelId, cached });
    }
    case "cache-delete": {
      await webllm.deleteModelAllInfoInCache(message.modelId);
      return post({ type: "cache", requestId: message.requestId, modelId: message.modelId, cached: false });
    }
    case "ping":
      return post({ type: "pong", requestId: message.requestId });
    default:
      return undefined;
  }
}

async function init({ requestId, modelId }) {
  if (loadedModel === modelId && engine) {
    return post({ type: "ready", requestId, modelId, reused: true });
  }

  const onProgress = (report) => {
    // Text is verbose ("Fetching param cache[12/29]…"); trim it for the UI.
    pendingProgress = report;
    post({
      type: "progress",
      requestId,
      progress: report.progress,
      text: report.text,
      elapsed: report.timeElapsed,
    });
  };

  if (!engine) {
    engine = new webllm.MLCEngine({ initProgressCallback: onProgress });
  } else {
    engine.setInitProgressCallback(onProgress);
  }

  await engine.reload(modelId);
  loadedModel = modelId;
  post({ type: "ready", requestId, modelId });
}

async function chat({ requestId, streamId, messages, params }) {
  if (!engine) throw new Error("No model is loaded.");
  activeStream = streamId;
  let usage = null;

  const stream = await engine.chat.completions.create({
    messages,
    stream: true,
    ...params,
  });

  for await (const chunk of stream) {
    if (activeStream !== streamId) break;
    const delta = chunk.choices && chunk.choices[0] && chunk.choices[0].delta
      ? chunk.choices[0].delta.content || ""
      : "";
    if (delta) post({ type: "delta", requestId, streamId, delta });
    if (chunk.usage) usage = chunk.usage;
  }

  let text = "";
  try {
    text = await engine.getMessage();
  } catch {
    text = "";
  }
  post({ type: "done", requestId, streamId, text, usage, interrupted: activeStream !== streamId });
}
