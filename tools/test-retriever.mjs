/**
 * Retrieval smoke tests for both languages. Run after `npm run build`:
 *   npm test
 *
 * Each case names a passage that must appear in the top 3, or asserts that
 * retrieval refuses (weak) because the dossier has no answer.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { createRetriever } from "../assets/retriever.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = (file) => JSON.parse(readFileSync(path.join(ROOT, file), "utf8"));

const suites = [
  {
    lang: "en",
    file: "data/kb.en.json",
    cases: [
      { q: "What does Shengjie actually own at Dailymotion?", expect: ["dailymotion-decision-platform"] },
      { q: "How do you stop a bad model verdict from removing a video?", expect: ["ai-work", "dailymotion-gemini-automation"] },
      { q: "What came before Dailymotion?", expect: ["career-arc", "agriconomie-marketplace"] },
      { q: "Which stack does he reach for?", expect: ["skills"] },
      { q: "Pourquoi devrait-on l'embaucher ?", expect: ["why-hire"] },
      { q: "How many years of experience does he have?", expect: ["summary", "identity"] },
      { q: "Where did he study?", expect: ["edu-msc", "edu-bsc"] },
      { q: "What languages does he speak?", expect: ["languages"] },
      { q: "How can I contact him?", expect: ["contact"] },
      { q: "Has he led teams?", expect: ["leadership"] },
      { q: "Does he know Kubernetes?", expect: ["skills", "dailymotion-platform-data"] },
      { q: "What throughput does the decision API handle?", expect: ["numbers", "dailymotion-decision-platform"] },
      { q: "Tell me about the moderation back office", expect: ["dailymotion-back-office"] },
      { q: "What did he do at Agriconomie?", expect: ["agriconomie-marketplace"] },
      { q: "Is he any good at React?", expect: ["frontend", "skills"] },
      { q: "Tell me about his AI work", expect: ["ai-work", "dailymotion-gemini-automation"] },
      { q: "Quelles langues parle-t-il ?", expect: ["languages"] },
      { q: "What is he looking for in his next role?", weak: true },
      { q: "What are his hobbies?", weak: true },
      { q: "Does he know Rust?", weak: true },
      { q: "What is his salary expectation?", weak: true },
      { q: "Is he available to start in March?", weak: true },
      { q: "hi there", weak: true },
      { q: "thanks!", weak: true },
    ],
  },
  {
    lang: "fr",
    file: "data/kb.fr.json",
    cases: [
      { q: "Que possède Shengjie chez Dailymotion ?", expect: ["dailymotion-decision-platform"] },
      { q: "Comment empêcher un mauvais verdict de retirer une vidéo ?", expect: ["ai-work", "dailymotion-gemini-automation"] },
      { q: "Qu'a-t-il fait avant Dailymotion ?", expect: ["career-arc", "agriconomie-marketplace"] },
      { q: "Quelle stack utilise-t-il ?", expect: ["skills"] },
      { q: "Pourquoi devrait-on l'embaucher ?", expect: ["why-hire"] },
      { q: "Combien d'années d'expérience a-t-il ?", expect: ["summary", "identity"] },
      { q: "Où a-t-il étudié ?", expect: ["edu-msc", "edu-bsc"] },
      { q: "Quelles langues parle-t-il ?", expect: ["languages"] },
      { q: "Comment le contacter ?", expect: ["contact"] },
      { q: "A-t-il encadré des équipes ?", expect: ["leadership"] },
      { q: "Connaît-il Kubernetes ?", expect: ["skills", "dailymotion-platform-data"] },
      { q: "Quel débit l'API de décision supporte-t-elle ?", expect: ["numbers", "dailymotion-decision-platform"] },
      { q: "Parle-moi du back-office de modération", expect: ["dailymotion-back-office"] },
      { q: "Qu'a-t-il fait chez Agriconomie ?", expect: ["agriconomie-marketplace"] },
      { q: "Travaille-t-il sur l'IA ?", expect: ["ai-work", "dailymotion-gemini-automation"] },
      { q: "Où habite-t-il ?", expect: ["identity", "summary", "contact"] },
      { q: "Sur quoi travaille-t-il aujourd'hui ?", expect: ["dailymotion-platform-data", "dailymotion-decision-platform", "summary"] },
      { q: "Quel est son salaire ?", weak: true },
      { q: "Quels sont ses loisirs ?", weak: true },
      { q: "Connaît-il Rust ?", weak: true },
      { q: "Est-il disponible en mars ?", weak: true },
      { q: "bonjour", weak: true },
      { q: "merci", weak: true },
    ],
  },
];

let failures = 0;
const pad = (value, width) => String(value).padEnd(width).slice(0, width);

for (const suite of suites) {
  const kb = load(suite.file);
  const retriever = createRetriever(kb);
  console.log(`\n[${suite.lang}] ${retriever.stats.chunks} passages · ${retriever.vocab} terms`);

  for (const testCase of suite.cases) {
    const result = retriever.search(testCase.q);
    const top = result.hits.slice(0, 3);
    const pass = testCase.weak
      ? result.weak
      : top.some((hit) => testCase.expect.includes(hit.chunk.id));

    if (!pass) failures += 1;

    const cells = top.map((hit) => `${hit.chunk.id}:${hit.score}`).join("  ");
    console.log(
      `${pass ? "ok  " : "FAIL"} ${pad(`"${testCase.q}"`, 52)} weak=${String(result.weak).padEnd(5)} top=${pad(cells || "—", 64)} ${result.elapsedMs.toFixed(2)}ms`,
    );
  }
}

console.log(`\n${failures ? `${failures} failing case(s)` : "all retrieval cases pass"}`);
process.exit(failures ? 1 : 0);
