/**
 * Model catalogue — shared by the build (for page copy) and the browser UI.
 * Sizes are the real Hugging Face download sizes (sum of repo files), measured
 * 2026-11-29; model ids must exist in WebLLM's prebuiltAppConfig.
 */

export const MODELS = [
  {
    id: "Llama-3.2-1B-Instruct-q4f16_1-MLC",
    label: "Llama 3.2 · 1B",
    short: "Llama 3.2 1B",
    params: "1B",
    quant: "q4f16_1",
    downloadMB: 672,
    license: "Llama 3.2 Community Licence",
    note: "The default. Fast on a laptop GPU and conversational enough to answer from six short passages.",
    noteFr:
      "Le choix par défaut. Rapide sur un GPU de portable, assez à l'aise pour répondre à partir de six courts passages.",
    recommended: true,
  },
  {
    id: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC",
    label: "Qwen2.5 · 1.5B",
    short: "Qwen2.5 1.5B",
    params: "1.5B",
    quant: "q4f16_1",
    downloadMB: 840,
    license: "Apache-2.0",
    note: "Follows the answering rules more reliably, and is noticeably better when the question is in French.",
    noteFr:
      "Suit mieux les règles de réponse, et nettement meilleur quand la question est en français.",
  },
  {
    id: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC",
    label: "Qwen2.5 · 0.5B",
    short: "Qwen2.5 0.5B",
    params: "0.5B",
    quant: "q4f16_1",
    downloadMB: 276,
    license: "Apache-2.0",
    note: "Smallest download for weak hardware. It drifts and rambles; use it to see the retrieval, not the prose.",
    noteFr:
      "Le téléchargement le plus léger pour du matériel modeste. Il divague : utilisez-le pour voir la récupération, pas la prose.",
  },
];

export const DEFAULT_MODEL = MODELS.find((m) => m.recommended) ?? MODELS[0];

export function findModel(id) {
  return MODELS.find((m) => m.id === id) ?? null;
}
