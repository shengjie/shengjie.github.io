/**
 * All page copy, per language.
 *
 * Keys are flat strings so the same dictionary serves three consumers:
 *   - the HTML templates (`{{KEY}}` tokens),
 *   - the build (`LEVELS`, hero labels, section titles),
 *   - the browser app (`window.KB.ui`), for statuses and canned answers.
 *
 * Values may contain `{{TOKEN}}` placeholders; the build resolves them in up to
 * four passes, so a string can reference `{{CHUNK_COUNT}}` or `{{YEAR}}`.
 * HTML is allowed in *_HTML / *_NOTE values: this file is trusted source.
 */

export const ui = {
  en: {
    LEVELS: {
      expert: "expert",
      strong: "strong",
      working: "working knowledge",
      reading: "reading level",
      legacy: "legacy",
    },
    LEVEL_UNTIL: "last used {year}",

    /* chrome */
    SKIP: "Skip to the chat",
    NAV_ARIA: "Sections",
    NAV_CHAT: "Chat",
    NAV_HOW: "How it works",
    NAV_EXPERIENCE: "Experience",
    NAV_CONTACT: "Contact",
    NAV_CV: "CV",
    ALT_HREFLANG: "fr",
    ALT_LABEL: "FR",
    ALT_TITLE: "Version française",
    ALT_URL: "fr/index.html",
    ALT_CV_URL: "fr/cv.html",
    OG_LOCALE: "en_GB",
    OG_ALT_LOCALE: "fr_FR",

    /* hero */
    HERO_CTA: "Interrogate the dossier",
    PORTRAIT_ALT: "Portrait of {name}",
    CARD_CURRENTLY: "Currently",
    CARD_BASED: "Based",
    CARD_LANGUAGES: "Languages",

    /* console */
    CONSOLE_H: "Ask the dossier",
    CONSOLE_NOTE: "Retrieval answers instantly. The model is optional: it downloads once, then runs on your GPU.",
    CONSOLE_BRAND: "Review console",
    CONSOLE_STATUS_IDLE: "retrieval only",
    MODEL_BTN: "Model",
    PROGRESS_ARIA: "Model loading",
    PROGRESS_START: "Preparing…",
    ENV_WARNING:
      "<strong>This browser has no WebGPU.</strong> The language model cannot run here. Retrieval works, so every question is answered with an exact passage from the dossier. Chrome, Edge, or Safari 26+ will give you the conversational version.",
    STARTER_LINE: "Try one of these, or type your own.",
    STARTER_HINT:
      'Retrieval answers immediately, with no download. <button type="button" class="linkish" data-open-model="true">Load the AI model</button> — {{DEFAULT_MODEL_MB}} MB, once — for a written answer.',
    COMPOSER_LABEL: "Your question",
    COMPOSER_PLACEHOLDER: "Ask about his work, stack, or history…",
    COMPOSER_PLACEHOLDER_SHORT: "Ask about his work…",
    BTN_CLEAR: "Start over",
    BTN_SEND: "Ask",
    BTN_STOP: "Stop",
    FOOT_NOTE: "{{CHUNK_COUNT}} passages · nothing leaves this tab",
    FOOT_HOW: "how this works",

    /* how it works */
    HOW_H: "How it works",
    HOW_NOTE: "A real RAG loop — small on purpose, and inspectable.",
    STEP1_TITLE: "Retrieve",
    STEP1_TEXT:
      "Your question is normalised, expanded with a few synonyms, and scored against {{CHUNK_COUNT}} hand-written passages using BM25. About a millisecond, in this tab, no embedding call.",
    STEP1_META: "BM25F · ~1 ms · no network",
    STEP2_TITLE: "Ground",
    STEP2_TEXT:
      "The retrieved passages — up to six — become the model's entire world. It is told to answer only from them, to quote numbers exactly, and to say plainly when the dossier does not know.",
    STEP2_META: "6 passages · refusal path",
    STEP3_TITLE: "Generate",
    STEP3_TEXT:
      '{{DEFAULT_MODEL}} runs locally through <a href="https://webllm.mlc.ai/docs/" rel="noopener">WebLLM</a> on WebGPU. {{DEFAULT_MODEL_MB}} MB of weights, downloaded once from Hugging Face and cached by your browser.',
    STEP3_META: "WebGPU · local",
    AUDIT_TITLE: "Every answer is auditable",
    AUDIT_TEXT:
      "Answers arrive with the passages that produced them. Click a citation to jump to that line in the dossier; open <em>what the model saw</em> to read the exact context, with retrieval scores. Nothing here asks you to trust a black box — which is rather the point of the job it describes.",
    AUDIT_PRIVACY:
      "No API key, no server, no analytics, no cookies. The only network requests are the WebLLM runtime and the model weights.",

    /* dossier */
    DOSSIER_H: "The dossier",
    DOSSIER_NOTE: 'The same facts the chat retrieves from. Printable as <a href="{{CV_HREF}}">a clean CV</a>.',
    DS_PROFILE: "Profile",
    DS_PROFILE_NOTE: "13 years, one through-line: APIs and internal platforms people actually work in.",
    DS_EXPERIENCE: "Experience",
    DS_EXPERIENCE_NOTE: "Most recent first. Each card is also a retrieval passage the chat can quote.",
    DS_SKILLS: "Skills",
    DS_SKILLS_NOTE:
      "Depth is honest: expert, strong, working knowledge, reading level — or legacy, for things not touched in a decade.",
    DS_EDUCATION: "Education",
    DS_LANGUAGES: "Languages",
    DS_PRINCIPLES: "How I work",
    DS_PRINCIPLES_NOTE: "Four habits you can find in the work above.",
    DS_CONTACT: "Contact",
    DS_CONTACT_NOTE: "The chat will not invent an answer. For anything it does not know, use one of these.",
    CONTACT_HINT: "Email and phone are drawn as images so harvesters cannot read them. Click to reveal and copy.",
    CONTACT_NOSCRIPT:
      "JavaScript is off, so the email and phone (rendered as images) are hidden. Use the LinkedIn link above.",
    CONTACT_PHONE_LABEL: "phone",
    CONTACT_BASED_LABEL: "based",
    CONTACT_FALLBACK_EMAIL: "email",
    CONTACT_FALLBACK_PHONE: "phone",
    CONTACT_EMAIL_ARIA: "Reveal email address",
    CONTACT_PHONE_ARIA: "Reveal phone number",

    /* retrieval chunk labels and text (generated corpus) */
    CHUNK_WHO: "Who he is",
    CHUNK_SUMMARY: "Summary",
    CHUNK_LANGUAGES: "Languages",
    CHUNK_SKILLS: "Stack",
    CHUNK_CONTACT: "Contact",
    IDENTITY_TEXT:
      "Shengjie YU is a {role} focused on APIs and platforms. He lives in {location} and works at {org} as a {role} in Trust & Safety. He holds an MSc in Computer Science from SUPINFO.",
    IDENTITY_KEYWORDS: "who is name introduce shengjie yu profile background engineer",
    SUMMARY_KEYWORDS: "summary overview introduction pitch about background",
    LANGUAGES_KEYWORDS:
      "language languages french english mandarin chinese speak spoken fluent native bilingual trilingual",
    SKILLS_KEYWORDS:
      "skills stack tech technologies tools languages frameworks python fastapi mysql redis rabbitmq nsq datadog docker kubernetes helm jenkins git elasticsearch react typescript go php symfony csharp dotnet angular",
    EDUCATION_KEYWORDS:
      "education degree diploma school university study studied supinfo master bachelor msc bsc computer science software engineering tours tianjin china",
    CONTACT_TEXT:
      "Contact: the contact block at the bottom of this page shows his email and phone as images you click to reveal, alongside his LinkedIn and GitHub profiles. Based in {location}.",
    CONTACT_KEYWORDS: "contact email mail phone call write reveal linkedin github profile url address",

    /* footer / dialog */
    FOOT_META:
      'Built with <a href="https://webllm.mlc.ai/docs/" rel="noopener">WebLLM</a> by MLC. Facts and prose are mine; the retrieval corpus is generated from <code>{{PROFILE_FILE}}</code>.',
    NOSCRIPT:
      'This page is a chat that runs a language model in your browser, so it needs JavaScript. The CV itself is plain HTML: <a href="{{CV_HREF}}">open it here</a>.',
    DIALOG_H: "Choose a model",
    DIALOG_LEAD: "Weights download once, in this browser, then never again. Sizes are the real download size.",
    DIALOG_CLOSE: "Close",
    DIALOG_FORGET: "Delete downloaded weights",
    DIALOG_HINT_DEFAULT: "Pick one. The first load downloads weights; later visits reuse the cache.",

    /* CV */
    CV_DOC_TITLE: "Shengjie YU — CV",
    CV_PRINT: "Print / Save as PDF",
    CV_BACK: "← Back to the interactive version",
    CV_SUMMARY: "Summary",
    CV_EXPERIENCE: "Experience",
    CV_SKILLS: "Skills",
    CV_EDUCATION: "Education",
    CV_LANGUAGES: "Languages",
    CV_INTERACTIVE: "Interactive version:",
    CV_PRINT_HINT: "Print to PDF with Ctrl/Cmd + P",

    /* runtime strings (window.KB.ui) */
    STATUS_LOADING: "loading {model}",
    STATUS_LOADING_PCT: "loading {pct}%",
    STATUS_READY: "ready · {model}",
    STATUS_WRITING: "writing…",
    STATUS_WRITING_SECS: "writing… {secs}s",
    STATUS_COMPILING: "compiling shaders",
    STATUS_LOAD_FAILED: "load failed",
    STATUS_MODEL_STOPPED: "model stopped",
    PROGRESS_DOWNLOADING: "Downloading weights…",
    WARMUP_PROGRESS: "Compiling shaders for your GPU — one time per visit, usually 20–40 s…",
    MODEL_HINT_LOADED: "{model} is loaded. Weights are cached in this browser.",
    MODEL_HINT_DELETED: "Weights deleted. The next load downloads them again.",
    MODEL_HINT_UNLOADING: "Removing cached weights…",
    MODEL_HINT_DELETE_FAILED: "Could not delete the cache: {error}",
    MODEL_DEFAULT_FLAG: "default",
    GPU_NO_WEBGPU:
      "No WebGPU in this browser — the model cannot run. Retrieval still works and answers with exact passages.",
    GPU_NO_ADAPTER:
      "WebGPU is present but no GPU adapter was granted. The model may fail to load; try another browser or machine.",
    GPU_READY: "WebGPU ready",
    GPU_MODELS: "models",
    GPU_CACHED: "weights cached after first download",
    GPU_ERROR: "WebGPU could not be initialised ({error}).",
    NOTE_WORKER_FALLBACK:
      "Module workers are unavailable, so the model is running on the main thread. It works, but writing may feel less smooth.",
    NOTE_RESTORED: "Transcript restored from this tab. The model is not loaded yet — ask again to bring it back.",
    NOTE_LOAD_FAILED:
      "The model could not load: {error}. Retrieval still works — every answer will be an exact excerpt.",
    NOTE_EMPTY: "The model returned nothing. Try a shorter question, or switch model.",
    NOTE_GEN_FAILED: "Generation failed: {error}. The passages above still stand on their own.",
    NOTE_GEN_STOPPED: "Generation stopped early: {error}.",
    SMALLTALK_GREETING:
      "Hello. I'm {short}'s dossier — a CV you can question. Ask what he owns at {org}, which stack he reaches for, or what came before.",
    SMALLTALK_THANKS: "Anytime. If you want the conversation that actually matters, {fallback} reaches him.",
    SMALLTALK_META:
      "I'm a small language model running in your browser, reading {count} about {name}. Retrieval picks up to six passages per question; the model is only allowed to answer from them. Nothing is sent to a server.",
    SMALLTALK_BYE: "Goodbye. The dossier is always here, and so is {fallback}.",
    WEAK_REPLY:
      "That one isn't in the dossier. I only answer from what is written here: his career, the {org} Trust & Safety platform, earlier roles, education, skills, languages and contact details. For anything else, {fallback} is the honest answer.",
    RETRIEVAL_NOTE_PRE: "Exact passage, no model involved. ",
    RETRIEVAL_NOTE_LINK: "Load a model",
    RETRIEVAL_NOTE_POST: " for a written answer.",
    EVIDENCE_META_ONE: "1 passage · {ms} ms",
    EVIDENCE_META_MANY: "{count} passages · {ms} ms",
    EVIDENCE_HINT: "click to read it in the dossier",
    TRACE_SUMMARY: "what the model saw",
    TRACE_HEADER: "retrieval: {count} · {ms} ms · BM25F",
    TRACE_QUERY: "query terms:",
    PASSAGE_ONE: "passage",
    PASSAGE_MANY: "passages",
    ROLE_YOU: "you",
    ROLE_DOSSIER: "dossier",
    ROLE_NOTICE: "notice",
    ROLE_PROBLEM: "problem",
    ANSWER_LANGUAGE_RULE: "Answer in the visitor's language.",
  },

  fr: {
    LEVELS: {
      expert: "expert",
      strong: "solide",
      working: "connaissance pratique",
      reading: "niveau lecture",
      legacy: "hérité",
    },
    LEVEL_UNTIL: "dernière utilisation en {year}",

    SKIP: "Aller au chat",
    NAV_ARIA: "Sections",
    NAV_CHAT: "Chat",
    NAV_HOW: "Comment ça marche",
    NAV_EXPERIENCE: "Expérience",
    NAV_CONTACT: "Contact",
    NAV_CV: "CV",
    ALT_HREFLANG: "en",
    ALT_LABEL: "EN",
    ALT_TITLE: "English version",
    ALT_URL: "../index.html",
    ALT_CV_URL: "../cv.html",
    OG_LOCALE: "fr_FR",
    OG_ALT_LOCALE: "en_GB",

    HERO_CTA: "Interroger le dossier",
    PORTRAIT_ALT: "Portrait de {name}",
    CARD_CURRENTLY: "Actuellement",
    CARD_BASED: "Basé à",
    CARD_LANGUAGES: "Langues",

    CONSOLE_H: "Interroger le dossier",
    CONSOLE_NOTE:
      "La récupération répond instantanément. Le modèle est optionnel : il se télécharge une fois, puis tourne sur votre GPU.",
    CONSOLE_BRAND: "Console de revue",
    CONSOLE_STATUS_IDLE: "récupération seule",
    MODEL_BTN: "Modèle",
    PROGRESS_ARIA: "Chargement du modèle",
    PROGRESS_START: "Démarrage…",
    ENV_WARNING:
      "<strong>Ce navigateur n'a pas WebGPU.</strong> Le modèle de langage ne peut pas y tourner. La récupération fonctionne : chaque question reçoit un passage exact du dossier. Chrome, Edge ou Safari 26+ donneront la version conversationnelle.",
    STARTER_LINE: "Essayez-en une, ou écrivez la vôtre.",
    STARTER_HINT:
      'La récupération répond immédiatement, sans téléchargement. <button type="button" class="linkish" data-open-model="true">Charger le modèle IA</button> — {{DEFAULT_MODEL_MB}} Mo, une fois — pour une réponse rédigée.',
    COMPOSER_LABEL: "Votre question",
    COMPOSER_PLACEHOLDER: "Posez une question sur son travail, sa stack ou son parcours…",
    COMPOSER_PLACEHOLDER_SHORT: "Posez votre question…",
    BTN_CLEAR: "Recommencer",
    BTN_SEND: "Demander",
    BTN_STOP: "Arrêter",
    FOOT_NOTE: "{{CHUNK_COUNT}} passages · rien ne quitte cet onglet",
    FOOT_HOW: "comment ça marche",

    HOW_H: "Comment ça marche",
    HOW_NOTE: "Une vraie boucle RAG — petite exprès, et inspectable.",
    STEP1_TITLE: "Récupérer",
    STEP1_TEXT:
      "Votre question est normalisée, élargie avec quelques synonymes, puis comparée à {{CHUNK_COUNT}} passages écrits à la main via BM25. Environ une milliseconde, dans cet onglet, sans appel d'embedding.",
    STEP1_META: "BM25F · ~1 ms · sans réseau",
    STEP2_TITLE: "Ancrer",
    STEP2_TEXT:
      "Les passages récupérés — jusqu'à six — deviennent tout l'univers du modèle. Il doit répondre uniquement à partir d'eux, citer les chiffres exactement, et dire clairement quand le dossier ne sait pas.",
    STEP2_META: "6 passages · chemin de refus",
    STEP3_TITLE: "Générer",
    STEP3_TEXT:
      '{{DEFAULT_MODEL}} tourne localement via <a href="https://webllm.mlc.ai/docs/" rel="noopener">WebLLM</a> sur WebGPU. {{DEFAULT_MODEL_MB}} Mo de poids, téléchargés une fois depuis Hugging Face et mis en cache par votre navigateur.',
    STEP3_META: "WebGPU · local",
    AUDIT_TITLE: "Chaque réponse est auditable",
    AUDIT_TEXT:
      "Les réponses arrivent avec les passages qui les ont produites. Cliquez sur une citation pour aller à cette ligne du dossier ; ouvrez <em>ce que le modèle a vu</em> pour lire le contexte exact, avec les scores de récupération. Rien ici ne vous demande de croire une boîte noire — c'est justement l'objet du métier décrit.",
    AUDIT_PRIVACY:
      "Pas de clé API, pas de serveur, pas d'analytics, pas de cookies. Les seules requêtes réseau sont le runtime WebLLM et les poids du modèle.",

    DOSSIER_H: "Le dossier",
    DOSSIER_NOTE: 'Les mêmes faits que le chat récupère. Imprimable en <a href="{{CV_HREF}}">CV propre</a>.',
    DS_PROFILE: "Profil",
    DS_PROFILE_NOTE:
      "13 ans, un fil conducteur : des APIs et des plateformes internes dans lesquelles les gens travaillent vraiment.",
    DS_EXPERIENCE: "Expérience",
    DS_EXPERIENCE_NOTE: "Les plus récentes d'abord. Chaque carte est aussi un passage que le chat peut citer.",
    DS_SKILLS: "Compétences",
    DS_SKILLS_NOTE:
      "La profondeur est honnête : expert, solide, connaissance pratique, niveau lecture — ou hérité, pour ce qui n'a pas été touché depuis dix ans.",
    DS_EDUCATION: "Formation",
    DS_LANGUAGES: "Langues",
    DS_PRINCIPLES: "Comment je travaille",
    DS_PRINCIPLES_NOTE: "Quatre habitudes que l'on retrouve dans le travail ci-dessus.",
    DS_CONTACT: "Contact",
    DS_CONTACT_NOTE: "Le chat n'inventera pas de réponse. Pour ce qu'il ne sait pas, utilisez l'un de ces moyens.",
    CONTACT_HINT:
      "L'e-mail et le téléphone sont dessinés en images pour que les robots ne puissent pas les lire. Cliquez pour révéler et copier.",
    CONTACT_NOSCRIPT:
      "JavaScript est désactivé : l'e-mail et le téléphone (rendus en images) sont masqués. Utilisez le lien LinkedIn ci-dessus.",
    CONTACT_PHONE_LABEL: "téléphone",
    CONTACT_BASED_LABEL: "basé à",
    CONTACT_FALLBACK_EMAIL: "e-mail",
    CONTACT_FALLBACK_PHONE: "téléphone",
    CONTACT_EMAIL_ARIA: "Révéler l'adresse e-mail",
    CONTACT_PHONE_ARIA: "Révéler le numéro de téléphone",

    CHUNK_WHO: "Qui il est",
    CHUNK_SUMMARY: "Résumé",
    CHUNK_LANGUAGES: "Langues",
    CHUNK_SKILLS: "Stack",
    CHUNK_CONTACT: "Contact",
    IDENTITY_TEXT:
      "Shengjie YU est {role}, spécialisé dans les APIs et les plateformes. Il vit à {location} et travaille chez {org} comme {role} en Trust & Safety. Il est diplômé d'un master en informatique de SUPINFO.",
    IDENTITY_KEYWORDS: "qui est nom présenter shengjie yu profil parcours ingénieur backend",
    SUMMARY_KEYWORDS: "résumé synthèse présentation profil parcours",
    LANGUAGES_KEYWORDS:
      "langue langues français anglais mandarin chinois parler couramment maternelle bilingue",
    SKILLS_KEYWORDS:
      "compétences stack technologies outils langages frameworks python fastapi mysql redis rabbitmq nsq datadog docker kubernetes helm jenkins git elasticsearch react typescript go php symfony csharp dotnet angular",
    EDUCATION_KEYWORDS:
      "formation diplôme école université études supinfo master licence bac informatique génie logiciel tours tianjin chine",
    CONTACT_TEXT:
      "Contact : le bloc de contact en bas de cette page montre son e-mail et son téléphone sous forme d'images à cliquer pour les révéler, à côté de ses profils LinkedIn et GitHub. Basé à {location}.",
    CONTACT_KEYWORDS: "contact e-mail email téléphone appeler écrire révéler linkedin github profil adresse",

    FOOT_META:
      'Construit avec <a href="https://webllm.mlc.ai/docs/" rel="noopener">WebLLM</a> par MLC. Les faits et les textes sont les miens ; le corpus de récupération est généré depuis <code>{{PROFILE_FILE}}</code>.',
    NOSCRIPT:
      'Cette page est un chat qui fait tourner un modèle de langage dans votre navigateur : elle a besoin de JavaScript. Le CV, lui, est du HTML simple : <a href="{{CV_HREF}}">ouvrez-le ici</a>.',
    DIALOG_H: "Choisir un modèle",
    DIALOG_LEAD:
      "Les poids se téléchargent une fois, dans ce navigateur, puis jamais plus. Les tailles sont les tailles de téléchargement réelles.",
    DIALOG_CLOSE: "Fermer",
    DIALOG_FORGET: "Supprimer les poids téléchargés",
    DIALOG_HINT_DEFAULT:
      "Choisissez un modèle. Le premier chargement télécharge les poids ; les visites suivantes réutilisent le cache.",

    CV_DOC_TITLE: "Shengjie YU — CV",
    CV_PRINT: "Imprimer / PDF",
    CV_BACK: "← Retour à la version interactive",
    CV_SUMMARY: "Résumé",
    CV_EXPERIENCE: "Expérience",
    CV_SKILLS: "Compétences",
    CV_EDUCATION: "Formation",
    CV_LANGUAGES: "Langues",
    CV_INTERACTIVE: "Version interactive :",
    CV_PRINT_HINT: "Imprimer en PDF avec Ctrl/Cmd + P",

    STATUS_LOADING: "chargement {model}",
    STATUS_LOADING_PCT: "chargement {pct} %",
    STATUS_READY: "prêt · {model}",
    STATUS_WRITING: "écriture…",
    STATUS_WRITING_SECS: "écriture… {secs} s",
    STATUS_COMPILING: "compilation des shaders",
    STATUS_LOAD_FAILED: "échec du chargement",
    STATUS_MODEL_STOPPED: "modèle arrêté",
    PROGRESS_DOWNLOADING: "Téléchargement des poids…",
    WARMUP_PROGRESS:
      "Compilation des shaders pour votre GPU — une seule fois par visite, généralement 20 à 40 s…",
    MODEL_HINT_LOADED: "{model} est chargé. Les poids sont en cache dans ce navigateur.",
    MODEL_HINT_DELETED: "Poids supprimés. Le prochain chargement les téléchargera à nouveau.",
    MODEL_HINT_UNLOADING: "Suppression des poids en cache…",
    MODEL_HINT_DELETE_FAILED: "Impossible de supprimer le cache : {error}",
    MODEL_DEFAULT_FLAG: "par défaut",
    GPU_NO_WEBGPU:
      "WebGPU indisponible dans ce navigateur — le modèle ne peut pas tourner. La récupération fonctionne toujours et répond avec des passages exacts.",
    GPU_NO_ADAPTER:
      "WebGPU est présent mais aucun adaptateur GPU n'a été accordé. Le modèle risque de ne pas se charger ; essayez un autre navigateur ou une autre machine.",
    GPU_READY: "WebGPU prêt",
    GPU_MODELS: "modèles",
    GPU_CACHED: "poids mis en cache après le premier téléchargement",
    GPU_ERROR: "WebGPU n'a pas pu être initialisé ({error}).",
    NOTE_WORKER_FALLBACK:
      "Les module workers ne sont pas disponibles : le modèle tourne sur le thread principal. Cela fonctionne, mais l'écriture peut être moins fluide.",
    NOTE_RESTORED:
      "Conversation restaurée depuis cet onglet. Le modèle n'est pas encore chargé — reposez une question pour le relancer.",
    NOTE_LOAD_FAILED:
      "Le modèle n'a pas pu se charger : {error}. La récupération fonctionne toujours — chaque réponse sera un extrait exact.",
    NOTE_EMPTY: "Le modèle n'a rien renvoyé. Essayez une question plus courte, ou changez de modèle.",
    NOTE_GEN_FAILED: "La génération a échoué : {error}. Les passages ci-dessus restent valables.",
    NOTE_GEN_STOPPED: "La génération s'est arrêtée plus tôt : {error}.",
    SMALLTALK_GREETING:
      "Bonjour. Je suis le dossier de {short} — un CV que vous pouvez interroger. Demandez ce qu'il possède chez {org}, quelle stack il utilise, ou ce qu'il faisait avant.",
    SMALLTALK_THANKS: "Avec plaisir. Pour la conversation qui compte vraiment, {fallback} le joint.",
    SMALLTALK_META:
      "Je suis un petit modèle de langage qui tourne dans votre navigateur, sur {count} à propos de {name}. La récupération choisit jusqu'à six passages par question ; le modèle n'a le droit de répondre qu'à partir d'eux. Rien n'est envoyé à un serveur.",
    SMALLTALK_BYE: "Au revoir. Le dossier reste là, et {fallback} aussi.",
    WEAK_REPLY:
      "Ce n'est pas dans le dossier. Je ne réponds qu'à partir de ce qui est écrit ici : son parcours, la plateforme Trust & Safety de {org}, ses postes précédents, sa formation, ses compétences, ses langues et ses coordonnées. Pour le reste, {fallback} est la réponse honnête.",
    RETRIEVAL_NOTE_PRE: "Passage exact, sans modèle. ",
    RETRIEVAL_NOTE_LINK: "Charger un modèle",
    RETRIEVAL_NOTE_POST: " pour une réponse rédigée.",
    EVIDENCE_META_ONE: "1 passage · {ms} ms",
    EVIDENCE_META_MANY: "{count} passages · {ms} ms",
    EVIDENCE_HINT: "cliquez pour le lire dans le dossier",
    TRACE_SUMMARY: "ce que le modèle a vu",
    TRACE_HEADER: "récupération : {count} · {ms} ms · BM25F",
    TRACE_QUERY: "termes de la requête :",
    PASSAGE_ONE: "passage",
    PASSAGE_MANY: "passages",
    ROLE_YOU: "vous",
    ROLE_DOSSIER: "dossier",
    ROLE_NOTICE: "avis",
    ROLE_PROBLEM: "problème",
    ANSWER_LANGUAGE_RULE:
      "Répondez en français par défaut ; si le visiteur écrit en anglais, répondez en anglais.",
  },
};

export default ui;
