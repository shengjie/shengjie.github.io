/**
 * Static generator: data/profile.{mjs,fr.mjs} → ONE bilingual index.html +
 * cv.html, assets/i18n.fr.js (French strings), assets/kb.<lang>.js.
 *
 * The page ships with the English copy inline and a `data-i18n` key on every
 * translatable node. The build also collects the same keys for French and
 * emits them as window.I18N.fr; assets/i18n.js applies them in the browser.
 * The language is resolved at load time (?lang= → localStorage → navigator);
 * switching language reloads the page so the per-language knowledge base
 * (kb.en.js / kb.fr.js) and transcript stay consistent. /cv/fr/* survives as
 * a redirect stub for old links.
 *
 * No framework, no bundler. Run `npm run build` after editing a profile or
 * the copy in data/ui.mjs. The script fails loudly if a retrieval chunk
 * points at a dossier anchor that does not exist, if an EN/FR string key is
 * missing from either language, or if contact details leak as text.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { profile as profileEn } from "../data/profile.mjs";
import { profile as profileFr } from "../data/profile.fr.mjs";
import { ui } from "../data/ui.mjs";
import { DEFAULT_MODEL, MODELS } from "../assets/models.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFile(path.join(ROOT, p), "utf8");
const write = async (p, body) => {
  const abs = path.join(ROOT, p);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, body, "utf8");
  console.log(`  wrote ${p} (${(Buffer.byteLength(body) / 1024).toFixed(1)} kB)`);
};

const esc = (value = "") =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);

const roleAnchor = (role) => `role-${role.id}`;
const projectAnchor = (role, project) => `role-${role.id}-${project.id}`;

const withVars = (template, vars = {}) =>
  String(template ?? "").replace(/\{(\w+)\}/g, (match, key) => (key in vars ? vars[key] : match));

const LEVEL_DOTS = { expert: 3, strong: 2, working: 1, reading: 1, legacy: 1 };

/** Levels carry the same labels in HTML, the CV and the retrieval passage. */
function levels(lang, key, usedUntil) {
  const base = { dots: LEVEL_DOTS[key] ?? 1, label: ui[lang].LEVELS[key] ?? key };
  if (usedUntil) {
    base.label = `${base.label}, ${withVars(ui[lang].LEVEL_UNTIL, { year: usedUntil })}`;
  }
  return base;
}

/** Dictionary key for a skill's level label (title attribute + sr-only text). */
const levelKey = (item) => (item.usedUntil ? `level.${item.level}.${item.usedUntil}` : `level.${item.level}`);

/* ------------------------------------------------------------------ blocks */

function renderHero(profile, lang, asset = "") {
  const t = ui[lang];
  const { person, hero } = profile;
  return `
    <section class="hero" id="top">
      <div class="hero__text">
        <p class="kicker"><span class="kicker__led" aria-hidden="true"></span><span data-i18n="hero.kicker">${esc(hero.kicker)}</span></p>
        <h1 class="hero__name">${esc(person.name)}</h1>
        <p class="hero__role">
          <span data-i18n="person.role">${esc(person.role)}</span><span class="sep">/</span><span data-i18n="person.focus">${esc(person.focus)}</span>
          <span class="sep">/</span><span data-i18n="person.discipline">${esc(person.discipline)}</span>
          <span class="sep">/</span><span data-i18n="person.location">${esc(person.location)}</span>
        </p>
        <p class="hero__statement" data-i18n="hero.statement">${esc(hero.statement)}</p>
        <p class="hero__paragraph" data-i18n="hero.paragraph">${esc(hero.paragraph)}</p>
        <p class="hero__secondary" data-i18n="hero.secondary">${esc(hero.secondary)}</p>
        <ul class="stats" aria-label="Headline numbers">
${hero.stats
  .map(
    (stat, i) => `          <li class="stat"><span class="stat__value">${esc(stat.value)}</span><span class="stat__unit" data-i18n="hero.stat.${i}.unit">${esc(stat.unit)}</span><span class="stat__label" data-i18n="hero.stat.${i}.label">${esc(stat.label)}</span></li>`,
  )
  .join("\n")}
        </ul>
      </div>
      <aside class="hero__card" aria-label="Identity card">
        <div class="hero__photo-frame">
          <img class="hero__photo" src="${esc(asset + person.photo)}" width="320" height="320" alt="${esc(withVars(t.PORTRAIT_ALT, { name: person.name }))}" loading="eager" decoding="async" data-i18n-alt="PORTRAIT_ALT">
        </div>
        <dl class="hero__facts">
          <div><dt data-i18n="CARD_CURRENTLY">${esc(t.CARD_CURRENTLY)}</dt><dd data-i18n-html="card.currently-value">${esc(person.role)}, ${esc(person.discipline)}<br>${esc(person.org)}</dd></div>
          <div><dt data-i18n="CARD_BASED">${esc(t.CARD_BASED)}</dt><dd>${esc(person.location)}</dd></div>
          <div><dt data-i18n="CARD_LANGUAGES">${esc(t.CARD_LANGUAGES)}</dt><dd data-i18n-html="card.languages-values">${profile.languages.map((l) => `${esc(l.name)} <span class="fact-level">${esc(l.level)}</span>`).join("<br>")}</dd></div>
        </dl>
        <a class="hero__cta" href="#console"><span data-i18n="HERO_CTA">${esc(t.HERO_CTA)}</span> <span aria-hidden="true">→</span></a>
      </aside>
    </section>`;
}

