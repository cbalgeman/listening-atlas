"use strict";
// Native, offline-ready interface. Every musical claim comes from the archive API.
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const words = (value) => String(value || "").replace(/_/g, " ");
const uniq = (array) => [...new Set(array)];
const typeName = (type) =>
  ({
    release_group: "release",
    person: "musician",
    ensemble: "ensemble",
    composition: "composition",
    recording: "recording",
    release: "release",
    organization: "organization",
    genre: "genre",
    instrument: "instrument",
  })[type] || words(type);
const symbols = {
  person: "◉",
  ensemble: "⌘",
  release: "◌",
  release_group: "◌",
  recording: "♪",
  composition: "♮",
  instrument: "♩",
  organization: "□",
  genre: "◇",
};
const staticDemo = document.documentElement.dataset.demo === "static";
const state = {
  data: null,
  subject: "",
  view: "opportunities",
  catalog: {
    q: "",
    type: "album",
    year: "",
    mode: "cards",
    scope: "artist",
    limit: 36,
  },
  audit: {
    q: "",
    platform: "",
    confidence: "",
    priority: "",
    mechanism: "",
    status: "",
  },
};
const scopeCache = new Map();
const catalogScopes = new Map();
let entities = new Map(),
  evidence = new Map();
let focusIndex, focusController;
const entity = (id) => entities.get(id);
const name = (id) => entity(id)?.name || id || "Unspecified";
const focusName = ({id, version}) => entity(id)?.type === "composition"
  ? focusIndex.songTitle(id, version) : entity(id)?.name || "Page not found";
const byId = (id) => esc(name(id));
const year = (value) =>
  /^\d{4}/.test(String(value || "")) ? String(value).slice(0, 4) : "";
