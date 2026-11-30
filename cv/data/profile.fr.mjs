/**
 * Version française du dossier. Même structure que data/profile.mjs.
 *
 * Les identifiants (`id`) des expériences et des projets sont identiques à la
 * version anglaise : les ancres de la page, les preuves affichées dans le chat
 * et les liens profonds restent donc les mêmes dans les deux langues.
 *
 * Les faits ont été transcrits du CV statique d'origine (cv-backend.html,
 * supprimé du dépôt) ; seuls les textes sont traduits.
 */

export const profile = {
  lang: "fr",

  site: {
    lang: "fr",
    title: "Shengjie YU — Ingénieur backend senior, Trust & Safety",
    description:
      "Shengjie YU, ingénieur backend senior — APIs et plateformes en Python. La plateforme de décision Trust & Safety de Dailymotion. Interrogez le dossier : un petit modèle tourne dans votre navigateur.",
    url: "https://shengjie.github.io/cv/?lang=fr",
  },

  person: {
    name: "Shengjie YU",
    short: "Shengjie",
    role: "Ingénieur backend senior",
    focus: "APIs & plateformes",
    org: "Dailymotion",
    discipline: "Trust & Safety",
    location: "Antony (92), France",
    email: "shengjie.yu89@gmail.com",
    phone: "07 80 01 42 89",
    photo: "assets/img/photo.png",
    links: [
      { label: "LinkedIn", href: "https://www.linkedin.com/in/shengjieyu/", handle: "in/shengjieyu" },
      { label: "GitHub", href: "https://github.com/shengjie/", handle: "github.com/shengjie" },
    ],
  },

  hero: {
    kicker: "Dossier — sujet S.Y.",
    statement: "Je construis les systèmes qui décident de ce qui reste en ligne.",
    paragraph:
      "Depuis 2020, je suis responsable de bout en bout de la plateforme de décision Trust & Safety de Dailymotion : l'API, le modèle de domaine, les sanctions, les recours, et la piste d'audit qui rend chaque action irréversible défendable.",
    secondary:
      "Treize ans de backend en Python, avant cela PHP et Symfony, encore avant .NET. Cette page est un CV que vous pouvez interroger : un petit modèle tourne sur votre GPU, lit quelques passages et répond uniquement à partir d'eux.",
    stats: [
      { value: "13", unit: "ans", label: "backend & plateformes" },
      { value: "70", unit: "req/s", label: "pic de l'API de décision" },
      { value: "848", unit: "événements/s", label: "pic du bus d'événements" },
      { value: "186", unit: "événements/s", label: "moyenne du bus d'événements" },
    ],
  },

  summary:
    "Ingénieur backend avec treize ans d'expérience dans la construction d'APIs produit et de plateformes internes en Python. Chez Dailymotion, je suis responsable de bout en bout de la plateforme de décision Trust & Safety — API, modèle de domaine, sanctions, recours, notifications et politique de strikes — ainsi que de ses outils back-office et d'un circuit d'automatisation Gemini/Vertex AI. Je tiens aux contrats propres, à l'auditabilité et à rendre les autres équipes plus rapides.",

  principles: [
    {
      title: "L'auditabilité est une fonctionnalité",
      text:
        "Chaque action irréversible sur la plateforme de décision laisse une trace. Si une sanction ne peut pas être expliquée six mois plus tard, c'est qu'elle n'a pas été bien conçue.",
    },
    {
      title: "Idempotent par construction",
      text:
        "Les retries et les échecs partiels sont la norme, pas l'exception. L'exécution des sanctions, les retraits en masse et le backlog de modération sont conçus pour être rejoués sans risque.",
    },
    {
      title: "Un seul auteur, beaucoup de lecteurs",
      text:
        "Le service de décision est le seul à exécuter une sanction. Un modèle peut proposer un verdict ; il ne peut jamais effectuer le retrait lui-même.",
    },
    {
      title: "Rendre la prochaine équipe plus rapide",
      text:
        "Des contrats propres, des outils que l'équipe de modération utilise vraiment, des chiffres de transparence reproductibles à la demande. Une plateforme est un service rendu au travail des autres.",
    },
  ],

  languages: [
    { name: "Français", level: "Courant" },
    { name: "Anglais", level: "Courant" },
    { name: "Mandarin", level: "Langue maternelle" },
  ],

  skills: [
    {
      group: "Langages & frameworks",
      items: [
        { name: "Python 3.12", level: "expert" },
        { name: "FastAPI", level: "strong" },
        { name: "REST / JSON-RPC", level: "strong" },
        { name: "PHP 7 / Symfony", level: "strong" },
        { name: "TypeScript", level: "working" },
        { name: "Go", level: "reading" },
      ],
    },
    {
      group: "Données & messagerie",
      items: [
        { name: "MySQL", level: "strong" },
        { name: "MariaDB", level: "strong" },
        { name: "Redis", level: "strong" },
        { name: "RabbitMQ", level: "strong" },
        { name: "NSQ", level: "working" },
        { name: "Elasticsearch", level: "working" },
      ],
    },
    {
      group: "Plateforme & delivery",
      items: [
        { name: "Docker", level: "strong" },
        { name: "Kubernetes", level: "strong" },
        { name: "Helm", level: "strong" },
        { name: "Jenkins", level: "strong" },
        { name: "Datadog", level: "strong" },
        { name: "Git", level: "strong" },
      ],
    },
    {
      group: "IA & front-end",
      items: [
        { name: "Vertex AI / Gemini", level: "working" },
        { name: "Contrats JSON Schema", level: "working" },
        { name: "React", level: "working" },
      ],
    },
    {
      group: "Hérité",
      items: [
        { name: "C# / .NET", level: "legacy", usedUntil: "2014" },
        { name: "AngularJS", level: "legacy", usedUntil: "2015" },
      ],
    },
  ],

  experience: [
    {
      id: "dailymotion",
      company: "Dailymotion",
      place: "Paris",
      from: "02/2020",
      to: "present",
      period: "2020 — aujourd'hui",
      title: "Ingénieur backend senior — Trust & Safety",
      intro:
        "Responsable de la plateforme de décision : l'API et le modèle de domaine derrière les décisions de contenu et de compte, le back-office dans lequel travaille l'équipe de modération, et le circuit d'automatisation Gemini.",
      projects: [
        {
          id: "decision-platform",
          title: "Plateforme de décision — API et modèle de domaine",
          bullets: [
            "Conception de l'API et du modèle de domaine derrière les décisions de contenu et de compte : stockage des décisions, exécution des sanctions, recours, notifications et politique de strikes.",
            "Modélisation du cycle de vie des sanctions comme une machine à états, pour que recours, notifications et ré-exécution restent cohérents malgré les retries et les échecs partiels.",
            "API de décision culminant à 70 req/s ; exécution idempotente avec une piste d'audit sur chaque action irréversible.",
          ],
          tech: ["Python 3.12", "FastAPI", "JSON-RPC", "MySQL", "Redis"],
          tags: ["trust-safety", "api", "domain-model", "architecture", "appeals", "sanctions"],
          keywords:
            "plateforme décision machine à états sanction recours strikes idempotent piste audit API conception latence débit",
        },
        {
          id: "back-office",
          title: "Back-office de modération",
          bullets: [
            "Construction des outils utilisés tous les jours par l'équipe de modération : console, backlog, retrait en masse, gestion des listes de blocage et rapport de transparence.",
            "Opérations en masse conçues comme un fan-out idempotent avec reprise sur échec partiel et suivi de progression ; chiffres de transparence reproductibles à la demande.",
            "Travail direct avec les opérations de modération et les responsables de politique pour transformer les règles en décisions exécutables.",
          ],
          tech: ["Python", "FastAPI", "MySQL", "Redis", "NSQ", "RabbitMQ"],
          tags: ["trust-safety", "back-office", "moderation", "operations", "transparency", "bulk-operations"],
          keywords:
            "console modération backlog retrait masse listes blocage rapport transparence responsables politique opérations fan-out échec partiel",
        },
        {
          id: "gemini-automation",
          title: "Automatisation par modèle — Gemini / Vertex AI",
          bullets: [
            "Construction du circuit d'automatisation : prompt, contenu et schéma JSON envoyés à Gemini via Vertex AI ; le verdict structuré est validé avant toute décision automatisée.",
            "Le service de décision reste le seul à écrire les sanctions, afin qu'une réponse de modèle échouée ou malformée ne puisse jamais déclencher une action.",
          ],
          tech: ["Python", "Vertex AI", "Gemini", "JSON Schema"],
          tags: ["ai", "llm", "gemini", "vertex-ai", "automation", "trust-safety", "guardrails"],
          keywords:
            "IA LLM modèle automatisation Gemini Vertex AI prompt schéma JSON validation verdict structuré garde-fous automatisation sûre",
        },
        {
          id: "platform-data",
          title: "Plateforme, données et expérience développeur",
          bullets: [
            "Construction du consommateur binlog qui garde le backlog de modération humaine synchronisé (186 événements/s en moyenne, pic à 848/s), avec replay et reprise sur échec partiel.",
            "Instrumentation des services avec Datadog ; livraison via Jenkins CI et des environnements Kubernetes basés sur Helm ; introduction du développement piloté par les specs avec des AI pair programmers.",
          ],
          tech: ["Datadog", "Jenkins", "Kubernetes", "Helm", "Docker"],
          tags: ["platform", "data", "observability", "ci-cd", "kubernetes", "developer-experience", "binlog"],
          keywords:
            "binlog synchronisation replay observabilité Datadog supervision CI Jenkins Helm Kubernetes Docker expérience développeur specs",
        },
      ],
    },
    {
      id: "agriconomie",
      company: "Agriconomie",
      place: "Ivry-sur-Seine",
      from: "10/2015",
      to: "02/2020",
      period: "2015 — 2020",
      title: "Chef de projet technique",
      intro: "Direction des plateformes marketplace et back-office jusqu'à un lancement international.",
      projects: [
        {
          id: "marketplace",
          title: "Marketplace et back-office",
          bullets: [
            "Direction des plateformes marketplace et back-office : recherche Elasticsearch, cache ESI/applicatif, PIM et gestion des commandes, API REST ; lancement international.",
          ],
          tech: ["PHP 7", "Symfony", "MariaDB", "Elasticsearch", "Redis", "RabbitMQ", "React"],
          tags: ["marketplace", "ecommerce", "search", "caching", "pim", "project-lead", "international"],
          keywords:
            "marketplace e-commerce boutique back-office recherche Elasticsearch cache ESI PIM gestion commandes API REST lancement international Symfony PHP",
        },
      ],
    },
    {
      id: "ilona",
      company: "Ilona Services",
      place: "Neuilly-sur-Seine",
      from: "04/2014",
      to: "09/2015",
      period: "2014 — 2015",
      title: "Chef de projet logiciel",
      intro: "Applications web et mobiles hybrides, du schéma à la mise en production.",
      projects: [
        {
          id: "web-mobile",
          title: "Applications web et mobiles full-stack",
          bullets: [
            "Conception et développement d'une application web full-stack et d'une application mobile hybride avec son API REST.",
          ],
          tech: ["Symfony", "MySQL", "AngularJS", "Cordova", "Node.js"],
          tags: ["fullstack", "mobile", "frontend", "angular", "rest-api", "project-lead"],
          keywords:
            "full-stack application web mobile hybride Cordova AngularJS Symfony API REST Node.js chef de projet",
        },
      ],
    },
    {
      id: "easimex",
      company: "Easimex",
      place: "Orsay",
      from: "02/2013",
      to: "02/2014",
      period: "2013 — 2014",
      title: "Ingénieur logiciel",
      intro: "Logiciels métier en .NET : services REST et un outil de devis Windows.",
      projects: [
        {
          id: "dotnet",
          title: "Applications métier .NET",
          bullets: [
            "Développement d'applications web WCF REST et d'un outil de devis Windows.",
          ],
          tech: ["C#", "WCF REST", "Entity Framework", "WPF"],
          tags: ["dotnet", "csharp", "wpf", "desktop", "rest-api"],
          keywords: "C# .NET WCF REST services web outil devis Windows desktop WPF Entity Framework",
        },
      ],
    },
  ],

  education: [
    {
      id: "msc",
      from: "2011",
      to: "2013",
      period: "2011 — 2013",
      degree: "Master en informatique",
      school: "SUPINFO",
      place: "Tours, France",
      detail: "Diplôme de master en informatique et systèmes d'information (Bac+5).",
    },
    {
      id: "bsc",
      from: "2007",
      to: "2011",
      period: "2007 — 2011",
      degree: "Licence en génie logiciel",
      school: "SUPINFO",
      place: "Tianjin, Chine",
      detail: "Licence internationale en génie logiciel.",
    },
  ],

  prompts: [
    "Que possède Shengjie chez Dailymotion, au juste ?",
    "Comment empêcher un mauvais verdict de modèle de retirer une vidéo ?",
    "Qu'a-t-il fait avant Dailymotion ?",
    "Quelle stack utilise-t-il ?",
    "Pourquoi devrait-on l'embaucher ?",
  ],

  extras: [
    {
      id: "why-hire",
      section: "profile",
      title: "Ce qu'il apporte",
      anchor: "summary",
      text:
        "Le pitch, dans ses propres mots : treize ans à construire des APIs produit et des plateformes internes en Python, et la responsabilité de bout en bout d'une plateforme Trust & Safety chez Dailymotion — API, modèle de domaine, sanctions, recours, notifications, politique de strikes, outils back-office et un circuit d'automatisation Gemini. Il tient aux contrats propres, à l'auditabilité et à rendre les autres équipes plus rapides.",
      tags: ["why", "hire", "strength", "fit", "value", "profile"],
      keywords: "pourquoi embaucher atouts forces profil senior pitch",
    },
    {
      id: "career-arc",
      section: "experience",
      title: "Parcours",
      anchor: "experience",
      text:
        "Ingénieur logiciel chez Easimex (2013–2014, .NET et WCF REST), puis chef de projet logiciel chez Ilona Services (2014–2015, web full-stack et mobile hybride), chef de projet technique chez Agriconomie (2015–2020, marketplace et back-office en PHP/Symfony), et depuis 2020 ingénieur backend senior en Trust & Safety chez Dailymotion (Python/FastAPI).",
      tags: ["career", "timeline", "history", "path", "experience", "overview"],
      keywords: "parcours carrière historique avant entreprises précédentes chronologie",
    },
    {
      id: "ai-work",
      section: "experience",
      title: "Travaux IA",
      anchor: "role-dailymotion-gemini-automation",
      text:
        "Chez Dailymotion, Shengjie a construit le circuit d'automatisation Gemini / Vertex AI pour la modération : le prompt, le contenu et le schéma JSON partent vers Gemini, et le verdict structuré est validé avant toute décision automatisée. Le service de décision reste le seul à écrire les sanctions. Il a aussi introduit le développement piloté par les specs avec des AI pair programmers.",
      tags: ["ai", "llm", "gemini", "automation", "ml", "model"],
      keywords: "IA intelligence artificielle LLM Gemini Vertex prompt automatisation pair programming modèle",
    },
    {
      id: "leadership",
      section: "experience",
      title: "Encadrement",
      anchor: "role-agriconomie",
      text:
        "Chef de projet technique chez Agriconomie (2015–2020), où il a dirigé les plateformes marketplace et back-office ; chef de projet logiciel chez Ilona Services (2014–2015). Chez Dailymotion, il travaille directement avec les opérations de modération et les responsables de politique pour transformer les règles en décisions exécutables, et a introduit le développement piloté par les specs avec des AI pair programmers.",
      tags: ["leadership", "lead", "management", "team", "senior", "collaboration"],
      keywords: "encadrement management équipe chef de projet lead responsabilité collaboration",
    },
    {
      id: "frontend",
      section: "skills",
      title: "Exposition front-end",
      anchor: "skills",
      text:
        "React et TypeScript à un niveau pratique, AngularJS et Cordova pour une application mobile hybride chez Ilona Services, React sur la marketplace Agriconomie. Son centre de gravité reste les APIs et les plateformes backend, pas les design systems ni les front-ends produit.",
      tags: ["frontend", "react", "typescript", "angular", "ui", "mobile"],
      keywords: "front-end React TypeScript AngularJS Cordova mobile UI interface web",
    },
    {
      id: "numbers",
      section: "experience",
      title: "Chiffres du CV",
      anchor: "role-dailymotion-decision-platform",
      text:
        "L'API de décision culmine à 70 req/s ; le consommateur binlog garde le backlog de modération humaine synchronisé à 186 événements/s en moyenne et 848/s en pic ; treize ans d'expérience ; le cycle de vie des sanctions est modélisé comme une machine à états, avec une piste d'audit sur chaque action irréversible.",
      tags: ["scale", "performance", "latency", "throughput", "numbers", "metrics"],
      keywords: "échelle performance latence débit chiffres métriques trafic rapide",
    },
  ],

  boundaries: {
    covers: [
      "l'historique de carrière et les entreprises",
      "la plateforme Trust & Safety de Dailymotion",
      "les postes précédents, la formation, les compétences, les langues",
      "les coordonnées",
    ],
    missing: [
      "les attentes salariales ou l'historique de rémunération",
      "le préavis, les dates de démarrage, la disponibilité",
      "les projets de visa, de relocalisation ou de télétravail",
      "les loisirs, la vie personnelle, la famille",
      "les opinions sur d'anciens employeurs, collègues ou technologies",
      "les références et les contacts de référence",
    ],
    fallback: "le bloc de contact en bas de cette page",
  },
};

export default profile;