function renderChips(profile) {
  return profile.prompts
    .map(
      (prompt, i) =>
        `            <button class="chip chip--ask" type="button" data-prompt="${esc(prompt)}" data-i18n-prompt="chip.${i + 1}" data-index="${i + 1}" data-i18n="chip.${i + 1}">${esc(prompt)}</button>`,
    )
    .join("\n");
}

function renderDossier(profile, lang) {
  const t = ui[lang];
  const { person, summary, principles, experience, skills, education, languages } = profile;

  const experienceHtml = experience
    .map(
      (role) => `
          <li class="role" id="${esc(roleAnchor(role))}">
            <div class="role__rail">
              <span class="role__period" data-i18n="role.${esc(role.id)}.period">${esc(role.period)}</span>
              <span class="role__place" data-i18n="role.${esc(role.id)}.place">${esc(role.place)}</span>
            </div>
            <div class="role__body">
              <h3 class="role__title" data-i18n="role.${esc(role.id)}.title">${esc(role.title)}</h3>
              <p class="role__company">${esc(role.company)}</p>
              <p class="role__intro" data-i18n="role.${esc(role.id)}.intro">${esc(role.intro)}</p>
${role.projects
  .map(
    (project) => `              <article class="project" id="${esc(projectAnchor(role, project))}">
                <h4 class="project__title" data-i18n="project.${esc(role.id)}.${esc(project.id)}.title">${esc(project.title)}</h4>
                <ul class="bullets">
${project.bullets.map((bullet, i) => `                  <li data-i18n="project.${esc(role.id)}.${esc(project.id)}.bullet.${i}">${esc(bullet)}</li>`).join("\n")}
                </ul>
                <p class="tech" aria-label="Stack">${project.tech.map((t) => `<span>${esc(t)}</span>`).join("")}</p>
              </article>`,
  )
  .join("\n")}
            </div>
          </li>`,
    )
    .join("\n");

  const skillsHtml = skills
    .map(
      (group, gi) => `
          <div class="skillgroup">
            <h3 class="skillgroup__title" data-i18n="skillgroup.${gi}">${esc(group.group)}</h3>
            <ul class="skilllist">
${group.items
  .map((item) => {
    const level = levels(lang, item.level, item.usedUntil);
    const dots = [0, 1, 2]
      .map((i) => {
        const filled = i < level.dots;
        const extra = item.level === "legacy" ? " is-dated" : item.level === "reading" ? " is-reading" : "";
        return `<i class="${filled ? "on" : ""}${extra}"></i>`;
      })
      .join("");
    const key = levelKey(item);
    return `              <li class="skill" title="${esc(level.label)}" data-i18n-title="${key}"><span class="skill__name">${esc(item.name)}</span><span class="skill__meter" aria-hidden="true">${dots}</span><span class="sr-only" data-i18n="${key}">${esc(level.label)}</span></li>`;
  })
  .join("\n")}
            </ul>
          </div>`,
    )
    .join("\n");

  const educationHtml = education
    .map(
      (entry) => `
          <li class="edu" id="edu-${esc(entry.id)}">
            <span class="edu__period" data-i18n="edu.${esc(entry.id)}.period">${esc(entry.period)}</span>
            <div class="edu__body">
              <h3 class="edu__degree" data-i18n="edu.${esc(entry.id)}.degree">${esc(entry.degree)}</h3>
              <p class="edu__school">${esc(entry.school)}<span class="sep">·</span><span data-i18n="edu.${esc(entry.id)}.place">${esc(entry.place)}</span></p>
              <p class="edu__detail" data-i18n="edu.${esc(entry.id)}.detail">${esc(entry.detail)}</p>
            </div>
          </li>`,
    )
    .join("\n");

  const principlesHtml = principles
    .map(
      (item, i) => `
          <li class="principle">
            <span class="principle__num">${String(i + 1).padStart(2, "0")}</span>
            <h3 class="principle__title" data-i18n="principle.${i}.title">${esc(item.title)}</h3>
            <p class="principle__text" data-i18n="principle.${i}.text">${esc(item.text)}</p>
          </li>`,
    )
    .join("\n");

  return `
      <section class="dsection" id="summary">
        <div class="dsection__head">
          <h2 class="dsection__title" data-i18n="DS_PROFILE">${esc(t.DS_PROFILE)}</h2>
          <p class="dsection__note" data-i18n="DS_PROFILE_NOTE">${esc(t.DS_PROFILE_NOTE)}</p>
        </div>
        <p class="lede" data-i18n="summary">${esc(summary)}</p>
      </section>

      <section class="dsection" id="experience">
        <div class="dsection__head">
          <h2 class="dsection__title" data-i18n="DS_EXPERIENCE">${esc(t.DS_EXPERIENCE)}</h2>
          <p class="dsection__note" data-i18n="DS_EXPERIENCE_NOTE">${esc(t.DS_EXPERIENCE_NOTE)}</p>
        </div>
        <ol class="roles">${experienceHtml}
        </ol>
      </section>

      <section class="dsection" id="skills">
        <div class="dsection__head">
          <h2 class="dsection__title" data-i18n="DS_SKILLS">${esc(t.DS_SKILLS)}</h2>
          <p class="dsection__note" data-i18n="DS_SKILLS_NOTE">${esc(t.DS_SKILLS_NOTE)}</p>
        </div>
        <div class="skillgrid">${skillsHtml}
        </div>
      </section>

      <section class="dsection dsection--split">
        <div class="split__col" id="education">
          <div class="dsection__head">
            <h2 class="dsection__title" data-i18n="DS_EDUCATION">${esc(t.DS_EDUCATION)}</h2>
          </div>
          <ol class="edus">${educationHtml}
          </ol>
        </div>
        <div class="split__col" id="languages">
          <div class="dsection__head">
            <h2 class="dsection__title" data-i18n="DS_LANGUAGES">${esc(t.DS_LANGUAGES)}</h2>
          </div>
          <ul class="langgrid">
${languages
  .map((lang2, i) => `            <li class="lang"><span class="lang__name">${esc(lang2.name)}</span><span class="lang__level" data-i18n="language.${i}.level">${esc(lang2.level)}</span></li>`)
  .join("\n")}
          </ul>
        </div>
      </section>

      <section class="dsection" id="principles">
        <div class="dsection__head">
          <h2 class="dsection__title" data-i18n="DS_PRINCIPLES">${esc(t.DS_PRINCIPLES)}</h2>
          <p class="dsection__note" data-i18n="DS_PRINCIPLES_NOTE">${esc(t.DS_PRINCIPLES_NOTE)}</p>
        </div>
        <ol class="principles">${principlesHtml}
        </ol>
      </section>

      <section class="dsection dsection--contact" id="contact">
        <div class="dsection__head">
          <h2 class="dsection__title" data-i18n="DS_CONTACT">${esc(t.DS_CONTACT)}</h2>
          <p class="dsection__note" data-i18n="DS_CONTACT_NOTE">${esc(t.DS_CONTACT_NOTE)}</p>
        </div>
        <div class="contact__primary">
          <button class="contact__reveal contact__reveal--mail" type="button" data-contact="email" aria-label="${esc(t.CONTACT_EMAIL_ARIA)}" data-i18n-aria-label="CONTACT_EMAIL_ARIA"><span class="contact__fallback" data-i18n="CONTACT_FALLBACK_EMAIL">${esc(t.CONTACT_FALLBACK_EMAIL)}</span></button>
        </div>
        <p class="contact__hint" data-i18n="CONTACT_HINT">${esc(t.CONTACT_HINT)}</p>
        <ul class="contact__list">
          <li><span class="k" data-i18n="CONTACT_PHONE_LABEL">${esc(t.CONTACT_PHONE_LABEL)}</span><button class="contact__reveal contact__reveal--inline" type="button" data-contact="phone" aria-label="${esc(t.CONTACT_PHONE_ARIA)}" data-i18n-aria-label="CONTACT_PHONE_ARIA"><span class="contact__fallback" data-i18n="CONTACT_FALLBACK_PHONE">${esc(t.CONTACT_FALLBACK_PHONE)}</span></button></li>
${person.links
  .map(
    (link, i) => `          <li><span class="k" data-i18n="link.${i}.label">${esc(link.label.toLowerCase())}</span><a href="${esc(link.href)}" rel="me noopener">${esc(link.handle)}</a></li>`,
  )
  .join("\n")}
          <li><span class="k" data-i18n="CONTACT_BASED_LABEL">${esc(t.CONTACT_BASED_LABEL)}</span><span>${esc(person.location)}</span></li>
        </ul>
        <noscript><p class="contact__hint" data-i18n="CONTACT_NOSCRIPT">${esc(t.CONTACT_NOSCRIPT)}</p></noscript>
      </section>`;
}

