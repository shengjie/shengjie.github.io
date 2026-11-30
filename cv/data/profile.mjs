/**
 * Single source of truth for the site.
 *
 * Everything the visitor reads and everything the chat model can retrieve is
 * generated from this file:
 *   - index.html  (dossier sections)
 *   - cv.html     (printable CV)
 *   - assets/kb.js (retrieval corpus fed to WebLLM)
 *
 * Facts below were originally transcribed from the old static CV
 * (cv-backend.html, since removed from the repo). `keywords` and `tags` exist
 * to make retrieval accurate — they are never shown as prose.
 *
 * To change what the chat knows: edit an entry here, then `npm run build`.
 */

export const profile = {
  lang: "en",

  site: {
    lang: "en",
    title: "Shengjie YU — Senior Backend Engineer, Trust & Safety",
    description:
      "Shengjie YU — Senior Backend Engineer building APIs and platforms in Python. The Trust & Safety decision platform at Dailymotion. Ask the dossier anything: a small language model runs in your browser.",
    url: "https://shengjie.github.io/cv/",
  },

  person: {
    name: "Shengjie YU",
    short: "Shengjie",
    role: "Senior Backend Engineer",
    focus: "APIs & Platforms",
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
    kicker: "Case file — subject S.Y.",
    statement: "I build the systems that decide what stays up.",
    paragraph:
      "Since 2020 I own Dailymotion's Trust & Safety decision platform end to end — the API, the domain model, the sanctions, the appeals, and the audit trail that makes every irreversible action defensible.",
    secondary:
      "Thirteen years of backend work in Python, before that PHP and Symfony, before that .NET. This page is a CV you can interrogate: a small model runs on your GPU, reads a handful of passages, and answers from them — nothing else.",
    stats: [
      { value: "13", unit: "yrs", label: "backend & platforms" },
      { value: "70", unit: "req/s", label: "decision API peak" },
      { value: "848", unit: "events/s", label: "event bus peak" },
      { value: "186", unit: "events/s", label: "event bus average" },
    ],
  },

  summary:
    "Backend engineer with 13 years of experience building product-facing APIs and internal platforms in Python. At Dailymotion I own the Trust & Safety decision platform end to end — API, domain model, sanctions, appeals, notifications and strike policy — plus its back-office tools and a Gemini/Vertex AI automation path. I care about clean contracts, auditability and making other teams faster.",

  principles: [
    {
      title: "Auditability is a feature",
      text:
        "Every irreversible action on the decision platform leaves an audit trail. If a sanction cannot be explained six months later, it was not designed properly.",
    },
    {
      title: "Idempotent by construction",
      text:
        "Retries and partial failures are the normal case, not the exception. Sanction execution, bulk removals and the moderation backlog are built to replay safely.",
    },
    {
      title: "One writer, many readers",
      text:
        "The decision service is the only thing that executes a sanction. A model can propose a verdict; it can never perform the removal itself.",
    },
    {
      title: "Make the next team faster",
      text:
        "Clean contracts, back-office tools the moderation team actually uses, transparency figures reproducible on demand. Platforms are a service to other people's work.",
    },
  ],

  languages: [
    { name: "French", level: "Fluent" },
    { name: "English", level: "Fluent" },
    { name: "Mandarin", level: "Native" },
  ],

  /**
   * `level: "legacy"` + `usedUntil` marks the pre-Agriconomie stack: C# / .NET
   * (Easimex, 2013–2014) and AngularJS (Ilona, 2014–2015). They stay visible in
   * a separate group so the current stack is not diluted. Drop the group
   * entirely if you would rather not advertise them at all.
   */
  skills: [
    {
      group: "Languages & frameworks",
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
      group: "Data & messaging",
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
      group: "Platform & delivery",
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
      group: "AI & front-end",
      items: [
        { name: "Vertex AI / Gemini", level: "working" },
        { name: "JSON schema contracts", level: "working" },
        { name: "React", level: "working" },
      ],
    },
    {
      group: "Legacy",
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
      period: "2020 — present",
      title: "Senior Backend Engineer — Trust & Safety",
      intro:
        "Owner of the decision platform: the API and domain model behind content and account decisions, the back office the moderation team works in, and the Gemini automation path.",
      projects: [
        {
          id: "decision-platform",
          title: "Decision platform — API and domain design",
          bullets: [
            "Designed the API and domain model behind content and account decisions: decision storage, sanction execution, appeals, notifications and strike policy.",
            "Modelled the sanction lifecycle as a state machine, so appeals, notifications and re-execution stay consistent under retries and partial failure.",
            "Decision API peaking at 70 req/s; idempotent execution with an audit trail on every irreversible action.",
          ],
          tech: ["Python 3.12", "FastAPI", "JSON-RPC", "MySQL", "Redis"],
          tags: ["trust-safety", "api", "domain-model", "architecture", "appeals", "sanctions"],
          keywords:
            "decision platform state machine sanction appeals strike policy idempotent audit trail JSON-RPC API design latency throughput rate limits",
        },
        {
          id: "back-office",
          title: "Moderation back office",
          bullets: [
            "Built the tools the moderation team works in every day: console, backlog, mass-removal, blocklist management and the transparency report.",
            "Bulk operations designed as idempotent fan-out with partial-failure recovery and progress reporting; transparency figures reproducible on demand.",
            "Worked directly with moderation operations and policy owners to turn rules into executable decisions.",
          ],
          tech: ["Python", "FastAPI", "MySQL", "Redis", "NSQ", "RabbitMQ"],
          tags: ["trust-safety", "back-office", "moderation", "operations", "transparency", "bulk-operations"],
          keywords:
            "moderation console backlog mass removal blocklist transparency report policy owners operations workflows bulk fan-out partial failure progress",
        },
        {
          id: "gemini-automation",
          title: "Model-backed automation — Gemini / Vertex AI",
          bullets: [
            "Built the automation path: prompt, content and JSON schema sent to Gemini through Vertex AI; the structured verdict is validated before any automated decision is taken.",
            "Kept the decision service as the single writer of sanctions, so a failed or malformed model response can never itself trigger an action.",
          ],
          tech: ["Python", "Vertex AI", "Gemini", "JSON schema"],
          tags: ["ai", "llm", "gemini", "vertex-ai", "automation", "trust-safety", "guardrails"],
          keywords:
            "LLM AI model automation Gemini Vertex AI prompt JSON schema validation structured verdict guardrails safe automation single writer",
        },
        {
          id: "platform-data",
          title: "Platform, data and developer experience",
          bullets: [
            "Built the binlog consumer that keeps the human moderation backlog in sync (186 events/s on average, 848/s at peak), with replay and partial-failure recovery.",
            "Instrumented services with Datadog; shipped through Jenkins CI and Helm-based Kubernetes environments; introduced spec-driven development with AI pair programmers.",
          ],
          tech: ["Datadog", "Jenkins", "Kubernetes", "Helm", "Docker"],
          tags: ["platform", "data", "observability", "ci-cd", "kubernetes", "developer-experience", "binlog"],
          keywords:
            "binlog consumer sync replay observability Datadog monitoring CI Jenkins Helm Kubernetes Docker developer experience spec-driven AI pair programmer",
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
      title: "Technical Project Lead",
      intro: "Led the marketplace and back-office platforms through an international launch.",
      projects: [
        {
          id: "marketplace",
          title: "Marketplace and back office",
          bullets: [
            "Led the marketplace and back-office platforms: Elasticsearch search, ESI/application caching, PIM and order management, REST API; international launch.",
          ],
          tech: ["PHP 7", "Symfony", "MariaDB", "Elasticsearch", "Redis", "RabbitMQ", "React"],
          tags: ["marketplace", "ecommerce", "search", "caching", "pim", "project-lead", "international"],
          keywords:
            "marketplace e-commerce shop back office search Elasticsearch caching ESI PIM product information management orders REST API international launch Symfony PHP",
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
      title: "Software Project Lead",
      intro: "Full-stack web and hybrid mobile applications, from schema to store.",
      projects: [
        {
          id: "web-mobile",
          title: "Full-stack web and mobile applications",
          bullets: [
            "Designed and built a full-stack web application and a hybrid mobile app with its REST API.",
          ],
          tech: ["Symfony", "MySQL", "AngularJS", "Cordova", "Node.js"],
          tags: ["fullstack", "mobile", "frontend", "angular", "rest-api", "project-lead"],
          keywords:
            "full-stack web application hybrid mobile app Cordova AngularJS Symfony REST API Node.js project lead",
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
      title: "Software Engineer",
      intro: "Business software in .NET: REST services and a Windows quoting tool.",
      projects: [
        {
          id: "dotnet",
          title: ".NET business applications",
          bullets: [
            "Developed WCF REST web applications and a Windows quoting tool.",
          ],
          tech: ["C#", "WCF REST", "Entity Framework", "WPF"],
          tags: ["dotnet", "csharp", "wpf", "desktop", "rest-api"],
          keywords: "C# .NET WCF REST web services Windows quoting tool desktop WPF Entity Framework",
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
      degree: "MSc Computer Science",
      school: "SUPINFO",
      place: "Tours, France",
      detail: "Master's degree in computer science and information systems (Bac+5).",
    },
    {
      id: "bsc",
      from: "2007",
      to: "2011",
      period: "2007 — 2011",
      degree: "BSc Software Engineering",
      school: "SUPINFO",
      place: "Tianjin, China",
      detail: "International bachelor's degree in software engineering.",
    },
  ],

  /**
   * Questions the site offers as one-click prompts.
   */
  prompts: [
    "What does Shengjie actually own at Dailymotion?",
    "How do you stop a bad model verdict from removing a video?",
    "What came before Dailymotion?",
    "Which stack does he reach for?",
    "Why should we hire him?",
  ],

  /**
   * Hand-written passages that are not a direct copy of a CV line but are
   * derived from it. They exist because short CV bullets retrieve badly when
   * the question is shaped differently ("why hire him", "does he work on AI").
   */
  extras: [
    {
      id: "why-hire",
      section: "profile",
      title: "What he brings",
      anchor: "summary",
      text:
        "The pitch, in his own framing: 13 years building product-facing APIs and internal platforms in Python, and end-to-end ownership of a Trust & Safety platform at Dailymotion — API, domain model, sanctions, appeals, notifications, strike policy, the back-office tools and a Gemini automation path. He cares about clean contracts, auditability, and making other teams faster.",
      tags: ["why", "hire", "strength", "fit", "value", "profile"],
      keywords: "why hire strengths fit senior staff background pitch profile",
    },
    {
      id: "career-arc",
      section: "experience",
      title: "Career arc",
      anchor: "experience",
      text:
        "Software Engineer at Easimex (2013–2014, .NET and WCF REST), then Software Project Lead at Ilona Services (2014–2015, full-stack web and hybrid mobile), Technical Project Lead at Agriconomie (2015–2020, marketplace and back office in PHP/Symfony), and since 2020 Senior Backend Engineer in Trust & Safety at Dailymotion (Python/FastAPI).",
      tags: ["career", "timeline", "history", "path", "experience", "overview"],
      keywords: "career timeline history path progression previous jobs companies overview before",
    },
    {
      id: "ai-work",
      section: "experience",
      title: "AI work",
      anchor: "role-dailymotion-gemini-automation",
      text:
        "At Dailymotion, Shengjie built the Gemini / Vertex AI automation path for moderation: prompt, content and JSON schema go to Gemini, and the structured verdict is validated before any automated decision is taken. The decision service stays the single writer of sanctions. He also introduced spec-driven development with AI pair programmers.",
      tags: ["ai", "llm", "gemini", "automation", "ml", "model"],
      keywords: "AI LLM machine learning Gemini Vertex prompt schema automation agent pair programming",
    },
    {
      id: "leadership",
      section: "experience",
      title: "Leadership",
      anchor: "role-agriconomie",
      text:
        "Technical Project Lead at Agriconomie (2015–2020), where he led the marketplace and back-office platforms; Software Project Lead at Ilona Services (2014–2015). At Dailymotion he works directly with moderation operations and policy owners to turn rules into executable decisions, and introduced spec-driven development with AI pair programmers.",
      tags: ["leadership", "lead", "management", "team", "senior", "collaboration"],
      keywords: "lead leader leadership management team mentoring project lead ownership responsibility collaboration",
    },
    {
      id: "frontend",
      section: "skills",
      title: "Front-end exposure",
      anchor: "skills",
      text:
        "React and TypeScript at working level, AngularJS and Cordova for a hybrid mobile app at Ilona Services, React on the Agriconomie marketplace. His centre of gravity is backend APIs and platforms, not design systems or product front-ends.",
      tags: ["frontend", "react", "typescript", "angular", "ui", "mobile"],
      keywords: "frontend front-end React TypeScript AngularJS Cordova mobile UI web app design",
    },
    {
      id: "numbers",
      section: "experience",
      title: "Numbers on the CV",
      anchor: "role-dailymotion-decision-platform",
      text:
        "The decision API peaks at 70 req/s; the binlog consumer keeps the human moderation backlog in sync at 186 events/s on average and 848/s at peak; 13 years of experience; the sanction lifecycle is modelled as a state machine, with an audit trail on every irreversible action.",
      tags: ["scale", "performance", "latency", "throughput", "numbers", "metrics"],
      keywords: "scale performance latency throughput requests per second metrics numbers fast slow traffic",
    },
  ],

  /**
   * What the dossier cannot answer. Injected into every prompt so the model
   * declines instead of inventing. `fallback` is deliberately a pointer to the
   * contact block, not an address: contact details are drawn as images.
   */
  boundaries: {
    covers: [
      "career history and the companies in it",
      "the Dailymotion Trust & Safety platform",
      "earlier roles, education, skills, languages",
      "contact details",
    ],
    missing: [
      "salary expectations or compensation history",
      "notice period, start dates, availability",
      "visa, relocation or remote-work preferences",
      "hobbies, personal life, family",
      "opinions on past employers, colleagues or technologies",
      "references and referee contacts",
    ],
    fallback: "the contact block at the bottom of this page",
  },
};

export default profile;