const date = (value) => {
  if (!value) return "Not recorded";
  const d = new Date(value);
  return Number.isNaN(d.valueOf())
    ? String(value)
    : d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: String(value).includes("T") ? undefined : "UTC",
      });
};
const safeURL = (value) => {
  try {
    const u = new URL(value);
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
};
const button = (id, label, cls = "") =>
  `<button type="button" class="${cls}" data-entity="${esc(id)}">${label}</button>`;
const empty = (title, body) =>
  `<div class="empty"><strong>${esc(title)}</strong>${esc(body)}</div>`;
const pill = (value, kind = "") =>
  `<span class="pill ${kind}">${esc(words(value || "not assessed"))}</span>`;
const evIds = (object) =>
  Array.isArray(object?.evidence) ? object.evidence : [];
const evText = (object) => {
  const n = evIds(object).length;
  return `${n} source${n === 1 ? "" : "s"}`;
};
const subjectEntity = () => entity(state.subject);
const relationsFor = (id) =>
  state.data.relations.filter((r) => r.subject === id || r.object === id);
function artistScope() {
  if (scopeCache.has(state.subject)) return scopeCache.get(state.subject);
  const ids = new Set([state.subject]);
  const subject = subjectEntity();
  if (subject?.type === "person")
    for (const r of state.data.relations)
      if (r.subject === state.subject && r.predicate === "member_of")
        ids.add(r.object);
  const assets = new Set(ids);
  for (const r of state.data.relations)
    if (
      ids.has(r.subject) &&
      [
        "primary_artist",
        "featured_artist",
        "credited_guest",
        "performer",
        "producer",
        "composer",
        "writer",
      ].includes(r.predicate)
    )
      assets.add(r.object);
  for (const r of state.data.relations)
    if (r.predicate === "edition_of" && assets.has(r.object))
      assets.add(r.subject);
  for (const r of state.data.relations)
    if (r.predicate === "has_track" && assets.has(r.subject))
      assets.add(r.object);
  for (const r of state.data.relations)
    if (r.predicate === "performance_of" && assets.has(r.subject))
      assets.add(r.object);
  scopeCache.set(state.subject, assets);
  return assets;
}
function pageHeader(number, title, description) {
  return `<header class="page-header"><div><span class="eyebrow">${esc(name(state.subject).toUpperCase())}</span><h1>${esc(title)}</h1><p class="description">${esc(description)}</p></div></header>`;
}
function heading(title, href, label) {
  return `<div class="section-heading"><h2>${esc(title)}</h2>${href ? `<a href="#${href}">${esc(label || "Explore")} <span aria-hidden="true">↗</span></a>` : ""}</div>`;
}
function entityRow(e, subtitle) {
  return button(
    e.id,
    `<span class="entity-symbol" aria-hidden="true">${symbols[e.type] || "◇"}</span><span><strong>${esc(e.name)}</strong><span class="subtle" style="display:block">${esc(subtitle || [typeName(e.type), year(e.date)].filter(Boolean).join(" / "))}</span></span><span class="arrow" aria-hidden="true">↗</span>`,
    "entity-row entity-button",
  );
}
const isRelease = (record) =>
  ["release", "release_group"].includes(record.type);
function catalogLabel(record, edition = false) {
  if (!isRelease(record)) return typeName(record.type);
  const label = focusIndex.releaseLabel(record);
  return edition && record.type === "release" ? `${label} · edition` : label;
}
function overview() {
  const e = subjectEntity();
  const data = focusIndex.focus(e.id);
  const projects = data.projects || [];
  const description = e.attributes?.career_summary || e.description;
  const periods = new Map();
  const albums = data.albums.filter(
    (a) => focusIndex.isArtistAlbum(a) && focusIndex.isDiscoverable(a),
  );
  for (const album of albums) {
    const y = Number(year(album.date));
    if (!y) continue;
    const period = y < 2000 ? "before2000" : `${Math.floor(y / 10) * 10}s`;
    periods.set(period, (periods.get(period) || 0) + 1);
  }
  const chronology = [...periods]
    .map(
      ([period, count]) =>
        `<a href="${esc(focusLink(e.id, { lens: "albums", era: period }))}"><strong>${period === "before2000" ? "Before 2000" : period}</strong><small>${count} ${count === 1 ? "album" : "albums"}</small></a>`,
    )
    .join("");
  const evidenceLink = `<button class="quiet-link" data-evidence="${esc(evIds(e).join(","))}">Artist sources ↗</button>`;
  return `<header class="discovery-heading artist-heading"><span class="eyebrow">${esc(typeName(e.type))}</span>
    <h1>${esc(e.name)}</h1>${description ? `<p>${esc(description)}</p>` : ""}
    <a class="button primary" href="${esc(focusLink(e.id))}">Explore the map →</a> ${evidenceLink}</header>
    <section class="browse-selection">${heading("Albums", "catalog", "Browse catalog")}${albumShelf(e.id)}</section>
    <div class="artist-stats">
      <a href="${esc(focusLink(e.id, { lens: "albums" }))}"><strong>${albums.length}</strong>Artist albums</a>
      <a href="${esc(focusLink(e.id, { lens: "songs" }))}"><strong>${data.recordings.length}</strong>Recordings</a>
      <a href="${esc(focusLink(e.id, { lens: "collaborators" }))}"><strong>${data.collaborators.filter(c => c.sharedCount > 0).length}</strong>${e.type === "person" ? "Fellow performers" : "Credited musicians"}</a>
    </div>
    ${e.type === "person" ? `<div class="artist-chips"><a href="${esc(focusLink(e.id, {lens:"albums", role:"producer", releaseType:"all", groupBy:"band"}))}">Production credits by artist ↗</a><a href="${esc(focusLink(e.id, {lens:"songs", role:"composer"}))}">Compositions ↗</a><a href="${esc(focusLink(e.id, {lens:"songs", audio:"playable"}))}">Recordings to hear now ↗</a></div>` : ""}
    ${chronology ? `<section>${heading("Albums over time")}<div class="overview-timeline">${chronology}</div></section>` : ""}
    ${
      projects.length
        ? `<section>${heading(e.type === "ensemble" ? "Musicians" : "Projects")}
      <div class="artist-chips">${[
        ...new Map(projects.map((p) => [p.id, p])).values(),
      ]
        .map(
          (person) =>
            `<a href="${esc(focusLink(person.id))}">${esc(person.name)} <span aria-hidden="true">→</span></a>`,
        )
        .join("")}</div></section>`
        : ""
    }
    ${staticDemo ? "" : `<div class="overview-bottom"><a href="#audit">Attribution audit (${data.findings.length}) ↗</a><a href="#exports">Research & exports ↗</a></div>`}`;
}
function option(value, label, current) {
  return `<option value="${esc(value)}"${String(value) === String(current) ? " selected" : ""}>${esc(label)}</option>`;
}
function catalogScope() {
  if (catalogScopes.has(state.subject)) return catalogScopes.get(state.subject);
  const ids = new Set(artistScope());
  const artist = focusIndex.focus(state.subject);
  for (const item of [...artist.albums, ...artist.recordings, ...artist.songs])
    ids.add(item.id);
  for (const id of [...ids]) {
    if (entity(id)?.type === "release") ids.add(focusIndex.familyOf(id));
  }
  catalogScopes.set(state.subject, ids);
  return ids;
}
// Prime just the first row while the reader is on the home page. Reuse
// browser caching and skip this entirely on metered / reduced-data links.
let jacketsWarmed = false;
function warmCatalog() {
  if (jacketsWarmed || navigator.connection?.saveData ||
      /2g/.test(navigator.connection?.effectiveType || "") || !window.ListeningAtlas?.studio) return;
  jacketsWarmed = true;
  for (const {id} of window.ListeningAtlas.studio.slice(-4)) {
    const url = window.albumArtwork?.[id]?.url;
    if (!url || !safeURL(url)) continue;
    const image = new Image();
    image.fetchPriority = "low";
    image.referrerPolicy = "no-referrer";
    image.src = url;
  }
}
function catalogItems() {
  const c = state.catalog,
    scope = catalogScope();
  const byMatch = c.q && focusIndex.searchRanker?.(c.q);
  function matchesType(e) {
    if (e.type === "playlist")
      return (!c.type || c.type === "playlist") && focusIndex.isDiscoverable(e);
    if (!isRelease(e))
      return (
        ["recording", "composition"].includes(e.type) &&
        (!c.type || c.type === e.type)
      );
    if (!focusIndex.isDiscoverable(e)) return false;
    if (c.type === "edition") return e.type === "release";
    // Each named release has one catalog entry. All its editions are accessible inside.
    if (e.type === "release" && focusIndex.familyOf(e.id) !== e.id)
      return false;
    return !c.type || focusIndex.releaseMatches(e, c.type);
  }
  const seenWorks = new Set();
  return state.data.entities
    .filter(
      (e) =>
        matchesType(e) &&
        (c.scope === "all" ||
          scope.has(e.id) ||
          (e.type === "release" && scope.has(focusIndex.familyOf(e.id)))) &&
        (!c.q || focusIndex.matchesQuery(e, c.q, catalogDate(e))) &&
        (!c.year || focusIndex.matchesYear(e, c.year)),
    )
    .sort(
      (a, b) =>
        (byMatch && byMatch(a,b)) ||
        (catalogDate(b) || "").localeCompare(catalogDate(a) || "") ||
        a.name.localeCompare(b.name),
    ).filter(e => {
      if (e.type !== "composition") return true;
      const key = (focusIndex.compositionIds?.(e.id) || [e.id]).join("|");
      if (seenWorks.has(key)) return false;
      seenWorks.add(key);
      return true;
    });
}
function catalogRelease(e) {
  return isRelease(e) && focusIndex.familyOf(e.id) === e.id
    ? focusIndex.albumCard(e.id) : e;
}
function catalogDate(e) {
  if (e.type === "composition" && !e.date) return focusIndex.datedSource(e.id)?.track.date;
  return e.type === "recording" ? focusIndex.track(e.id)?.date : catalogRelease(e).date;
}
function catalogDateLabel(e) {
  if (e.type === "composition" && !e.date) {
    const source = focusIndex.datedSource(e.id);
    if (source) {
      const {original,track:t} = source;
      return `${original ? "Original" : "Reference"} ${t.dateBasis === "session" ? "recorded" : "released"} ${t.date.slice(0,4)}`;
    }
  }
  const item = catalogRelease(e);
  return item.dateBasis === "session" ? `Recorded ${item.date}` : catalogDate(e);
}
function catalogContext(e) {
  if (e.type === "recording") {
    const track = focusIndex.track(e.id);
    const direct = track.artists || [];
    const artists = direct.length ? direct : track.releaseArtists || [];
    return [artists.map(artist => artist.name).join(" & ") + (!direct.length && artists.length ? " (release artist)" : ""),
      (track.albums || []).map(album => album.name).join(" / "),
      track.listeningHint,
      track.dateBasis === "session" ? `Session ${track.date}` :
        track.albumSession ? `Album sessions ${track.albumSession.split("/").join(" – ")} · Exact take date unknown` : "",
      track.releaseDate ? `Release ${track.releaseDate}${track.dateBasis === "release" && !track.albumSession ? " · Session date unknown" : ""}` : "",
      !track.date && !track.albumSession ? "Date not documented" : ""].filter(Boolean).join(" · ");
  }
  if (e.type === "composition") {
    const song = focusIndex.song(e.id);
    const ids = song.works.length;
    const probable = song.identityLinks.some(link => ["inferred", "probable"].includes(link.detail?.identity_status || link.detail?.match_status));
    return [song.writers.map(writer => writer.name).join(" & "), 
      ids > 1 ? `${ids} separate source identities${probable ? "; probable composition identity" : ""}` : ""].filter(Boolean).join(" · ");
  }
  if (isRelease(e)) return [focusIndex.billing(e.id), catalogDateLabel(e)].filter(Boolean).join(" · ");
  return e.date || "";
}
function catalogVersions(e) {
  if (!["recording", "composition"].includes(e.type)) return "";
  const song = focusIndex.song(e.id);
  const target = e.type === "composition" ? e.id : focusIndex.track(e.id)?.works?.[0]?.id || song.possibleCompositionId;
  if (!target) return "";
  const work = target === e.id ? song : focusIndex.song(target);
  const info = focusIndex.versionSummary(work.interpretations);
  if (!info.main.length) return "";
  const label = song.possibleCompositionId ? "Possible match · " + info.description : info.link;
  return `<a class="mf-link" href="${esc(focusLink(target, { scope: "all", version:e.type === "recording" ? e.id : "" }))}">${esc(label)} ↗</a>`;
}
function catalog() {
  const c = state.catalog,
    items = catalogItems();
  return (
    pageHeader(
      "03",
      "Catalog explorer",
      "Start with artist albums. Change record type to find songs, compositions, singles or compilations.",
    ) +
    `<div class="toolbar"><label class="field search">SEARCH THE CATALOG<input id="catalog-q" type="search" placeholder="Search a title, year or description…" value="${esc(c.q)}"></label><label class="field">RECORD TYPE<select id="catalog-type">${option("", "All record types", c.type)}${focusIndex.releaseTypes
      .filter((t) => t.value !== "all")
      .map((t) => option(t.value, t.label, c.type))
      .join(
        "",
      )}${option("recording", "Recordings", c.type)}${option("composition", "Compositions", c.type)}${option("edition", "Release editions", c.type)}</select></label><label class="field">RECORDED OR RELEASED<input id="catalog-year" type="text" inputmode="numeric" maxlength="4" placeholder="Any year" value="${esc(c.year)}"></label><label class="field">SCOPE<select id="catalog-scope">${option("artist", "Artist & ensembles", c.scope)}${option("all", "Whole archive", c.scope)}</select></label></div><div class="results-summary"><span role="status">${items.length} ${items.length === 1 ? "match" : "matches"} · ${c.scope === "all" ? "whole archive" : esc(name(state.subject)) + " & associated ensembles"}</span><div class="view-options"><button class="button small" id="catalog-cards" aria-pressed="${c.mode === "cards"}">Cards</button><button class="button small" id="catalog-table" aria-pressed="${c.mode === "table"}">List</button></div></div><div id="catalog-results">${catalogResults(items)}</div>`
  );
}
function catalogResults(items) {
  const total = items.length;
  items = items.slice(0, state.catalog.limit);
  const more =
    total > items.length
      ? `<div class="button-row section-space"><button id="catalog-more" class="button">Show ${Math.min(36, total - items.length)} more ↓</button><span class="fine">Showing ${items.length} of ${total} matches.</span></div>`
      : "";
  if (!items.length)
    return empty(
      "No records match this selection",
      "Try another title, remove a filter or switch to the whole archive.",
    );
  if (state.catalog.mode === "table")
    return `<div class="table-wrap"><table><thead><tr><th scope="col">TITLE / CONTEXT</th><th scope="col">TYPE</th><th scope="col">DATE</th><th scope="col">EVIDENCE</th></tr></thead><tbody>${items.map((e) => `<tr><td>${button(e.id, esc(e.name), "table-title")}<div class="fine">${esc(catalogContext(e))}</div>${catalogVersions(e)}</td><td>${esc(catalogLabel(e, state.catalog.type === "edition"))}</td><td>${esc(catalogDateLabel(e) || "Undated")}</td><td>${evText(e)}</td></tr>`).join("")}</tbody></table></div>${more}`;
  return `<div class="catalog-grid">${items
    .map((e, i) => {
      let jacket = null;
      if (["release", "release_group"].includes(e.type)) jacket = e.id;
      if (e.type === "recording")
        jacket = focusIndex.track(e.id)?.representativeAlbum?.id;
      return `<article class="catalog-entry">${button(
        e.id,
        `${coverTile(jacket || e.id, "", i < 6)}
      <span class="eyebrow">${esc(catalogLabel(e, state.catalog.type === "edition"))}</span><h3>${esc(e.name)}</h3>
      <span class="card-meta">${esc(catalogContext(e))}</span>`,
        "catalog-card",
      )}${catalogVersions(e)}</article>`;
    })
    .join("")}</div>${more}`;
}
function findingInScope(f) {
  return !f.artist || f.artist === state.subject || artistScope().has(f.asset);
}
function auditItems() {
  const a = state.audit;
  return state.data.findings.filter(
    (f) =>
      findingInScope(f) &&
      (!a.q ||
        `${name(f.asset)} ${f.category} ${f.observed} ${f.recommended}`
          .toLowerCase()
          .includes(a.q.toLowerCase())) &&
      ["platform", "confidence", "priority", "mechanism", "status"].every(
        (k) => !a[k] || String(f[k]) === a[k],
      ),
  );
}
function audit() {
  const a = state.audit,
    items = auditItems();
  const all = state.data.findings.filter((f) => findingInScope(f));
  return (
    pageHeader(
      "04",
      "Attribution audit",
      "Compare what sources establish with what platforms actually expose. Reviewable evidence, clear uncertainty, practical correction paths.",
    ) +
    `<div class="callout warm"><strong>Not visible does not mean missing.</strong> An inaccessible platform, ensemble-level billing or absence from a member’s primary discography does not establish an attribution error. Corrections are prepared for authorized human review.</div><div class="toolbar"><label class="field search">SEARCH FINDINGS<input id="audit-q" type="search" placeholder="Title, attribution or recommendation…" value="${esc(a.q)}"></label>${[
      "platform",
      "confidence",
      "priority",
      "mechanism",
      "status",
    ]
      .map(
        (k) =>
          `<label class="field">${esc(k.toUpperCase())}<select id="audit-${k}">${option("", "All " + words(k), a[k])}${uniq(
            all.map((f) => f[k]).filter(Boolean),
          )
            .sort()
            .map((v) => option(v, words(v), a[k]))
            .join("")}</select></label>`,
      )
      .join(
        "",
      )}</div><div class="results-summary"><span role="status">${items.length} findings match this selection</span><a href="/api/export/findings.csv" download>Export full report ↓</a></div><div id="audit-results">${auditResults(items)}</div><section class="panel section-space"><span class="eyebrow">ENTITY RESOLUTION</span><h3>Manual identity review</h3><p>Ambiguous artist matches are held for review. A shared name is not sufficient evidence to merge two musicians.</p>${
      state.data.review_queue.length
        ? state.data.review_queue
            .slice(0, 24)
            .map(
              (r, index) =>
                `<div class="evidence-card"><strong>${esc(typeof r === "string" ? r : r.title || r.name || r.reason || r.category || "Identity review")}</strong><p>${esc(typeof r === "string" ? "Source details require review" : detailText(Object.fromEntries(Object.entries(r).filter(([k]) => !["evidence", "original_value", "normalized_value"].includes(k)))))}</p><button class="button small" data-queue="${index}">Inspect review record ↗</button></div>`,
            )
            .join("")
        : empty(
            "No identity cases in the current queue",
            "This queue only reflects cases produced by completed ingestion and resolution runs.",
          )
    }</section>`
  );
}
function auditResults(items) {
  return (
    items
      .map(
        (f) =>
          `<article class="finding"><div class="finding-head"><div><span class="eyebrow">${esc(f.platform || "PLATFORM UNSPECIFIED")} / ${esc(words(f.category))}</span><h3>${esc(name(f.asset))}</h3></div><div>${pill(f.status, /suspect|unverif|unavail|unknown/.test(f.status) ? "unknown" : "")} ${pill(f.priority || "unprioritized", /high|critical/.test(f.priority) ? "warning" : "")}</div></div><div class="finding-grid"><div><span class="eyebrow">OBSERVED ATTRIBUTION</span><p>${esc(f.observed || "Not inspectable")}</p></div><div><span class="eyebrow">RECOMMENDATION</span><p>${esc(f.recommended || "Further source review required")}</p></div></div><div class="results-summary"><span>${esc(words(f.confidence))} confidence · ${esc(f.owner || "Owner not determined")} · ${esc(words(f.effort || "effort unestimated"))}</span><button class="button small" data-finding="${esc(f.id)}">Evidence & correction route ↗</button></div></article>`,
      )
      .join("") ||
    empty(
      "No findings match this view",
      "No discrepancy has been established by this empty result. Coverage and platform access remain limited.",
    )
  );
}
const exportsList = [
  [
    "catalog",
    "Canonical catalog",
    "All canonical tables in one portable bundle. Includes source provenance and separate entity types.",
  ],
  [
    "contributors",
    "Track-level contributors",
    "Documented performer, composer and producer relationships.",
  ],
  [
    "findings",
    "Attribution findings",
    "Observed credits, recommendations, status and remediation owners.",
  ],
  [
    "songdna",
    "SongDNA review worklist",
    "For authorized manual review and editing only. This file is not a bulk submission interface.",
  ],
  [
    "distributor",
    "Distributor correction worklist",
    "Evidence-backed proposed changes for a distributor or label to review.",
  ],
  [
    "identities",
    "Cross-platform artist identities",
    "Artist identifiers and source-reported profile links, with provenance.",
  ],
  [
    "summaries",
    "Evidence-backed artist summaries",
    "Structured summaries generated from the current archive.",
  ],
  [
    "ddex",
    "DDEX-oriented mapping",
    "Canonical mapping tables for downstream work. Not a validated DDEX delivery message.",
  ],
  [
    "relations",
    "Musical relationships",
    "The connections between people, ensembles, works and recordings.",
  ],
  [
    "release_tracks",
    "Release track placement",
    "Recordings and their disc and track positions on indexed releases.",
  ],
  [
    "evidence",
    "Source evidence",
    "Source links, retrieval dates, original values and normalization.",
  ],
];
function exportsView() {
  const sourceGroups = new Map();
  for (const e of state.data.evidence) {
    const key = e.source || "Unspecified source";
    if (!sourceGroups.has(key)) sourceGroups.set(key, []);
    sourceGroups.get(key).push(e);
  }
  return (
    pageHeader(
      "06",
      "Exports & sources",
      "Portable catalog data, transparent source records and correction worklists. Exports reflect the complete current archive, across artists.",
    ) +
    `<section class="panel"><h2 style="font:normal 25px var(--serif);margin:0">Research reports</h2><p>Read the source assessment, reviewed recording queue and outstanding gaps.</p><nav class="report-links" aria-label="Research reports"><a href="/api/reports/priority-recordings" target="_blank" rel="noopener noreferrer">Priority recording review ↗</a><a href="/api/reports/findings" target="_blank" rel="noopener noreferrer">Research findings ↗</a><a href="/api/reports/source-assessment" target="_blank" rel="noopener noreferrer">Source assessment ↗</a><a href="/api/reports/core-inventory" target="_blank" rel="noopener noreferrer">Core album inventory ↗</a><a href="/api/reports/artwork" target="_blank" rel="noopener noreferrer">Album cover sources ↗</a></nav></section><div class="export-grid">${exportsList.map(([key, title, description]) => `<section class="panel"><span class="eyebrow">${key === "catalog" ? "FULL ARCHIVE" : "RESEARCH DATASET"}</span><h3>${title}</h3><p>${description}</p><div class="export-links">${["csv", "json", "parquet"].map((format) => `<a download href="/api/export/${key === "catalog" ? "catalog.zip?format=" + format : key + "." + format}">${format.toUpperCase()}${key === "catalog" ? " ZIP" : ""} ↓</a>`).join("")}</div></section>`).join("")}</div><section class="section-space">${heading("What is actually in the archive")}<div class="panel"><div class="coverage-grid">${Object.entries(
      state.data.coverage,
    )
      .filter(([, v]) => typeof v === "number")
      .map(
        ([k, v]) =>
          `<div><strong>${v.toLocaleString()}</strong><span>${esc(words(k))}</span></div>`,
      )
      .join(
        "",
      )}</div><p>Observed counts only. The project’s coverage targets are not substitutes for source records.</p></div></section><section class="section-space">${heading("The source ledger")}<div class="panel">${
      [...sourceGroups]
        .map(
          ([source, records]) =>
            `<div class="source-row"><div><strong class="small">${esc(source)}</strong><br><button class="button small" data-evidence="${esc(
              records
                .slice(0, 12)
                .map((e) => e.id)
                .join(","),
            )}" style="margin-top:6px">Inspect source sample (${Math.min(12, records.length)} of ${records.length}) ↗</button></div><span class="fine">Latest retrieval: ${esc(
              date(
                records
                  .map((e) => e.retrieved_at)
                  .filter(Boolean)
                  .sort()
                  .at(-1),
              ),
            )}</span></div>`,
        )
        .join("") ||
      empty(
        "No sources indexed",
        "Source records will appear after a successful ingestion.",
      )
    }</div></section>`
  );
}
function detailText(value) {
  if (value == null) return "";
  if (typeof value !== "object") return String(value);
  return Object.entries(value)
    .map(
      ([k, v]) =>
        `${words(k)}: ${typeof v === "object" ? JSON.stringify(v) : v}`,
    )
    .join(" · ");
}
function evidenceHTML(ids) {
  const total = uniq(ids).length;
  ids = uniq(ids).slice(0, 12);
  if (!ids.length)
    return empty(
      "No supporting source is indexed",
      "Treat this record as unverified until source evidence is attached.",
    );
  return (
    uniq(ids)
      .map((id) => {
        const e = evidence.get(id);
        if (!e)
          return `<div class="evidence-card">Source record ${esc(id)} could not be resolved.</div>`;
        const url = safeURL(e.url);
        return `<article class="evidence-card"><div class="finding-head"><strong>${esc(e.source || "Unspecified source")}</strong>${pill(e.status, /infer|unknown|unverif/.test(e.status) ? "unknown" : "")}</div>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open original source ↗</a>` : `<span class="subtle">No public source URL recorded</span>`}<dl><dt>Retrieved</dt><dd>${esc(date(e.retrieved_at))}</dd><dt>Confidence</dt><dd>${esc(words(e.confidence || "Not assessed"))}</dd></dl>${staticDemo ? "" : `<details class="technical-detail" data-original="${esc(id)}"><summary>Original source data</summary><pre></pre></details>`}</article>`;
      })
      .join("") +
    (total > 12
      ? `<p class="fine">Showing 12 of ${total} sources. Open a specific credit to see its sources.</p>`
      : "")
  );
}
document.addEventListener("toggle", async event => {
  const box = event.target;
  if (!box.open || !box.dataset?.original) return;
  const pre = box.querySelector("pre");
  if (pre.dataset.loaded || pre.dataset.loading) return;
  pre.dataset.loading = "true";
  try {
    const response = await fetch("api/evidence/" + encodeURIComponent(box.dataset.original));
    if (!response.ok) throw new Error();
    pre.textContent = JSON.stringify((await response.json()).original_value, null, 2);
    pre.dataset.loaded = "true";
  } catch {
    pre.textContent = "Source detail could not be loaded. Reopen to retry.";
  } finally {
    delete pre.dataset.loading;
  }
}, true);
function showDialog(html) {
  $("#detail-content").innerHTML = html;
  const dialog = $("#detail");
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $("#close-detail").focus();
}
function showEntity(id) {
  const record = entity(id);
  if (!record || !focusIndex.isDiscoverable(record)) return;
  if (
    [
      "person",
      "ensemble",
      "release",
      "release_group",
      "recording",
      "composition",
    ].includes(record.type)
  ) {
    if ($("#detail").open) $("#detail").close();
    if (focusController) focusController.open(id);
    else location.hash = focusLink(id);
    return;
  }
  const links = relationsFor(id)
    .map((r) => entity(r.subject === id ? r.object : r.subject))
    .filter((e) => e && focusIndex.isDiscoverable(e));
  const uniqueLinks = [...new Map(links.map((e) => [e.id, e])).values()];
  showDialog(`<h2 id="detail-title">${esc(record.name)}</h2>
    <div class="artist-chips">${uniqueLinks.map((e) => button(e.id, esc(e.name))).join("")}</div>
    <details><summary>Sources</summary>${evidenceHTML(evIds(record))}</details>`);
}
function showFinding(id) {
  const f = state.data.findings.find((f) => f.id === id);
  if (!f) return;
  showDialog(
    `<span class="eyebrow">ATTRIBUTION RESEARCH / ${esc(f.platform)}</span><h2 id="detail-title">${esc(words(f.category))}</h2><p>${esc(name(f.asset))} · ${esc(name(f.artist))}</p><p>${pill(f.status)} ${pill(f.confidence + " confidence")} ${pill(f.priority)}</p><div class="finding-grid"><div><span class="eyebrow">OBSERVED</span><p>${esc(f.observed)}</p></div><div><span class="eyebrow">RECOMMENDED</span><p>${esc(f.recommended)}</p></div></div><h3>Correction route</h3><p class="detail-description">${esc(words(f.mechanism))}</p><dl class="detail-rel"><dt>Likely owner</dt><dd>${esc(f.owner || "Undetermined")}</dd><dt>Effort</dt><dd>${esc(f.effort || "Not estimated")}</dd></dl><div class="callout warm">This is a proposed research action. No correction is submitted and no external account is modified by this archive.</div><h3>Supporting evidence</h3>${evidenceHTML(evIds(f))}`,
  );
}

function showQueue(index) {
  const record = state.data.review_queue[index];
  if (record == null) return;
  const fields = typeof record === "object" ? record : { reason: record };
  showDialog(
    `<span class="eyebrow">MANUAL IDENTITY REVIEW</span><h2 id="detail-title">Review record</h2>${Object.entries(
      fields,
    )
      .filter(([k]) => k !== "evidence")
      .map(
        ([key, value]) =>
          `<div class="detail-rel"><span>${esc(words(key))}</span><div>${Array.isArray(value) ? value.map((v) => (entity(v) ? button(v, byId(v)) : esc(detailText(v)))).join("<br>") : entity(value) ? button(value, byId(value)) : esc(detailText(value))}</div></div>`,
      )
      .join("")}<h3>Supporting evidence</h3>${evidenceHTML(evIds(record))}`,
  );
}

function showRelatedContext(id) {
  const tags = relationsFor(id)
    .filter(
      (r) => r.subject === id && ["plays", "has_genre"].includes(r.predicate),
    )
    .map((r) => entity(r.object))
    .filter(Boolean);
  const uniqueTags = [...new Map(tags.map((e) => [e.id, e])).values()];
  $("#related-context").innerHTML = uniqueTags.length
    ? `<details class="other-paths"><summary>Instruments & styles</summary><div class="artist-chips overview-facts">${uniqueTags.map((e) => button(e.id, esc(e.name))).join("")}</div></details>`
    : "";
}
const pageControl = "a[href],button,summary,input,select,textarea";
const pageDetails = "#content details,#focus-stage details";
const atlasVisits = new Map();
const atlasVisitPrefix = `${Date.now()}-`;
let atlasVisit, atlasHash, atlasRestore, atlasTraversing, atlasVisitCount = 0;

function controlKey(node) {
  if (node.id) return node.id;
  const attributes = [...node.attributes]
    .filter(({name}) => /^(href|name|data-.+)$/.test(name))
    .map(({name,value}) => [name,value]);
  const group = node.closest("[data-track],[data-recs],[data-tg-release],[data-version-row]");
  const context = group && [group.dataset.track,group.dataset.recs,group.dataset.tgRelease,group.dataset.versionRow];
  const label = node.tagName === "DETAILS" ? node.querySelector(":scope > summary")?.textContent.trim() : node.textContent.trim();
  return JSON.stringify([node.tagName,attributes,context,attributes.length ? "" : label]);
}
function locateControl(node) {
  if (node.id) return {id:node.id};
  const key = controlKey(node);
  const tag = node.tagName.toLowerCase();
  const matches = $$(tag).filter(target => controlKey(target) === key);
  return {tag,key,at:matches.indexOf(node)};
}
function isVisibleControl(node) {
  if (!node || node.disabled || !node.getClientRects().length ||
      node.closest("[hidden],[inert],dialog:not([open])")) return false;
  const visible = node.checkVisibility ? node.checkVisibility({visibilityProperty:true,checkVisibilityCSS:true}) :
    window.getComputedStyle(node).visibility === "visible";
  if (!visible) return false;
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    if (parent.matches("details:not([open])") && !parent.querySelector(":scope > summary")?.contains(node)) return false;
  }
  return true;
}
function rememberAtlasControl(event) {
  if (!atlasVisit || !event.isTrusted || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
  const node = event.target.closest?.(pageControl);
  if (!node) return;
  const visit = atlasVisits.get(atlasVisit) || {};
  visit.control = node.closest("dialog") ? null : locateControl(node);
  atlasVisits.set(atlasVisit, visit);
  if (node.matches("a[href^='#']") && node.hash !== location.hash) saveAtlasPage();
}
function saveAtlasPage(rememberPlayer = false) {
  if (!atlasVisit) return;
  const visit = atlasVisits.get(atlasVisit) || {};
  const sections = $$(pageDetails).map(node => ({key:controlKey(node),open:node.open}));
  Object.assign(visit, {
    scroll:window.scrollY,
    sections,
    era:$(".at-filter [aria-pressed=true]")?.dataset.era,
    focus:focusController?.snapshot(),
    pair:state.view === "discover" ? window.AtlasJourney.snapshot() : null,
  });
  if (rememberPlayer || visit.player || state.view === "discover") visit.player = {
    id:window.MusicPlayback.currentId(),
    minimized:$("#music-player")?.dataset.minimized === "true",
  };
  atlasVisits.set(atlasVisit, visit);
}
function markAtlasPage() {
  const navigation = window.history;
  if (!navigation) return;
  atlasVisit = navigation.state?.atlasVisit;
  if (!atlasVisit) {
    atlasVisit = atlasVisitPrefix + ++atlasVisitCount;
    navigation.replaceState({...navigation.state,atlasVisit}, "");
  }
  if (navigation.scrollRestoration === "auto") navigation.scrollRestoration = "manual";
  atlasHash = location.hash;
}
function restoreAtlasPage(saved) {
  if (!saved) return;
  if (saved.player?.id && saved.player.id === window.MusicPlayback.currentId())
    window.MusicPlayback.minimize(saved.player.minimized);
  const sections = new Map();
  for (const {key,open} of saved.sections || []) {
    if (!sections.has(key)) sections.set(key, []);
    sections.get(key).push(open);
  }
  for (const node of $$(pageDetails)) {
    const open = sections.get(controlKey(node))?.shift();
    if (open !== undefined && node.open !== open) node.open = open;
  }
  const visit = atlasVisit;
  requestAnimationFrame(() => {
    if (atlasVisit !== visit) return;
    if (Number.isFinite(saved.scroll)) {
      window.scrollTo(0,saved.scroll);
      delete saved.scroll;
      const entry = window.history.state;
      if (Number.isFinite(entry?.atlasOrigin?.scroll) || Number.isFinite(entry?.musicFocus?.scroll)) {
        const snapshot = {...entry};
        for (const key of ["atlasOrigin","musicFocus"]) {
          if (!Number.isFinite(snapshot[key]?.scroll)) continue;
          snapshot[key] = {...snapshot[key]};
          delete snapshot[key].scroll;
        }
        window.history.replaceState(snapshot, "");
      }
    }
    const control = saved.control?.id ? document.getElementById(saved.control.id) :
      saved.control && $$(saved.control.tag).filter(node => controlKey(node) === saved.control.key)[saved.control.at];
    const heading = $("#focus-stage:not([hidden]) h1") || $("#content h1");
    const target = isVisibleControl(control) ? control : heading;
    if (target === heading) heading?.setAttribute("tabindex", "-1");
    target?.focus({preventScroll:true});
  });
}
function atlasPageTitle() {
  if (state.view === "opportunities") return "Atlas";
  const heading = $("#focus-stage:not([hidden]) h1") || $("#content h1");
  return heading?.textContent.trim() || document.title.split(" · Listening Atlas")[0];
}
function openAtlasPage(hash, pairBack, prepare) {
  if (hash === location.hash) return;
  saveAtlasPage(Boolean(pairBack));
  if (prepare?.() === false) return;
  window.history.pushState(pairBack ? {pairBack} : null, "", hash);
  route();
}
window.AtlasNavigation = {open:openAtlasPage, save:saveAtlasPage, title:atlasPageTitle};

function render() {
  if (!state.data) return;
  const views = {
    overview,
    catalog,
    audit,
    opportunities: window.ListeningAtlas.home,
    discover: window.AtlasJourney.render,
    together: () => window.AtlasTogether.render(focusIndex),
    pathways: opportunities,
    exports: exportsView,
  };
  const mapOpen = state.view === "dna";
  const home = state.view === "opportunities";
  const discover = state.view === "discover";
  document.body.classList.toggle("aj-open", discover);
  document.body.classList.toggle("at-home", home);
  document.body.classList.toggle("at-map", mapOpen);
  document.body.classList.toggle("at-together", state.view === "together");
  $(".sidebar").hidden = home || mapOpen || discover || state.view === "together";
  if (mapOpen) {
    if (focusController) focusController.sync(atlasRestore?.focus);
    else {
      $("#content").replaceChildren();
      focusController = window.MusicFocus.mount({
        container: $("#content"),
        stageContainer: $("#focus-stage"),
        graph: focusIndex,
        artworks: window.albumArtwork || {},
        initialId: state.subject,
        startingArtist: () => state.subject,
        restored: atlasRestore?.focus,
        managedNavigation: true,
        onEvidence: (ids) =>
          showDialog(`<h2 id="detail-title">Sources</h2>${evidenceHTML(ids)}`),
        onNavigate: id => {
          markAtlasPage();
          if (state.data.subjects.includes(id)) {
            state.subject = id;
            $("#subject").value = id;
          }
          showRelatedContext(id);
          const focus = focusPage(id);
          document.title = focusName(focus) + " · Listening Atlas";
          window.AtlasListening.page(id, state.view, focus.version);
        },
      });
    }
    showRelatedContext(focusController.getState().id);
  } else {
    $("#related-context").replaceChildren();
    focusController?.destroy();
    focusController = null;
    if ((staticDemo && ["exports", "audit"].includes(state.view)) || !Object.hasOwn(views, state.view)) state.view = "opportunities";
    const era = home && atlasRestore?.era;
    const upgraded = home && window.ListeningAtlas.finishOpening($("#content"), focusIndex);
    if (!upgraded) $("#content").innerHTML = home
      ? window.ListeningAtlas.home(focusIndex) : views[state.view]();
    if (discover) window.AtlasJourney.enter({restoring:Boolean(atlasRestore)});
    if (state.view === "together") window.AtlasTogether.wire($("#content"), focusIndex);
    if (home) {
      window.ListeningAtlas.wire($("#content"));
      if (window.requestIdleCallback) window.requestIdleCallback(warmCatalog);
      else window.setTimeout(warmCatalog, 300);
      if (era !== undefined) $(".at-filter [data-era='"+Number(era)+"']")?.click();
    }
  }
  $$("[data-view]").forEach((a) => {
    if (staticDemo && ["audit", "exports"].includes(a.dataset.view)) a.hidden = true;
    const active = a.dataset.view === state.view;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if ($("#audit-count")) $("#audit-count").textContent =
    state.data.findings.filter(findingInScope).length || "";
  const titles = {
    overview: "Artist overview",
    dna: "Explore",
    catalog: "Catalog",
    audit: "Attribution audit",
    opportunities: "Atlas",
    discover: "Follow the music",
    together: "Played together",
    pathways: "Discovery pathways",
    exports: "Exports & sources",
  };
  const focus = mapOpen ? focusPage(focusController.getState().id) : null;
  document.title = home ? "The Bad Plus · Listening Atlas" :
    (focus ? focusName(focus) : titles[state.view]) + " · Listening Atlas";
  window.AtlasListening.page(focus?.id || "", state.view, focus?.version);
  window.MusicPlayback.syncComposition();
  if (!mapOpen) window.AtlasResonance?.paint(state.view);
}
function focusPage(id) {
  return {id, version:$("#focus-stage .av-picker")?.dataset.avChosen || ""};
}
function route() {
  if (!state.data) return showOpening();
  const shared = location.hash.startsWith("#discover?");
  const fragment = shared ? "discover" : location.hash.startsWith("#together?") ? "together" : location.hash.slice(1);
  const alias = window.ListeningAtlas.destination(location.hash);
  const currentId = alias || new URLSearchParams(fragment).get("focus");
  if (currentId && state.data.subjects.includes(currentId)) {
    state.subject = currentId;
    $("#subject").value = currentId;
  }
  const previous = state.view;
  if (fragment === "discover" || previous === "discover") window.AtlasJourney.route(location.hash, atlasRestore?.pair);
  if (previous === "discover" && fragment !== "discover") window.MusicPlayback.minimize(true);
  state.view = alias || fragment.startsWith("focus=")
    ? "dna"
    : fragment || "opportunities";
  if (state.view !== "dna" && !["catalog","audit","overview","pathways","exports","discover","together"].includes(state.view))
    state.view = "opportunities";
  const openingHome = state.view === "opportunities" && $("#content").querySelector("[data-opening-home]");
  if (!atlasRestore && !openingHome && (state.view !== "dna" || previous !== "dna" || alias)) window.scrollTo(0, 0);
  if (state.view === "dna" && previous !== "dna" && previous && !history.state?.musicFocus)
    history.replaceState({...history.state, atlasEntry:true}, "");
  render();
  markAtlasPage();
  restoreAtlasPage(atlasRestore);
  atlasRestore = null;
  atlasTraversing = false;
}
function updateInput(element, callback) {
  const {id, value, selectionStart, selectionEnd, selectionDirection} = element;
  const normalize = id === "catalog-year" ? text => text.replace(/\D/g, "").slice(0, 4) : text => text;
  if (id.startsWith("catalog-")) state.catalog.limit = 36;
  callback(normalize(value));
  render();
  const next = document.getElementById(id);
  if (next) {
    next.focus({preventScroll:true});
    if (selectionStart != null)
      next.setSelectionRange(normalize(value.slice(0, selectionStart)).length,
        normalize(value.slice(0, selectionEnd)).length, selectionDirection);
  }
}
document.addEventListener("input", (event) => {
  const el = event.target;
  if (el.id === "finder-input") {
    finderLimit = 30;
    $("#finder-results").scrollTop = 0;
    showSearchResults();
  }
  if (el.id === "catalog-year")
    updateInput(el, (v) => (state.catalog.year = v));
  if (el.id === "catalog-q") updateInput(el, (v) => (state.catalog.q = v));
  if (el.id === "audit-q") updateInput(el, (v) => (state.audit.q = v));
});
document.addEventListener("change", (event) => {
  const el = event.target,
    id = el.id;
  if (id === "subject") {
    state.subject = el.value;
    if (focusController) {
      const current = focusController.getState();
      const prior = entity(current.id);
      const keepArtistFilter =
        prior && ["person", "ensemble"].includes(prior.type);
      focusController.open(
        el.value,
        keepArtistFilter
          ? {
              lens: current.lens,
              role: current.role,
              era: current.era,
              groupBy: current.groupBy,
              releaseType: current.releaseType,
              bandId: "",
            }
          : { bandId: "" },
      );
    } else if (state.view === "opportunities")
      location.hash = focusLink(el.value);
    else render();
    return;
  }
  if (
    id.startsWith("catalog-") &&
    ["type", "year", "scope"].includes(id.slice(8))
  )
    updateInput(el, (v) => (state.catalog[id.slice(8)] = v));
  if (id.startsWith("audit-"))
    updateInput(el, (v) => (state.audit[id.slice(6)] = v));
});
document.addEventListener("click", (event) => {
  if (event.target.closest("a.skip")) {
    event.preventDefault();
    $("#main").focus();
    $("#main").scrollIntoView();
    return;
  }
  const el = event.target.closest(
    "[data-entity],[data-evidence],[data-finding],[data-queue],#close-detail,#catalog-cards,#catalog-table,#catalog-more",
  );
  if (!el) return;
  if ("queue" in el.dataset) {
    showQueue(Number(el.dataset.queue));
    return;
  }
  if (el.dataset.entity) {
    showEntity(el.dataset.entity);
    return;
  }
  if ("evidence" in el.dataset) {
    showDialog(
      `<h2 id="detail-title">Source evidence</h2><p class="detail-description">Source assertions retain their retrieval dates, original values and review status.</p>${evidenceHTML(el.dataset.evidence.split(",").filter(Boolean))}`,
    );
    return;
  }
  if (el.dataset.finding) {
    showFinding(el.dataset.finding);
    return;
  }
  if (el.id === "close-detail") $("#detail").close();
  if (el.id === "catalog-more") {
    state.catalog.limit += 36;
    render();
  }
  if (el.id === "catalog-cards" || el.id === "catalog-table") {
    state.catalog.mode = el.id === "catalog-cards" ? "cards" : "table";
    render();
  }
});
$("#open-search").addEventListener("click", () => {
  finderLimit = 30;
  $("#finder-input").value = "";
  showSearchResults();
  $("#finder").showModal();
  window.AtlasAnalytics?.track("page_view", { view: "search" });
  $("#finder-input").focus();
});
$("#finder").addEventListener("close", () => {
  if ($("#finder-input").value.trim()) window.AtlasAnalytics?.track("search_used", {
    found: Boolean($("#finder-results .finder-result"))
  });
});
$("#close-search").addEventListener("click", () => $("#finder").close());
$("#finder-results").addEventListener("click", (event) => {
  if (event.target.closest("#more-search")) {
    const previous = finderLimit;
    finderLimit += 30;
    showSearchResults();
    $$("#finder-results .finder-result")[previous]?.focus();
    return;
  }
  const result = event.target.closest(".finder-result, a[href]");
  if (!result) return;
  if (
    result.hash &&
    focusController &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey
  ) {
    event.preventDefault();
    const id = new URLSearchParams(result.hash.slice(1)).get("focus");
    $("#finder").close();
    focusController.open(id, { bandId: "", scope: "all" });
  } else $("#finder").close();
});
document.addEventListener("keydown", (event) => {
  if (
    (event.metaKey || event.ctrlKey) &&
    event.key.toLowerCase() === "k" &&
    state.data
  ) {
    event.preventDefault();
    if (!document.querySelector("dialog[open]")) $("#open-search").click();
  }
  if ($("#finder").open && event.target === $("#finder-input")) {
    const first = $("#finder-results .finder-result");
    if (first && ["ArrowDown", "Enter"].includes(event.key)) {
      event.preventDefault();
      if (event.key === "ArrowDown") first.focus();
      else first.click();
    }
  }
});
document.addEventListener(
  "error",
  (event) => {
    const img = event.target;
    if (!img.matches?.(".sleeve img, .mf-sleeve img")) return;
    const fallback = img.dataset.fallback;
    if (fallback && safeURL(fallback) && img.src !== fallback) {
      delete img.dataset.fallback;
      img.src = fallback;
      return;
    }
    img.hidden = true;
    img.parentElement?.classList.add("mf-art-failed");
  },
  true,
);
document.addEventListener("click", rememberAtlasControl, true);
document.addEventListener("change", rememberAtlasControl, true);
function prepareAtlasTraversal(visit) {
  if (!state.data || !atlasVisit || visit === atlasVisit) return false;
  saveAtlasPage();
  atlasRestore = atlasVisits.get(visit) || null;
  atlasTraversing = true;
  return true;
}
window.addEventListener("popstate", event => {
  const visit = event.state?.atlasVisit;
  if (!prepareAtlasTraversal(visit)) return;
  requestAnimationFrame(() => {
    // Focus filters can create two history entries at the same address.
    // Those traversals have no hashchange to finish rendering the page.
    if (atlasTraversing && window.history.state?.atlasVisit === visit) route();
  });
});
window.addEventListener("hashchange", () => {
  const visit = window.history?.state?.atlasVisit;
  if (atlasVisit && atlasVisit === visit && atlasHash === location.hash) return;
  if (!atlasTraversing) prepareAtlasTraversal(visit);
  route();
});
$("#atlas-privacy").addEventListener("click", () => {
  const analytics = window.AtlasAnalytics;
  const active = analytics?.enabled();
  showDialog(`<section class="at-about"><h2 id="detail-title">Privacy</h2>
    <p>This browser remembers Listen later, your preferred service and up to 50 recent selections. Open Recent to revisit or clear them. Recent picks help vary the suggestions.</p>
    <p>${active ? "The Atlas uses PostHog to count section views, searches, saves, listening choices and preview starts the player can confirm. Temporary identifiers group activity within this tab. A suggestion can include the musician whose credit you followed. The Atlas sends no search text, visitor names, recording IDs or session replays. PostHog receives network information with requests." : "Atlas usage analytics are off on this site."}</p>
    ${active ? '<label><input type="checkbox" id="privacy-opt-out"> Turn off usage analytics on this browser</label><p id="privacy-status" role="status"></p>' : ""}
    <p>Artwork and music players connect to their respective services. They may receive information such as your IP address. Your music service controls playback and sign-in.</p></section>`);
  if (active) {
    const box = $("#privacy-opt-out");
    const sync = () => {
      box.checked = analytics.optedOut();
      $("#privacy-status").textContent = box.checked ? "Analytics are off. Browser privacy signals take priority." : "Analytics are on.";
    };
    box.addEventListener("change", () => { analytics.setOptOut(box.checked); sync(); });
    sync();
  }
});
$("#about-atlas").addEventListener("click", () => {
  showDialog(`<section class="at-about"><h2 id="detail-title">Listening Atlas · The Bad Plus</h2>
  <p>An independent, noncommercial guide made by a listener. Unaffiliated with The Bad Plus. Each ring on the cover represents a musician. Its width reflects time in the band. The dots beside each studio album show the standing lineup. Open the album for track credits, guests and other collaborators.</p>
  <p>The <a href="https://www.thebadplus.com/home">band’s site</a>, artist and label catalogs, liner notes and published credits supplement <a href="https://musicbrainz.org/">MusicBrainz</a>. The studio sequence uses the sleeve’s release years. Other editions and first releases can differ. The six careers are still being documented. A missing credit does not establish absence.</p>
  <p>Open Sources on a recording to check the evidence. Possible matches stay labeled. MusicBrainz core data is <a href="https://musicbrainz.org/doc/About/Data_License">CC0</a>. Supplemental MusicBrainz data and our adaptations of it are shared under <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/">CC BY-NC-SA 3.0</a>.</p>
  <p>Players connect to Apple Music, Bandcamp and Spotify. Availability varies by service, region and account. Your selected service is remembered in this browser. Audio and artwork belong to their respective rights holders.</p></section>`);
});
let openingFailed = false;
function showOpening() {
  const content = $("#content");
  document.body.classList.add("at-home");
  $("#status").hidden = true;
  if (location.protocol === "file:") {
    // Browsers restrict local JSON reads. The source page also needs /api/explore.
    const suffix = esc(location.search + location.hash);
    content.innerHTML = `<section class="at-opening"><h1>Listening Atlas</h1>
      <p>The catalog needs a web server. This file can’t load it on its own.</p>
      <a class="at-direct" href="http://127.0.0.1:8765/listening-atlas/tbp/${suffix}">Open local preview →</a>
      <a class="at-direct" href="https://cbalgeman.github.io/listening-atlas/tbp/${suffix}">Open the published Atlas ↗</a>
      <p>If the preview server is stopped, run <code>python3 -m http.server 8765 --bind 127.0.0.1 --directory output/atlas-two-repos</code> from the project folder.</p></section>`;
    return;
  }
  content.innerHTML = window.ListeningAtlas.opening(location.hash, openingFailed);
  window.ListeningAtlas.wire(content);
  content.querySelector("[data-atlas-retry]")?.addEventListener("click", init, {once:true});
}

// Keep both successful and still-pending reads across a retry. A failed
// response is evicted, and a change of catalog generation invalidates all.
const catalogFiles = new Map();
let useCompact = true;
function catalogFile(name, part = false, expectedHash = "") {
  if (catalogFiles.has(name)) return catalogFiles.get(name);
  const request = (async () => {
    const response = await fetch(name, {
      headers: { Accept: "application/json" }, cache:expectedHash && name.includes("?v=") ? "force-cache" : "no-cache",
      signal: globalThis.AbortSignal?.timeout?.(30000),
    });
    if (!response.ok) throw new Error(`Could not load ${name} (HTTP ${response.status})`);
    let data;
    if (expectedHash && globalThis.crypto?.subtle) {
      const bytes = await response.arrayBuffer();
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("");
      if (hex !== expectedHash) {
        catalogFiles.clear();
        throw new Error("The catalog changed while loading");
      }
      data = JSON.parse(new TextDecoder().decode(bytes));
    } else data = await response.json();
    if (part && !Array.isArray(data)) throw new Error("Incomplete catalog part");
    return data;
  })();
  catalogFiles.set(name, request);
  request.catch(() => {
    if (catalogFiles.get(name) === request) catalogFiles.delete(name);
  });
  return request;
}
async function fastCatalog() {
  const {catalog,connections}=document.documentElement.dataset;
  if (!useCompact || !staticDemo || !globalThis.crypto?.subtle ||
      ![catalog,connections].every(hash=>/^[a-f0-9]{64}$/.test(hash))) return null;
  const file = (name,hash)=>catalogFile(name+"?v="+hash.slice(0,16),false,hash);
  try {
    const [manifest,compact]=await Promise.all([
      file("catalog.json",catalog), file("catalog-connections-1.json",connections).catch(()=>null),
    ]);
    // The validated manifest is also usable with the standard hashed parts.
    catalogFiles.set("catalog.json",Promise.resolve(manifest));
    if (!compact) { useCompact=false; return null; }
    const [details,rows]=compact;
    if (!manifest.parts?.relations || !Array.isArray(details) || !Array.isArray(rows)) return null;
    const entities=manifest.entities;
    const relations=rows.map(([subject,predicate,object,evidence,code])=>{
      if (!details[code]) throw new Error("Missing relation details");
      return {subject:entities[subject].id,predicate,object:entities[object].id,evidence,detail:details[code]};
    });
    return {...manifest,relations,parts:{}};
  } catch {
    // Missing optional asset, stale CDN entry or mixed upload. Never combine
    // entity positions from one generation with relations from another.
    useCompact=false;
    return null;
  }
}
async function readCatalog() {
  const data = await fastCatalog() || {...await catalogFile(staticDemo ? "catalog.json" : "api/explore")};
  if (staticDemo && data.parts) {
    await Promise.all(Object.entries(data.parts).map(async ([key, names]) => {
      const parts = await Promise.all(names.map(name => catalogFile(name, true, data.partHashes?.[name])));
      data[key] = parts.flat();
    }));
    delete data.parts;
    delete data.partHashes;
  }
  catalogFiles.clear();
  for (const key of ["entities","relations","documents","proofs","subjects","identifiers"]) {
    if (!Array.isArray(data[key])) throw new Error("Incomplete catalog");
  }
  return data;
}
async function init() {
  openingFailed = false;
  showOpening();
  if (location.protocol === "file:") return;
  try {
    const data = await readCatalog();
    data.evidence = data.proofs.map(([id, ref, status, confidence, format]) => {
      const [source, url, retrieved_at] = data.documents[ref];
      return { id, source, url, retrieved_at, status, confidence, original_value: format ? {format} : undefined };
    });
    delete data.proofs;
    delete data.documents;
    for (const k of [
      "subjects",
      "entities",
      "relations",
      "identifiers",
      "evidence",
      "findings",
      "opportunities",
      "audience",
      "review_queue",
    ])
      if (!Array.isArray(data[k])) data[k] = [];
    data.coverage = data.coverage || {};
    data.entities = data.entities.map(window.ListeningAtlas.displayEntity);
    window.loadCatalogArtwork?.(data);
    focusIndex = window.createFocusIndex(data);
    // Catalog scope and the explorer must follow the same reviewed credits.
    state.data = { ...data, entities: [...focusIndex.entities.values()], relations: focusIndex.relations };
    window.MusicPlayback.init(focusIndex);
    window.AtlasAnalytics?.init();
    window.AtlasListening.init(focusIndex);
    window.AtlasResonance?.init(focusIndex);
    $("#open-search").disabled = false;
    entities = focusIndex.entities;
    evidence = new Map(data.evidence.map((e) => [e.id, e]));
    state.subject =
      data.subjects.find((id) => entities.has(id)) ||
      data.entities.find((e) => ["ensemble", "person"].includes(e.type))?.id ||
      "";
    $("#subject").innerHTML =
      data.subjects
        .filter((id) => entities.has(id))
        .map((id) => option(id, name(id), state.subject))
        .join("") || '<option value="">No artists indexed</option>';
    $("#subject").disabled = !data.subjects.length;
    $("#status").hidden = true;
    const latest = data.evidence.reduce((last, e) => e.retrieved_at > last ? e.retrieved_at : last, "");
    $("#freshness").textContent = latest
      ? `Latest source retrieval / ${date(latest)}`
      : "No retrieval dates recorded";
    state.view = "";
    route();
  } catch (error) {
    console.warn("Listening Atlas could not open the full catalog.", error);
    state.data = null;
    openingFailed = true;
    showOpening();
    $("#open-search").disabled = true;
    $("#subject").innerHTML = "<option>Archive unavailable</option>";
    $("#subject").disabled = true;
  }
}
init();