/* --------------------------------------------------------------- knowledge */

function buildChunks(profile) {
  const { person, summary, languages, skills, experience, education, boundaries, extras } = profile;
  const t = ui[profile.lang];
  const chunks = [];

  const push = (chunk) => {
    if (chunks.some((c) => c.id === chunk.id)) throw new Error(`duplicate chunk id: ${chunk.id}`);
    chunks.push({ score: 0, ...chunk });
  };

  push({
    id: "identity",
    section: "profile",
    title: t.CHUNK_WHO,
    anchor: "summary",
    text: withVars(t.IDENTITY_TEXT, {
      role: person.role,
      location: person.location,
      org: person.org,
    }),
    tags: ["who", "identity", "name", "profile", "introduction"],
    keywords: t.IDENTITY_KEYWORDS,
  });

  push({
    id: "summary",
    section: "profile",
    title: t.CHUNK_SUMMARY,
    anchor: "summary",
    text: summary,
    tags: ["summary", "overview", "profile", "experience"],
    keywords: t.SUMMARY_KEYWORDS,
  });

  push({
    id: "languages",
    section: "profile",
    title: t.CHUNK_LANGUAGES,
    anchor: "languages",
    text: `${languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(", ")}.`,
    tags: ["language", "french", "english", "mandarin", "languages"],
    keywords: t.LANGUAGES_KEYWORDS,
  });

  const skillLine = skills
    .flatMap((group) =>
      group.items.map((item) => `${item.name} (${levels(profile.lang, item.level, item.usedUntil).label})`),
    )
    .join(", ");
  push({
    id: "skills",
    section: "skills",
    title: t.CHUNK_SKILLS,
    anchor: "skills",
    text: `${skillLine}.`,
    tags: ["skills", "stack", "tech", "tools", "technologies"],
    keywords: t.SKILLS_KEYWORDS,
  });

  for (const role of experience) {
    for (const project of role.projects) {
      push({
        id: `${role.id}-${project.id}`,
        section: "experience",
        title: project.title,
        anchor: projectAnchor(role, project),
        text: `${role.company} (${role.place}) — ${role.title}, ${role.period}. ${project.bullets.join(" ")} Stack: ${project.tech.join(", ")}.`,
        tags: [role.id, ...project.tags],
        keywords: project.keywords,
      });
    }
  }

  for (const entry of education) {
    push({
      id: `edu-${entry.id}`,
      section: "education",
      title: entry.degree,
      anchor: `edu-${entry.id}`,
      text: `${entry.degree} — ${entry.school}, ${entry.place} (${entry.period}). ${entry.detail}`,
      tags: ["education", "degree", "school", "university", entry.id],
      keywords: t.EDUCATION_KEYWORDS,
    });
  }

  push({
    id: "contact",
    section: "contact",
    title: t.CHUNK_CONTACT,
    anchor: "contact",
    text: withVars(t.CONTACT_TEXT, { location: person.location }),
    tags: ["contact", "email", "phone", "linkedin", "github", "reach"],
    keywords: t.CONTACT_KEYWORDS,
  });

  for (const extra of extras) {
    push({
      id: extra.id,
      section: extra.section,
      title: extra.title,
      anchor: extra.anchor,
      text: extra.text,
      tags: extra.tags,
      keywords: extra.keywords,
    });
  }

  return chunks.map(({ score, ...rest }) => rest);
}

