/**
 * Tiny lexical retriever for the dossier.
 *
 * BM25F-ish scoring over three weighted fields (title, keywords, body) plus
 * query expansion, tag hits and phrase bonuses. No vectors, no model, no
 * network: the whole index is a few kilobytes and builds in under a
 * millisecond. That is a deliberate trade: 22 short, hand-written passages are
 * easier to search exactly than they are to embed.
 *
 * Used by assets/site.js in the browser and by tools/test-retriever.mjs in Node.
 */

const STOPWORDS = new Set(
  `a an the and or but if then than that this these those there here of to in on at by for with from
   as is are was were be been being am do does did done have has had having i you he she it we they me
   him her them us my your his their our its what which who whom whose why how when where about into
   over under between during after again further once not no yes can could should would will
   shall may might must just also very more most some any all each other such only same too s t
   tell know please thanks thank hi hello hey ok okay so well really actually much many get got make
   makes made give gives want wants need needs like came shengjie sheng shengjie's yu
   le la les un une des du de et ou est sont au aux en dans pour avec sur par ce cette ces son sa ses
   il elle ils elles je tu nous vous qui que quoi comment pourquoi quand ou plus moins tres fait faire
   quel quelle quels quelles suis es sommes etes connais connait combien chez aujourd hui qu l d j n s c m t
   jusqu lorsqu puisqu`
    .split(/\s+/)
    .filter(Boolean),
);

