"use strict";

// Editorial starting points refer to exact works, sessions, and album editions.
// Every stop opens the same focus explorer as a search result.
const pathwayIds = Object.freeze({
  band: "mb:b9bede5d-89b6-4c43-9c45-ca3930cf4db8",
  reid: "mb:9c2b04fd-0ba6-4fe1-88a1-988104a45b9f",
  dave: "mb:bf3349eb-c793-489e-92f1-b93d76b78560",
  street: "mb:07e53103-cabc-3dc3-bbd1-a475ccb76cf0",
  original: "mb:705c372a-b045-40a4-93e0-72954d24ccdd",
  originalPerformance: "mb:5770c16e-4763-4497-a866-9e7f35df2349",
  givePerformance: "mb:9f8a31e5-0aab-4de6-aa9b-983076587626",
  shadowsPerformance: "mb:7106fe59-ac6a-490b-b45d-bcbead640eb3",
  give: "mb:9980bd05-f20f-3690-abca-0f3fc6182931",
  shadows: "mb:bcfcd17d-27d3-4c03-9956-32f8c414fb98",
  solo: "release:ok-piano-digital",
  sun: "work:edn1208-2",
  quartet: "mb:f11f682c-87a3-4cca-81dd-91271a8734da",
  golden: "mb:c840549d-a271-40c3-8e14-295fb430f73a",
  ringing: "primary:dave-king-ringing:family",
});

function focusLink(id, opts = {}) {
  const query = new URLSearchParams({ focus: id });
  for (const [k, v] of Object.entries(opts)) {
    if (v) query.set(k, v);
  }
  return "#" + query.toString();
}

// A typographic tile remains underneath if a cover is unavailable or offline.
function coverTile(id, variant = "", eager = false, fallback = null) {
  const e = entity(id) || fallback;
  if (!e) return "";
  const item = window.albumArtwork?.[id];
  const source = item && safeURL(item.url);
  const hues = ["clay", "sea", "ink", "moss", "plum"];
  const hue =
    hues[
      Array.from(e.id).reduce((total, c) => total + c.charCodeAt(0), 0) %
        hues.length
    ];
  return `<span class="sleeve sleeve-${hue} ${variant}" data-jacket="${esc(id)}" aria-hidden="true">
    <span class="sleeve-type">${esc(e.name)}</span>
    ${source ? `<img src="${esc(source)}"${item.fallback ? ` data-fallback="${esc(item.fallback)}"` : ""}${eager ? ' fetchpriority="high"' : ""} alt="" referrerpolicy="no-referrer" loading="${eager ? "eager" : "lazy"}" decoding="async">` : ""}
  </span>`;
}

function pathwayCard(target, title, subtitle, coverId, options) {
  if (!entity(target)) return "";
  return `<a class="route-card" href="${esc(focusLink(target, options))}">
    ${coverTile(coverId)}
    <span class="route-copy"><small>${esc(subtitle)}</small><strong>${esc(title)}</strong></span>
    <span class="route-arrow" aria-hidden="true">↗</span></a>`;
}

function featuredSleeve(id, subtitle, placement, recording) {
  return `<div class="featured-sleeve ${placement}"><a aria-label="Open ${esc(name(id))}, ${esc(subtitle)}" href="${esc(focusLink(id))}">
    ${coverTile(id, "poster-cover", true)}
    <span class="cover-caption"><strong>${esc(name(id))}</strong><small>${esc(subtitle)}</small></span></a>
    ${window.MusicPlayback.control(recording)}</div>`;
}

function otherPaths() {
  const groups = [];
  const songs = [];
  const playlists = [];
  for (const row of state.data.opportunities) {
    if (
      state.subject !== pathwayIds.band &&
      !row.entities.includes(state.subject)
    )
      continue;
    const stops = row.entities.map(entity).filter(Boolean);
    const playlist = stops.find((e) => e.type === "playlist");
    if (playlist) {
      if (focusIndex.focus(playlist.id)) playlists.push(playlist);
    } else if (stops[0]?.type === "composition") {
      if (stops[0].id !== pathwayIds.sun) songs.push(stops[0]);
    } else if (stops[1]?.type === "ensemble") groups.push(stops[1]);
  }
  const sections = [
    ["Connected bands", groups],
    ["More songs to compare", songs],
    ["Artist playlists", playlists],
  ].filter(([, items]) => items.length);
  if (!sections.length) return "";
  return `<details class="other-paths"><summary>More connections</summary>${sections
    .map(
      ([title, items]) =>
        `<h3>${esc(title)}</h3><div class="artist-chips">${[
          ...new Map(items.map((e) => [e.id, e])).values(),
        ]
          .map((e) =>
            e.type === "playlist"
              ? button(e.id, esc(e.name))
              : `<a href="${esc(focusLink(e.id))}">${esc(e.name)} ↗</a>`,
          )
          .join("")}</div>`,
    )
    .join("")}</details>`;
}