/* ------------------------------------------------------- i18n dictionaries */

/** The head bootstrap shared by both templates (kb load only on the dossier). */
function langBootstrap(asset, withKb) {
  const kbLine = withKb
    ? `  document.write('<script src="${asset}assets/kb.' + lang + '.js"><\\/script>');\n`
    : "";
  return `(function () {
  var lang;
  try {
    var q = new URLSearchParams(location.search).get("lang");
    var stored = localStorage.getItem("dossier:lang");
    var nav = (navigator.language || "en").slice(0, 2);
    lang = q === "fr" || q === "en" ? q : stored === "fr" || stored === "en" ? stored : nav === "fr" ? "fr" : "en";
    localStorage.setItem("dossier:lang", lang);
  } catch (e) {
    lang = "en";
  }
  document.documentElement.lang = lang;
  document.documentElement.setAttribute("data-lang", lang);
  window.DossierLang = lang;
${kbLine}})();`;
}

/**
 * Every translatable string for one language, flat key → string. The EN map
 * is only used for the key-parity check (the EN copy is rendered inline); the
 * FR map becomes assets/i18n.fr.js. Keys must match the data-i18n attributes
 * emitted by the renderers — the build verifies both directions.
 */
function collectStrings(spec, vars) {
  const { lang, profile } = spec;
  const t = ui[lang];
  const s = {};
  const add = (key, value) => {
    s[key] = String(value ?? "");
  };

  // UI copy, with build tokens ({{CHUNK_COUNT}}, {{CV_HREF}}, …) resolved.
  for (const [key, value] of Object.entries(t)) {
    if (typeof value !== "string") continue;
    add(key, fill(value, vars, `ui:${lang}:${key}`));
  }

  add("TITLE", profile.site.title);
  add("DESCRIPTION", profile.site.description);
  add("PORTRAIT_ALT", withVars(t.PORTRAIT_ALT, { name: profile.person.name }));

  const { person, hero } = profile;
  add("hero.kicker", hero.kicker);
  add("hero.statement", hero.statement);
  add("hero.paragraph", hero.paragraph);
  add("hero.secondary", hero.secondary);
  hero.stats.forEach((stat, i) => {
    add(`hero.stat.${i}.unit`, stat.unit);
    add(`hero.stat.${i}.label`, stat.label);
  });
  add("person.role", person.role);
  add("person.focus", person.focus);
  add("person.discipline", person.discipline);
  add("person.location", person.location);
  add("card.currently-value", `${esc(person.role)}, ${esc(person.discipline)}<br>${esc(person.org)}`);
  add(
    "card.languages-values",
    profile.languages.map((l) => `${esc(l.name)} <span class="fact-level">${esc(l.level)}</span>`).join("<br>"),
  );
  profile.prompts.forEach((prompt, i) => add(`chip.${i + 1}`, prompt));
  add("summary", profile.summary);

  for (const role of profile.experience) {
    add(`role.${role.id}.period`, role.period);
    add(`role.${role.id}.place`, role.place);
    add(`role.${role.id}.title`, role.title);
    add(`role.${role.id}.intro`, role.intro);
    for (const project of role.projects) {
      add(`project.${role.id}.${project.id}.title`, project.title);
      project.bullets.forEach((bullet, i) => add(`project.${role.id}.${project.id}.bullet.${i}`, bullet));
    }
  }

  profile.skills.forEach((group, gi) => {
    add(`skillgroup.${gi}`, group.group);
    for (const item of group.items) add(levelKey(item), levels(lang, item.level, item.usedUntil).label);
  });

  for (const entry of profile.education) {
    add(`edu.${entry.id}.period`, entry.period);
    add(`edu.${entry.id}.degree`, entry.degree);
    add(`edu.${entry.id}.place`, entry.place);
    add(`edu.${entry.id}.detail`, entry.detail);
  }
  profile.languages.forEach((l, i) => {
    add(`language.${i}.name`, l.name);
    add(`language.${i}.level`, l.level);
  });
  profile.principles.forEach((item, i) => {
    add(`principle.${i}.title`, item.title);
    add(`principle.${i}.text`, item.text);
  });
  person.links.forEach((link, i) => add(`link.${i}.label`, link.label.toLowerCase()));

  // Printable CV composites.
  add("cv.header.role", `${person.role} — ${person.focus} · ${person.discipline}`);
  profile.skills.forEach((group, gi) => {
    add(
      `cv.skills.${gi}`,
      group.items
        .map((item) => `${esc(item.name)} <span class="lvl">${esc(levels(lang, item.level, item.usedUntil).label)}</span>`)
        .join(", "),
    );
  });
  for (const entry of profile.education) {
    add(`cv.edu.${entry.id}.school`, `${entry.school}, ${entry.place}`);
    add(`cv.edu.${entry.id}.detail`, `${entry.degree} — ${entry.detail}`);
  }
  add("cv.footer.interactive", `${t.CV_INTERACTIVE} ${profile.site.url}`);

  return s;
}

