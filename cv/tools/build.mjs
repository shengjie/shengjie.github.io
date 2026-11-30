/**
 * Static generator: data/profile.{mjs,fr.mjs} → index.html, cv.html, fr/*,
 * assets/kb.<lang>.js
 *
 * No framework, no bundler. Run `npm run build` after editing a profile or the
 * copy in data/ui.mjs. The script fails loudly if a retrieval chunk points at a
 * dossier anchor that does not exist, or if contact details leak as text.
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

/* ------------------------------------------------------------------ blocks */

function renderHero(profile, lang, asset = "") {
  const t = ui[lang];
  const { person, hero } = profile;
  return `
    <section class="hero" id="top">
      <div class="hero__text">
        <p class="kicker"><span class="kicker__led" aria-hidden="true"></span>${esc(hero.kicker)}</p>
        <h1 class="hero__name">${esc(person.name)}</h1>
        <p class="hero__role">
          <span>${esc(person.role)}</span><span class="sep">/</span><span>${esc(person.focus)}</span>
          <span class="sep">/</span><span>${esc(person.discipline)}</span>
          <span class="sep">/</span><span>${esc(person.location)}</span>
        </p>
        <p class="hero__statement">${esc(hero.statement)}</p>
        <p class="hero__paragraph">${esc(hero.paragraph)}</p>
        <p class="hero__secondary">${esc(hero.secondary)}</p>
        <ul class="stats" aria-label="Headline numbers">
${hero.stats
  .map(
    (stat) => `          <li class="stat"><span class="stat__value">${esc(stat.value)}</span><span class="stat__unit">${esc(stat.unit)}</span><span class="stat__label">${esc(stat.label)}</span></li>`,
  )
  .join("\n")}
        </ul>
      </div>
      <aside class="hero__card" aria-label="Identity card">
        <div class="hero__photo-frame">
          <img class="hero__photo" src="${esc(asset + person.photo)}" width="320" height="320" alt="${esc(withVars(t.PORTRAIT_ALT, { name: person.name }))}" loading="eager" decoding="async">
        </div>
        <dl class="hero__facts">
          <div><dt>${esc(t.CARD_CURRENTLY)}</dt><dd>${esc(person.role)}, ${esc(person.discipline)}<br>${esc(person.org)}</dd></div>
          <div><dt>${esc(t.CARD_BASED)}</dt><dd>${esc(person.location)}</dd></div>
          <div><dt>${esc(t.CARD_LANGUAGES)}</dt><dd>${profile.languages.map((l) => `${esc(l.name)} <span class="fact-level">${esc(l.level)}</span>`).join("<br>")}</dd></div>
        </dl>
        <a class="hero__cta" href="#console">${esc(t.HERO_CTA)} <span aria-hidden="true">→</span></a>
      </aside>
    </section>`;
}