function opportunities() {
  const p = pathwayIds;
  const featured = [p.street, p.give, p.shadows].every((id) => entity(id));
  return `<header class="discovery-heading"><h1>Discovery pathways</h1></header>
    ${
      featured
        ? `<section class="featured-path" aria-labelledby="featured-title">
      <div class="feature-copy"><span class="feature-type">Composition</span>
        <h2 id="featured-title">Street Woman</h2>
        <p>Hear Ornette Coleman’s original, then follow the tune into The Bad Plus trio and the Broken Shadows quartet.</p>
        <a class="feature-action" href="${esc(focusLink(p.street, { scope: "all" }))}">Compare the recordings <span aria-hidden="true">→</span></a>
      </div>
      <div class="feature-records three-versions">
        ${featuredSleeve(p.original, "Ornette Coleman · 1972", "", p.originalPerformance)}
        ${featuredSleeve(p.give, "The Bad Plus · 2004", "", p.givePerformance)}
        ${featuredSleeve(p.shadows, "Broken Shadows · 2021 edition", "", p.shadowsPerformance)}
      </div>
    </section>`
        : ""
    }
    ${memberPaths()}
    <section class="discovery-routes">
      <div class="section-heading"><h2>More paths to follow</h2></div>
      <div class="route-grid">
        ${pathwayCard(p.sun, "Sun Wall, on solo piano", "Dave King · interpretations", p.solo, { scope: "all" })}
        ${pathwayCard(p.quartet, "Reid’s quartet compositions", "The Bad Plus · 2022", p.quartet, { personId: p.reid, role: "composer", bandId: p.band })}
        ${pathwayCard(p.reid, "Anderson & King", "Shared recording timeline", p.golden, { lens: "collaborators", pairId: p.dave })}
        ${pathwayCard(p.ringing, "I’ve Been Ringing You", "Dave King’s trio · listen on Bandcamp", p.ringing)}
      </div>
    </section>
    <section class="browse-selection">
      <div class="section-heading"><h2>Explore ${esc(name(state.subject))}</h2><a href="#dna">Open artist map <span aria-hidden="true">→</span></a></div>
      ${albumShelf(state.subject)}
    </section>${otherPaths()}`;
}

function memberPaths() {
  const members = state.data.subjects.map(entity).filter(item => item?.type === "person");
  if (!members.length) return "";
  return `<section class="member-paths"><h2>Explore the members</h2><div>${members.map(member => {
    const membership = focusIndex.memberCredit(member.id, pathwayIds.band);
    const instrument = membership?.detail?.instrument || "";
    return `<a href="${esc(focusLink(member.id))}"><strong>${esc(member.name)}</strong><small>${esc(instrument)}</small><span aria-hidden="true">↗</span></a>`;
  }).join("")}</div></section>`;
}
function albumShelf(subject) {
  const artist = focusIndex.focus(subject);
  const albums = (artist?.albums || []).filter(
    (a) => focusIndex.isArtistAlbum(a) && focusIndex.isDiscoverable(a),
  );
  if (!albums.length)
    return `<a class="button" href="${esc(focusLink(subject, { lens: "songs" }))}">Explore recordings →</a>`;
  const choices = [...albums]
    .sort(
      (a, b) =>
        Number(Boolean(window.albumArtwork?.[b.id])) -
          Number(Boolean(window.albumArtwork?.[a.id])) ||
        String(b.date || "").localeCompare(String(a.date || "")) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 6);
  return `<div class="album-shelf">${choices
    .map(
      (a) => `<a href="${esc(focusLink(a.id))}">
    ${coverTile(a.id)}<strong>${esc(a.name)}</strong><small>${esc([focusIndex.billing(a.id), a.dateBasis === "session" ? `Recorded ${year(a.date)}` : year(a.date)].filter(Boolean).join(" · "))}</small></a>`,
    )
    .join(
      "",
    )}</div>${albums.length > choices.length ? `<a class="shelf-more" href="${esc(focusLink(subject, { lens: "albums" }))}">Browse all ${albums.length} albums →</a>` : ""}`;
}