/* ---------------------------------------------------------------- assemble */

function fill(template, tokens, label) {
  let out = template;
  for (let pass = 0; pass < 4; pass += 1) {
    if (!/\{\{\w+\}\}/.test(out)) return out;
    out = out.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      if (!(key in tokens)) throw new Error(`${label}: unknown token {{${key}}}`);
      return String(tokens[key]);
    });
  }
  const leftover = out.match(/\{\{\w+\}\}/);
  if (leftover) throw new Error(`${label}: unreplaced token ${leftover[0]}`);
  return out;
}

// The dossier now lives under /cv/ so the repository root can host the hub page.
const SITE = "https://shengjie.github.io/cv";

const LANGUAGES = [
  {
    lang: "en",
    profile: profileEn,
    profileFile: "data/profile.mjs",
    label: "English",
  },
  {
    lang: "fr",
    profile: profileFr,
    profileFile: "data/profile.fr.mjs",
    label: "Français",
  },
];

function buildKb(spec) {
  const { lang, profile, profileFile, chunks, words } = spec;
  const t = ui[lang];
  const kb = {
    version: "1.0.0",
    lang,
    source: profileFile,
    person: {
      name: profile.person.name,
      short: profile.person.short,
      role: profile.person.role,
      org: profile.person.org,
      discipline: profile.person.discipline,
      location: profile.person.location,
    },
    stats: { chunks: chunks.length, words },
    boundaries: profile.boundaries,
    prompts: profile.prompts,
    ui: Object.fromEntries(
      Object.entries(t).filter(([, value]) => typeof value === "string" && !value.includes("{{")),
    ),
    chunks,
  };
  return {
    jsBody: `/* generated by tools/build.mjs — do not edit */\nwindow.KB = ${JSON.stringify(kb, null, 1)};\n`,
    jsonBody: `${JSON.stringify(kb, null, 2)}\n`,
  };
}