function renderChips(profile) {
  return profile.prompts
    .map(
      (prompt, i) =>
        `            <button class="chip chip--ask" type="button" data-prompt="${esc(prompt)}" data-index="${i + 1}">${esc(prompt)}</button>`,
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
              <span class="role__period">${esc(role.period)}</span>
              <span class="role__place">${esc(role.place)}</span>
            </div>
            <div class="role__body">
              <h3 class="role__title">${esc(role.title)}</h3>
              <p class="role__company">${esc(role.company)}</p>
              <p class="role__intro">${esc(role.intro)}</p>
${role.projects
  .map(
    (project) => `              <article class="project" id="${esc(projectAnchor(role, project))}">
                <h4 class="project__title">${esc(project.title)}</h4>
                <ul class="bullets">
${project.bullets.map((bullet) => `                  <li>${esc(bullet)}</li>`).join("\n")}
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
      (group) => `
          <div class="skillgroup">
            <h3 class="skillgroup__title">${esc(group.group)}</h3>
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
    return `              <li class="skill" title="${esc(level.label)}"><span class="skill__name">${esc(item.name)}</span><span class="skill__meter" aria-hidden="true">${dots}</span><span class="sr-only">${esc(level.label)}</span></li>`;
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
            <span class="edu__period">${esc(entry.period)}</span>
            <div class="edu__body">
              <h3 class="edu__degree">${esc(entry.degree)}</h3>
              <p class="edu__school">${esc(entry.school)}<span class="sep">·</span>${esc(entry.place)}</p>
              <p class="edu__detail">${esc(entry.detail)}</p>
            </div>
          </li>`,
    )
    .join("\n");

  const principlesHtml = principles
    .map(
      (item, i) => `
          <li class="principle">
            <span class="principle__num">${String(i + 1).padStart(2, "0")}</span>
            <h3 class="principle__title">${esc(item.title)}</h3>
            <p class="principle__text">${esc(item.text)}</p>
          </li>`,
    )
    .join("\n");

  return `
      <section class="dsection" id="summary">
        <div class="dsection__head">
          <h2 class="dsection__title">${esc(t.DS_PROFILE)}</h2>
          <p class="dsection__note">${esc(t.DS_PROFILE_NOTE)}</p>
        </div>
        <p class="lede">${esc(summary)}</p>
      </section>

      <section class="dsection" id="experience">
        <div class="dsection__head">
          <h2 class="dsection__title">${esc(t.DS_EXPERIENCE)}</h2>
          <p class="dsection__note">${esc(t.DS_EXPERIENCE_NOTE)}</p>
        </div>
        <ol class="roles">${experienceHtml}
        </ol>
      </section>

      <section class="dsection" id="skills">
        <div class="dsection__head">
          <h2 class="dsection__title">${esc(t.DS_SKILLS)}</h2>
          <p class="dsection__note">${esc(t.DS_SKILLS_NOTE)}</p>
        </div>
        <div class="skillgrid">${skillsHtml}
        </div>
      </section>

      <section class="dsection dsection--split">
        <div class="split__col" id="education">
          <div class="dsection__head">
            <h2 class="dsection__title">${esc(t.DS_EDUCATION)}</h2>
          </div>
          <ol class="edus">${educationHtml}
          </ol>
        </div>
        <div class="split__col" id="languages">
          <div class="dsection__head">
            <h2 class="dsection__title">${esc(t.DS_LANGUAGES)}</h2>
          </div>
          <ul class="langgrid">
${languages
  .map((lang2) => `            <li class="lang"><span class="lang__name">${esc(lang2.name)}</span><span class="lang__level">${esc(lang2.level)}</span></li>`)
  .join("\n")}
          </ul>
        </div>
      </section>

      <section class="dsection" id="principles">
        <div class="dsection__head">
          <h2 class="dsection__title">${esc(t.DS_PRINCIPLES)}</h2>
          <p class="dsection__note">${esc(t.DS_PRINCIPLES_NOTE)}</p>
        </div>
        <ol class="principles">${principlesHtml}
        </ol>
      </section>

      <section class="dsection dsection--contact" id="contact">
        <div class="dsection__head">
          <h2 class="dsection__title">${esc(t.DS_CONTACT)}</h2>
          <p class="dsection__note">${esc(t.DS_CONTACT_NOTE)}</p>
        </div>
        <div class="contact__primary">
          <button class="contact__reveal contact__reveal--mail" type="button" data-contact="email" aria-label="${esc(t.CONTACT_EMAIL_ARIA)}"><span class="contact__fallback">${esc(t.CONTACT_FALLBACK_EMAIL)}</span></button>
        </div>
        <p class="contact__hint">${esc(t.CONTACT_HINT)}</p>
        <ul class="contact__list">
          <li><span class="k">${esc(t.CONTACT_PHONE_LABEL)}</span><button class="contact__reveal contact__reveal--inline" type="button" data-contact="phone" aria-label="${esc(t.CONTACT_PHONE_ARIA)}"><span class="contact__fallback">${esc(t.CONTACT_FALLBACK_PHONE)}</span></button></li>
${person.links
  .map(
    (link) => `          <li><span class="k">${esc(link.label.toLowerCase())}</span><a href="${esc(link.href)}" rel="me noopener">${esc(link.handle)}</a></li>`,
  )
  .join("\n")}
          <li><span class="k">${esc(t.CONTACT_BASED_LABEL)}</span><span>${esc(person.location)}</span></li>
        </ul>
        <noscript><p class="contact__hint">${esc(t.CONTACT_NOSCRIPT)}</p></noscript>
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
    dir: "",
    asset: "",
    label: "English",
  },
  {
    lang: "fr",
    profile: profileFr,
    profileFile: "data/profile.fr.mjs",
    dir: "fr/",
    asset: "../",
    label: "Français",
  },
];

async function buildLanguage({ lang, profile, profileFile, dir, asset, label }) {
  const t = ui[lang];
  const chunks = buildChunks(profile);
  const words = chunks.reduce((n, chunk) => n + chunk.text.split(/\s+/).length, 0);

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

  const tokens = {
    TITLE: esc(profile.site.title),
    DESCRIPTION: esc(profile.site.description),
    URL: esc(profile.site.url),
    LANG: lang,
    LOCATION: esc(profile.person.location),
    YEAR: String(new Date().getFullYear()),
    CHUNK_COUNT: String(chunks.length),
    PASSAGE_WORDS: String(words),
    DEFAULT_MODEL: esc(DEFAULT_MODEL.short),
    DEFAULT_MODEL_MB: String(DEFAULT_MODEL.downloadMB),
    MODEL_COUNT: String(MODELS.length),
    ASSET: asset,
    // Both CVs sit next to their index, so these stay document-relative.
    CV_HREF: "cv.html",
    BACK_HREF: "index.html",
    ALT_HREF: t.ALT_URL,
    ALT_CV_HREF: t.ALT_CV_URL,
    CV_URL: `${SITE}${lang === "en" ? "/cv.html" : "/fr/cv.html"}`,
    CV_HREF_EN: `${SITE}/cv.html`,
    CV_HREF_FR: `${SITE}/fr/cv.html`,
    HREF_EN: `${SITE}/`,
    HREF_FR: `${SITE}/fr/`,
    PROFILE_FILE: profileFile,
  };
  for (const [key, value] of Object.entries(t)) {
    if (typeof value === "string") tokens[key] = value;
  }

  const indexHtml = fill(await read("src/index.tpl.html"), tokens, `index:${lang}`)
    .replace("<!--@HERO-->", renderHero(profile, lang, asset))
    .replace("<!--@CHIPS-->", renderChips(profile))
    .replace("<!--@DOSSIER-->", renderDossier(profile, lang));

  const cvHtml = fill(await read("src/cv.tpl.html"), tokens, `cv:${lang}`).replace(
    "<!--@CV-->",
    renderPrintable(profile, lang),
  );

  // Every chunk must point at a real element, otherwise the "evidence" jump
  // silently does nothing.
  const ids = new Set([...indexHtml.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const missing = chunks.filter((chunk) => !ids.has(chunk.anchor));
  if (missing.length) {
    throw new Error(
      `${dir}index.html: chunk anchors missing:\n${missing.map((c) => `  ${c.id} → #${c.anchor}`).join("\n")}`,
    );
  }

  const kbBody = `/* generated by tools/build.mjs — do not edit */\nwindow.KB = ${JSON.stringify(kb, null, 1)};\n`;
  const dataBody = `${JSON.stringify(kb, null, 2)}\n`;

  // Generated output must never contain the contact details as text: they are
  // drawn as canvas images from the base64 payload in assets/contact-data.js.
  const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
  for (const [name, body] of Object.entries({
    [`${dir}index.html`]: indexHtml,
    [`${dir}cv.html`]: cvHtml,
    [`assets/kb.${lang}.js`]: kbBody,
    [`data/kb.${lang}.json`]: dataBody,
  })) {
    const hit = body.match(emailPattern);
    if (hit) throw new Error(`${name} leaks the email address as text (${hit[0]}).`);
    if (body.includes(profile.person.phone)) throw new Error(`${name} leaks the phone number as text.`);
  }

  await write(`${dir}index.html`, indexHtml);
  await write(`${dir}cv.html`, cvHtml);
  await write(`assets/kb.${lang}.js`, kbBody);
  await write(`data/kb.${lang}.json`, dataBody);

  return { lang, label, chunks: chunks.length, words };
}

async function main() {
  console.log(`building ${profileEn.person.name}'s dossier — EN + FR\n`);

  const results = [];
  for (const spec of LANGUAGES) results.push(await buildLanguage(spec));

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

  for (const result of results) {
    console.log(
      `\n  ${result.label}: ${result.chunks} passages, ${result.words} words (${(result.words / result.chunks).toFixed(0)} avg)`,
    );
  }
  console.log(`  anchors verified per language`);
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
            <h3>${esc(role.company)}<span class="entry__place"> — ${esc(role.place)}</span></h3>
            <span class="entry__period">${esc(role.period)}</span>
          </div>
          <p class="entry__title">${esc(role.title)}</p>
${role.projects
  .map(
    (project) => `          <div class="project">
            <p class="project__title">${esc(project.title)}</p>
            <ul>
${project.bullets.map((bullet) => `              <li>${esc(bullet)}</li>`).join("\n")}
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
          <p class="cv-edu__school">${esc(entry.school)}, ${esc(entry.place)}<span>${esc(entry.period)}</span></p>
          <p class="cv-edu__detail">${esc(entry.degree)} — ${esc(entry.detail)}</p>
        </div>`,
    )
    .join("\n");

  return `
      <header class="cv-header">
        <div class="cv-header__main">
          <h1>${esc(person.name)}</h1>
          <p class="cv-header__role">${esc(person.role)} — ${esc(person.focus)} · ${esc(person.discipline)}</p>
          <p class="cv-header__contact">
            <span>${esc(person.location)}</span>
            <span class="cv-contact"><button class="contact-reveal" type="button" data-contact="phone" aria-label="${esc(t.CONTACT_PHONE_ARIA)}"><span class="contact-fallback">${esc(t.CONTACT_FALLBACK_PHONE)}</span></button></span>
            <span class="cv-contact"><button class="contact-reveal" type="button" data-contact="email" aria-label="${esc(t.CONTACT_EMAIL_ARIA)}"><span class="contact-fallback">${esc(t.CONTACT_FALLBACK_EMAIL)}</span></button></span>
            <a href="${esc(person.links[0].href)}">${esc(person.links[0].handle)}</a>
            <a href="${esc(person.links[1].href)}">${esc(person.links[1].handle)}</a>
          </p>
        </div>
      </header>

      <div class="cv-body">
        <section class="cv-section">
          <h2>${esc(t.CV_SUMMARY)}</h2>
          <p class="cv-summary">${esc(summary)}</p>
        </section>

        <section class="cv-section">
          <h2>${esc(t.CV_EXPERIENCE)}</h2>
          <div class="entries">${experienceHtml}
          </div>
        </section>

        <section class="cv-section">
          <h2>${esc(t.CV_SKILLS)}</h2>
          <dl class="cv-skills">
${skills
  .map(
    (group) => `            <div><dt>${esc(group.group)}</dt><dd>${group.items.map((item) => `${esc(item.name)} <span class="lvl">${esc(levels(lang, item.level, item.usedUntil).label)}</span>`).join(", ")}</dd></div>`,
  )
  .join("\n")}
          </dl>
        </section>

        <section class="cv-section cv-section--two">
          <div>
            <h2>${esc(t.CV_EDUCATION)}</h2>
            <div class="cv-edus">${educationHtml}
            </div>
          </div>
          <div>
            <h2>${esc(t.CV_LANGUAGES)}</h2>
            <ul class="cv-langs">
${languages.map((language) => `              <li><span>${esc(language.name)}</span><span class="lvl">${esc(language.level)}</span></li>`).join("\n")}
            </ul>
          </div>
        </section>
      </div>

      <footer class="cv-footer">
        <span>${esc(t.CV_INTERACTIVE)} ${esc(profile.site.url)}</span>
        <span class="cv-footer__hint">${esc(t.CV_PRINT_HINT)}</span>
      </footer>`;
}

main().catch((error) => {
  console.error(`\nbuild failed: ${error.message}\n`);
  process.exit(1);
});