/** Multi-word / synonym expansion. Keys are stemmed query tokens. */
const SYNONYMS = {
  job: ["experience", "role", "company"],
  jobs: ["experience", "role", "company"],
  work: ["experience", "role", "platform"],
  career: ["experience", "history", "path", "timeline"],
  parcours: ["career", "experience"],
  poste: ["role", "job"],
  pos: ["role", "job"],
  cv: ["dossier", "summary"],
  resume: ["summary", "dossier"],
  profile: ["summary", "identity"],
  background: ["experience", "summary"],
  history: ["career", "timeline"],
  previous: ["before", "career", "earlier"],
  before: ["career", "previous"],
  company: ["employer", "role"],
  employer: ["company"],
  quest: ["job", "experience"],
  hire: ["why", "strength", "fit"],
  hiring: ["why", "strength"],
  embaucher: ["hire", "why", "strength"],
  recruter: ["hire", "why"],
  fit: ["why", "strength", "hire"],
  strength: ["why", "fit"],
  reason: ["why"],
  trust: ["safety", "moderation"],
  safety: ["trust", "moderation"],
  moderation: ["trust", "safety", "content", "sanction"],
  content: ["moderation", "sanction"],
  sanction: ["moderation", "appeal", "decision"],
  sanctions: ["moderation", "appeal", "decision"],
  appeal: ["sanction", "moderation"],
  appeals: ["sanction", "moderation"],
  strike: ["sanction", "policy"],
  policy: ["rules", "strike"],
  ai: ["gemini", "llm", "automation", "vertex", "model"],
  llm: ["ai", "gemini", "model", "vertex"],
  llms: ["ai", "gemini", "model"],
  ml: ["ai", "model"],
  model: ["ai", "gemini", "llm"],
  agent: ["ai", "automation"],
  automation: ["ai", "gemini"],
  gemini: ["ai", "llm", "vertex"],
  vertex: ["ai", "gemini"],
  backend: ["api", "python", "platform"],
  api: ["rest", "fastapi", "jsonrpc"],
  apis: ["rest", "fastapi"],
  rest: ["api"],
  microservice: ["api", "platform"],
  service: ["api", "platform"],
  database: ["mysql", "redis", "mariadb"],
  db: ["mysql", "redis"],
  sql: ["mysql", "mariadb"],
  queue: ["rabbitmq", "nsq"],
  messaging: ["rabbitmq", "nsq"],
  message: ["rabbitmq", "nsq"],
  frontend: ["react", "typescript", "angular"],
  front: ["react", "typescript", "angular"],
  ui: ["react", "angular"],
  mobile: ["cordova", "angular"],
  scale: ["latency", "throughput", "performance"],
  scaling: ["scale", "latency"],
  performance: ["latency", "scale", "throughput"],
  latency: ["performance", "scale"],
  fast: ["latency", "performance"],
  slow: ["latency", "performance"],
  throughput: ["scale", "performance", "latency"],
  cloud: ["kubernetes", "docker", "helm"],
  devops: ["kubernetes", "jenkins", "docker", "helm", "datadog"],
  infra: ["kubernetes", "docker", "platform"],
  infrastructure: ["kubernetes", "docker", "platform"],
  deploy: ["jenkins", "kubernetes", "helm"],
  ci: ["jenkins"],
  observability: ["datadog"],
  monitoring: ["datadog"],
  security: ["trust", "safety", "sanction"],
  education: ["degree", "school", "supinfo"],
  study: ["education", "degree", "school"],
  studies: ["education", "degree"],
  degree: ["education", "msc", "bsc"],
  university: ["supinfo", "school", "education"],
  school: ["supinfo", "education"],
  diploma: ["degree", "education"],
  master: ["msc", "degree"],
  bachelor: ["bsc", "degree"],
  speak: ["language", "french", "english"],
  speaks: ["language", "french", "english"],
  spoken: ["language"],
  french: ["language", "english"],
  english: ["language", "french"],
  mandarin: ["language", "chinese"],
  chinese: ["mandarin", "language"],
  language: ["french", "english", "mandarin"],
  contact: ["email", "phone", "linkedin", "github"],
  email: ["contact", "mail"],
  mail: ["contact", "email"],
  phone: ["contact"],
  linkedin: ["contact"],
  github: ["contact"],
  lead: ["leadership", "project", "technical"],
  leader: ["leadership"],
  leadership: ["leadership", "lead", "management"],
  manage: ["leadership", "lead"],
  management: ["leadership", "lead"],
  mentoring: ["leadership", "lead"],
  senior: ["leadership", "experience"],
  architect: ["api", "domain", "design"],
  architecture: ["api", "domain", "design"],
  design: ["api", "domain", "model"],
  numbers: ["scale", "metrics", "latency"],
  metrics: ["numbers", "scale"],
  impact: ["scale", "numbers", "strength"],
  projects: ["platform", "project"],
  own: ["decision", "platform", "sanction"],
  owns: ["decision", "platform", "sanction"],
  owner: ["own", "decision", "platform"],
  ownership: ["own", "leadership"],
  responsible: ["own", "decision", "platform"],
  responsibility: ["own", "ownership"],
  langues: ["langue", "language", "french", "english", "mandarin"],
  langue: ["langues", "language"],
  parle: ["speak", "language", "langue"],
  parlent: ["speak", "language", "langue"],
  francais: ["french", "language"],
  anglais: ["english", "language"],
  chinois: ["mandarin", "chinese"],
  etudie: ["etud", "formation", "diplome", "ecole", "education", "study", "school"],
  etudier: ["etud", "formation", "diplome", "ecole", "education", "study"],
  etudes: ["etud", "formation", "diplome", "education", "degree"],
  diplome: ["degree", "education", "formation"],
  entreprise: ["company", "employer"],
  annees: ["year", "experience"],
  ans: ["year"],
  salaire: ["salary"],
  embauche: ["hire", "why"],
  embaucher: ["hire", "why", "strength"],
  equipe: ["leadership", "team"],
  equipes: ["equipe", "leadership"],
  encadre: ["leadership", "equipe"],
  encadrement: ["leadership", "equipe", "lead"],
  possede: ["decision", "plateforme", "sanctions"],
  possedent: ["decision", "plateforme"],
  detient: ["decision", "plateforme"],
  contacter: ["contact"],
  joindre: ["contact"],
  coordonnees: ["contact"],
  habite: ["vit", "antony", "adresse"],
  habiter: ["habite"],
  vit: ["habite", "antony"],
  travaille: ["experience", "work", "dailymotion"],
  travailler: ["travaille", "experience"],
  tech: ["stack", "skills"],
  technologies: ["stack", "skills"],
};

/** Tokens that must survive even when short. */
const SHORT_KEEP = new Set(["ai", "ml", "js", "ts", "go", "db", "ci", "ui", "qa", "cv", "c#", "r", "c", "ia"]);

const K1 = 1.35;
const B = 0.7;
const FIELD_WEIGHTS = { title: 3, keywords: 2, body: 1 };

function stripDiacritics(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function stem(token) {
  if (token.length <= 3) return token;
  if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith("ment") && token.length > 8) return token.slice(0, -4);
  if (token.endsWith("sses")) return token.slice(0, -2);
  if (token.endsWith("ing") && token.length > 5) return token.slice(0, -3);
  if (token.endsWith("ed") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("es") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("s") && !token.endsWith("ss") && !token.endsWith("us") && token.length > 3) {
    return token.slice(0, -1);
  }
  return token;
}

export function tokenize(text) {
  return stripDiacritics(String(text ?? ""))
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter(Boolean)
    .map(stem)
    .filter((token) => (token.length > 1 || SHORT_KEEP.has(token)) && !STOPWORDS.has(token));
}

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const round = (n) => Math.round(n * 100) / 100;

/**
 * @param {{chunks: Array<{id:string,title:string,text:string,anchor:string,tags?:string[],keywords?:string}>}} kb
 */