function redirectPage(to, canonical) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Redirection — Shengjie YU</title>
<meta http-equiv="refresh" content="0; url=${to}">
<link rel="canonical" href="${canonical}">
</head>
<body>
<p>La version française du dossier se trouve désormais sur une seule page : <a href="${to}" hreflang="fr">${canonical}</a>.</p>
</body>
</html>
`;
}

async function main() {
  console.log(`building ${profileEn.person.name}'s dossier — one bilingual page\n`);

  const year = String(new Date().getFullYear());

  const specs = LANGUAGES.map((spec) => {
    const chunks = buildChunks(spec.profile);
    const words = chunks.reduce((n, chunk) => n + chunk.text.split(/\s+/).length, 0);
    return { ...spec, chunks, words };
  });

  const varsFor = (spec) => ({
    YEAR: year,
    CHUNK_COUNT: String(spec.chunks.length),
    PASSAGE_WORDS: String(spec.words),
    DEFAULT_MODEL: esc(DEFAULT_MODEL.short),
    DEFAULT_MODEL_MB: String(DEFAULT_MODEL.downloadMB),
    MODEL_COUNT: String(MODELS.length),
    PROFILE_FILE: spec.profileFile,
    CV_HREF: spec.lang === "fr" ? "cv.html?lang=fr" : "cv.html",
  });

  const strings = Object.fromEntries(
    specs.map((spec) => [spec.lang, collectStrings(spec, varsFor(spec))]),
  );

  // EN and FR must expose exactly the same keys, so a string edited in one
  // profile only fails the build instead of silently staying English.
  const enKeys = Object.keys(strings.en).sort();
  const frKeys = Object.keys(strings.fr).sort();
  if (enKeys.join("\u0000") !== frKeys.join("\u0000")) {
    const onlyEn = enKeys.filter((k) => !(k in strings.fr));
    const onlyFr = frKeys.filter((k) => !(k in strings.en));
    throw new Error(
      `EN/FR string key mismatch\n  en only: ${onlyEn.join(", ") || "none"}\n  fr only: ${onlyFr.join(", ") || "none"}`,
    );
  }

  const [enSpec] = specs;

  // The page ships with the English copy inline; French is applied at runtime
  // by assets/i18n.js from the generated dictionary.
  const tokens = {
    TITLE: esc(profileEn.site.title),
    DESCRIPTION: esc(profileEn.site.description),
    URL: `${SITE}/`,
    LANG: "en",
    LOCATION: esc(profileEn.person.location),
    YEAR: year,
    CHUNK_COUNT: String(enSpec.chunks.length),
    PASSAGE_WORDS: String(enSpec.words),
    DEFAULT_MODEL: esc(DEFAULT_MODEL.short),
    DEFAULT_MODEL_MB: String(DEFAULT_MODEL.downloadMB),
    MODEL_COUNT: String(MODELS.length),
    ASSET: "",
    CV_HREF: "cv.html",
    BACK_HREF: "index.html",
    PROFILE_FILE: enSpec.profileFile,
    HREF_EN: `${SITE}/`,
    HREF_FR: `${SITE}/?lang=fr`,
    LANG_BOOTSTRAP: langBootstrap("", true),
  };
  for (const [key, value] of Object.entries(ui.en)) {
    if (typeof value === "string") tokens[key] = value;
  }

  const cvTokens = {
    ...tokens,
    CV_URL: `${SITE}/cv.html`,
    CV_HREF_EN: `${SITE}/cv.html`,
    CV_HREF_FR: `${SITE}/cv.html?lang=fr`,
    LANG_BOOTSTRAP: langBootstrap("", false),
  };

  const indexHtml = fill(await read("src/index.tpl.html"), tokens, "index")
    .replace("<!--@HERO-->", () => renderHero(profileEn, "en", ""))
    .replace("<!--@CHIPS-->", () => renderChips(profileEn))
    .replace("<!--@DOSSIER-->", () => renderDossier(profileEn, "en"));

  const cvHtml = fill(await read("src/cv.tpl.html"), cvTokens, "cv").replace(
    "<!--@CV-->",
    () => renderPrintable(profileEn, "en"),
  );

  // Only the keys actually referenced by the two pages go into the dictionary.
  const used = new Set();
  for (const body of [indexHtml, cvHtml]) {
    for (const m of body.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)) used.add(m[1]);
  }
  const missingKeys = [...used].filter((key) => typeof strings.fr[key] !== "string");
  if (missingKeys.length) {
    throw new Error(`data-i18n keys missing from the FR strings: ${missingKeys.join(", ")}`);
  }
  const frDict = {};
  for (const key of [...used].sort()) frDict[key] = strings.fr[key];
  const i18nBody = `/* generated by tools/build.mjs — do not edit */\nwindow.I18N = {\n  fr: ${JSON.stringify(frDict, null, 1)}\n};\n`;

  // Every chunk must point at a real element, otherwise the "evidence" jump
  // silently does nothing. Ids are language-independent, so one check on the
  // single page covers both corpora.
  const ids = new Set([...indexHtml.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  for (const spec of specs) {
    const missingAnchors = spec.chunks.filter((chunk) => !ids.has(chunk.anchor));
    if (missingAnchors.length) {
      throw new Error(
        `${spec.lang}: chunk anchors missing:\n${missingAnchors.map((c) => `  ${c.id} → #${c.anchor}`).join("\n")}`,
      );
    }
  }

  const outputs = {
    "index.html": indexHtml,
    "cv.html": cvHtml,
    "assets/i18n.fr.js": i18nBody,
    "fr/index.html": redirectPage("../?lang=fr", `${SITE}/?lang=fr`),
    "fr/cv.html": redirectPage("../cv.html?lang=fr", `${SITE}/cv.html?lang=fr`),
  };
  for (const spec of specs) {
    const kb = buildKb(spec);
    outputs[`assets/kb.${spec.lang}.js`] = kb.jsBody;
    outputs[`data/kb.${spec.lang}.json`] = kb.jsonBody;
  }

  // Generated output must never contain the contact details as text: they are
  // drawn as canvas images from the base64 payload in assets/contact-data.js.
  const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
  for (const [name, body] of Object.entries(outputs)) {
    const hit = body.match(emailPattern);
    if (hit) throw new Error(`${name} leaks the email address as text (${hit[0]}).`);
    if (body.includes(profileEn.person.phone)) throw new Error(`${name} leaks the phone number as text.`);
  }

  for (const [name, body] of Object.entries(outputs)) await write(name, body);

  const encode = (value) => Buffer.from(value, "utf8").toString("base64");
  const contactPayload = `/* generated by tools/build.mjs — base64 so harvesters cannot read the address */\nwindow.CONTACT = ${JSON.stringify(
    { email: encode(profileEn.person.email), phone: encode(profileEn.person.phone) },
    null,
    1,
  )};\n`;
  await write("assets/contact-data.js", contactPayload);

  // Single-language artifacts from the previous layout.
  const { rm } = await import("node:fs/promises");
  await rm(path.join(ROOT, "assets/kb.js"), { force: true });
  await rm(path.join(ROOT, "data/kb.json"), { force: true });

  for (const spec of specs) {
    console.log(
      `\n  ${spec.label}: ${spec.chunks.length} passages, ${spec.words} words (${(spec.words / spec.chunks.length).toFixed(0)} avg)`,
    );
  }
  console.log(`  ${used.size} i18n keys · anchors verified per language`);
  console.log(`  contact details verified absent from HTML/JS text (image payload only)`);
  console.log(`  done\n`);
}

/* ------------------------------------------------- printable CV (cv.html) */

function renderPrintable(profile, lang) {
  const t = ui[lang];
  const { person, summary, skills, experience, education, languages } = profile;

  const experienceHtml = experience
    .map(
      (role) => `
        <section class="entry">
          <div class="entry__head">
            <h3>${esc(role.company)}<span class="entry__place"> — <span data-i18n="role.${esc(role.id)}.place">${esc(role.place)}</span></span></h3>
            <span class="entry__period" data-i18n="role.${esc(role.id)}.period">${esc(role.period)}</span>
          </div>
          <p class="entry__title" data-i18n="role.${esc(role.id)}.title">${esc(role.title)}</p>
${role.projects
  .map(
    (project) => `          <div class="project">
            <p class="project__title" data-i18n="project.${esc(role.id)}.${esc(project.id)}.title">${esc(project.title)}</p>
            <ul>
${project.bullets.map((bullet, i) => `              <li data-i18n="project.${esc(role.id)}.${esc(project.id)}.bullet.${i}">${esc(bullet)}</li>`).join("\n")}
            </ul>
            <p class="project__tech">${project.tech.map((t) => esc(t)).join(" · ")}</p>
          </div>`,
  )
  .join("\n")}
        </section>`,
    )
    .join("\n");

  const educationHtml = education
    .map(
      (entry) => `
        <div class="cv-edu">
          <p class="cv-edu__school"><span data-i18n="cv.edu.${esc(entry.id)}.school">${esc(entry.school)}, ${esc(entry.place)}</span><span data-i18n="edu.${esc(entry.id)}.period">${esc(entry.period)}</span></p>
          <p class="cv-edu__detail" data-i18n="cv.edu.${esc(entry.id)}.detail">${esc(entry.degree)} — ${esc(entry.detail)}</p>
        </div>`,
    )
    .join("\n");

  return `
      <header class="cv-header">
        <div class="cv-header__main">
          <h1>${esc(person.name)}</h1>
          <p class="cv-header__role" data-i18n="cv.header.role">${esc(person.role)} — ${esc(person.focus)} · ${esc(person.discipline)}</p>
          <p class="cv-header__contact">
            <span>${esc(person.location)}</span>
            <span class="cv-contact"><button class="contact-reveal" type="button" data-contact="phone" aria-label="${esc(t.CONTACT_PHONE_ARIA)}" data-i18n-aria-label="CONTACT_PHONE_ARIA"><span class="contact-fallback" data-i18n="CONTACT_FALLBACK_PHONE">${esc(t.CONTACT_FALLBACK_PHONE)}</span></button></span>
            <span class="cv-contact"><button class="contact-reveal" type="button" data-contact="email" aria-label="${esc(t.CONTACT_EMAIL_ARIA)}" data-i18n-aria-label="CONTACT_EMAIL_ARIA"><span class="contact-fallback" data-i18n="CONTACT_FALLBACK_EMAIL">${esc(t.CONTACT_FALLBACK_EMAIL)}</span></button></span>
            <a href="${esc(person.links[0].href)}">${esc(person.links[0].handle)}</a>
            <a href="${esc(person.links[1].href)}">${esc(person.links[1].handle)}</a>
          </p>
        </div>
      </header>

      <div class="cv-body">
        <section class="cv-section">
          <h2 data-i18n="CV_SUMMARY">${esc(t.CV_SUMMARY)}</h2>
          <p class="cv-summary" data-i18n="summary">${esc(summary)}</p>
        </section>

        <section class="cv-section">
          <h2 data-i18n="CV_EXPERIENCE">${esc(t.CV_EXPERIENCE)}</h2>
          <div class="entries">${experienceHtml}
          </div>
        </section>

        <section class="cv-section">
          <h2 data-i18n="CV_SKILLS">${esc(t.CV_SKILLS)}</h2>
          <dl class="cv-skills">
${skills
  .map(
    (group, gi) => `            <div><dt data-i18n="skillgroup.${gi}">${esc(group.group)}</dt><dd data-i18n-html="cv.skills.${gi}">${group.items.map((item) => `${esc(item.name)} <span class="lvl">${esc(levels(lang, item.level, item.usedUntil).label)}</span>`).join(", ")}</dd></div>`,
  )
  .join("\n")}
          </dl>
        </section>

        <section class="cv-section cv-section--two">
          <div>
            <h2 data-i18n="CV_EDUCATION">${esc(t.CV_EDUCATION)}</h2>
            <div class="cv-edus">${educationHtml}
            </div>
          </div>
          <div>
            <h2 data-i18n="CV_LANGUAGES">${esc(t.CV_LANGUAGES)}</h2>
            <ul class="cv-langs">
${languages.map((language, i) => `              <li><span>${esc(language.name)}</span><span class="lvl" data-i18n="language.${i}.level">${esc(language.level)}</span></li>`).join("\n")}
            </ul>
          </div>
        </section>
      </div>

      <footer class="cv-footer">
        <span data-i18n="cv.footer.interactive">${esc(t.CV_INTERACTIVE)} ${esc(profile.site.url)}</span>
        <span class="cv-footer__hint" data-i18n="CV_PRINT_HINT">${esc(t.CV_PRINT_HINT)}</span>
      </footer>`;
}

main().catch((error) => {
  console.error(`\nbuild failed: ${error.message}\n`);
  process.exit(1);
});