let finderLimit = 30;
function showSearchResults() {
  const input = $("#finder-input"),
    query = input.value.trim();
  const results = query
    ? focusIndex.search(query)
    : [...new Set([window.ListeningAtlas.band, ...window.ListeningAtlas.members.map(m => m.id),
        ...state.data.subjects])].map(entity).filter(Boolean);
  const listings = focusIndex.groupListings(results.filter(e =>
    e.type === "recording" ? !focusIndex.recordingContext(e.id).bootleg :
    ["release","release_group"].includes(e.type) ? focusIndex.releaseType(e) !== "bootleg" : true));
  const hits = listings.slice(0, finderLimit);
  $("#finder-results").innerHTML = hits.length
    ? hits
        .map(([e, ...editions]) => {
          let art = ["release", "release_group"].includes(e.type) ? e.id : "";
          const dated = art ? focusIndex.albumCard(e.id) : e;
          let hint = [catalogLabel(e), focusIndex.billing(e.id), dated.dateBasis === "session" ? `Recorded ${year(dated.date)}` : year(dated.date)].filter(Boolean);
          if (e.type === "recording") {
            const rec = focusIndex.track(e.id);
            const context = focusIndex.recordingContext(rec);
            const release =
              rec?.representativeAlbum || rec?.releases?.find((r) => r.date === rec.releaseDate) ||
              rec?.albums?.[0];
            art = release?.id;
            hint = [
                context.original ? "Original artist" : context.reference ? "Reference recording" : typeName(e.type),
                (rec?.artists?.length ? rec.artists : rec?.releaseArtists || []).map(artist => artist.name).join(" & "),
                release?.name === e.name
                  ? focusIndex.releaseLabel(release)
                  : release?.name,
                rec?.dateBasis === "session" ? `Recorded ${year(rec.date)}` : year(rec?.date),
                rec?.listeningHint,
              ].filter(Boolean);
          } else if (e.type === "composition") {
            const song = focusIndex.song(e.id);
            const info = focusIndex.versionSummary(song.interpretations);
            hint = [info.detail ? "Composition" : "All linked versions", info.description,
              song.identityLinks?.some(link => ["inferred", "probable"].includes(link.detail?.identity_status)) ? "includes probable work identity" : ""].filter(Boolean);
          }
          const text = `${art ? coverTile(art, "la-art") : ""}<span class="la-result-copy">${esc(e.name)}<small>${esc(hint.join(" · "))}</small></span><span aria-hidden="true">→</span>`;
          if (e.type === "recording") {
            const extra = editions.length === 1 && focusIndex.track(editions[0].id).editionHint === "Radio edit"
              ? focusIndex.variantLabel(editions[0]) : editions.length === 1 ? "1 other edition" : editions.length + " other editions";
            const alternatives = editions.length
              ? `<details class="finder-editions"><summary>${esc(extra)}</summary>${editions.map(item => {
                  const rec = focusIndex.track(item.id);
                  return `<a href="${esc(focusLink(item.id))}" aria-label="${esc(item.name + " · " + rec.editionHint)}">${esc([rec.editionHint, year(rec.releaseDate)].filter(Boolean).join(" · "))} ↗</a>`;
                }).join("")}</details>` : "";
            const recording = `<a class="finder-result" href="${esc(focusLink(e.id))}">${text}</a>`;
            const song = focusIndex.song(e.id);
            const work = focusIndex.track(e.id)?.works?.[0]?.id || song?.possibleCompositionId;
            const info = work && focusIndex.versionSummary(focusIndex.song(work).interpretations);
            if (info?.main.length) {
              const label = song.possibleCompositionId ? "Possible match · " + info.description :
                info.main.length === 1 && !info.detail ? "Composition" : info.link;
              return `<div class="finder-result-group">${recording}<a class="mf-link" href="${esc(focusLink(work, { scope: "all", version:e.id }))}">${label} ↗</a>${alternatives}</div>`;
            }
            return recording + alternatives;
          }
          return e.type === "playlist"
            ? button(e.id, text, "finder-result")
            : `<a class="finder-result" href="${esc(focusLink(e.id))}">${text}</a>`;
        })
        .join("") +
      (hits.length < listings.length
        ? `<button class="button finder-more" id="more-search" type="button">More results · ${hits.length} of ${listings.length}</button>`
        : "")
    : `<p class="finder-empty">No matches for “${esc(query)}”.</p>`;
}