export function createRetriever(kb, options = {}) {
  if (!kb || !Array.isArray(kb.chunks) || kb.chunks.length === 0) {
    throw new Error("retriever: kb.chunks is empty");
  }

  const k1 = options.k1 ?? K1;
  const b = options.b ?? B;
  const defaultMinScore = options.minScore ?? 2.0;

  const docs = kb.chunks.map((chunk, index) => {
    const title = tokenize(chunk.title);
    const keywords = tokenize(chunk.keywords || "");
    const body = tokenize(chunk.text);
    const tf = new Map();
    const addField = (tokens, weight) => {
      for (const token of tokens) tf.set(token, (tf.get(token) || 0) + weight);
    };
    addField(title, FIELD_WEIGHTS.title);
    addField(keywords, FIELD_WEIGHTS.keywords);
    addField(body, FIELD_WEIGHTS.body);

    const length =
      title.length * FIELD_WEIGHTS.title + keywords.length * FIELD_WEIGHTS.keywords + body.length;
    const tagTokens = new Set(
      (chunk.tags || []).flatMap((tag) => tokenize(tag)).concat(tokenize((chunk.tags || []).join(" "))),
    );
    return {
      chunk,
      index,
      tf,
      length,
      tagTokens,
      bodyTokens: body,
      bigrams: new Set(body.map((token, i) => (i === 0 ? null : `${body[i - 1]} ${token}`)).filter(Boolean)),
      bodyText: stripDiacritics(chunk.text).toLowerCase(),
    };
  });

  const avgLength = docs.reduce((sum, doc) => sum + doc.length, 0) / docs.length;
  const df = new Map();
  for (const doc of docs) {
    for (const token of doc.tf.keys()) df.set(token, (df.get(token) || 0) + 1);
  }
  const total = docs.length;
  const idf = (token) => {
    const freq = df.get(token) || 0;
    return Math.log(1 + (total - freq + 0.5) / (freq + 0.5));
  };

  const expand = (terms) => {
    const weighted = new Map();
    for (const term of terms) weighted.set(term, 1);
    for (const term of terms) {
      for (const extra of SYNONYMS[term] || []) {
        const stemmed = stem(extra);
        if (!weighted.has(stemmed)) weighted.set(stemmed, 0.5);
      }
    }
    return weighted;
  };

  function search(query, { k = 6, minScore = defaultMinScore } = {}) {
    const started = performance.now();
    const terms = tokenize(query);
    if (!terms.length) {
      return { query, terms, hits: [], weak: true, elapsedMs: 0, topScore: 0 };
    }

    const weighted = expand(terms);
    const scores = new Float64Array(total);

    for (const [term, queryWeight] of weighted) {
      const termIdf = idf(term);
      if (!termIdf) continue;
      for (const doc of docs) {
        const tf = doc.tf.get(term);
        if (!tf) continue;
        const normaliser = k1 * (1 - b + (b * doc.length) / avgLength);
        scores[doc.index] += queryWeight * termIdf * ((tf * (k1 + 1)) / (tf + normaliser));
      }
    }

    // Tag hits: a chunk tagged "moderation" should win the question about
    // moderation even when the prose uses different words.
    const termSet = new Set(terms);
    for (const doc of docs) {
      let tagHits = 0;
      for (const term of termSet) if (doc.tagTokens.has(term)) tagHits += 1;
      if (tagHits) scores[doc.index] += Math.min(tagHits, 3) * 0.85;
    }

    // Phrase bonus: consecutive query pairs found in the body.
    for (let i = 1; i < terms.length; i += 1) {
      const pair = `${terms[i - 1]} ${terms[i]}`;
      for (const doc of docs) {
        if (doc.bigrams.has(pair)) scores[doc.index] += 0.45;
      }
    }

    const ranked = docs
      .map((doc) => ({ chunk: doc.chunk, score: scores[doc.index] }))
      .filter((hit) => hit.score > 0.0001)
      .sort((a, b2) => b2.score - a.score || a.chunk.id.localeCompare(b2.chunk.id))
      .slice(0, clamp(k, 1, 12))
      .map((hit, i) => ({
        ...hit,
        score: round(hit.score),
        rank: i + 1,
        evidenceId: `E${i + 1}`,
      }));

    const topScore = ranked[0]?.score ?? 0;
    return {
      query,
      terms,
      hits: ranked,
      weak: ranked.length === 0 || topScore < minScore,
      topScore,
      elapsedMs: Math.max(0.1, performance.now() - started),
    };
  }

  return {
    search,
    stats: { chunks: total, avgWords: Math.round(kb.chunks.reduce((n, c) => n + c.text.split(/\s+/).length, 0) / total) },
    vocab: df.size,
  };
}
