/* The listening map: one focus, musical connections, and a reversible trail. */
(function () {
  "use strict";

  const labels = {
    person: "Musician",
    ensemble: "Band / project",
    release_group: "Release",
    release: "Release edition",
    recording: "Recording",
    composition: "Composition",
  };
  const lenses = ["albums", "songs", "projects", "collaborators"];
  const escape = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const list = (value) => (Array.isArray(value) ? value : []);
  const object = (value) => value?.entity || value;
  const idOf = (value) => object(value)?.id;
  const nameOf = (value) => object(value)?.name || "Untitled";
  const typeOf = (value) => object(value)?.type || "";
  const unique = (items) => [
    ...new Map(
      list(items)
        .filter(idOf)
        .map((item) => [idOf(item), item]),
    ).values(),
  ];
  const year = (date) =>
    /^\d{4}/.test(String(date || "")) ? String(date).slice(0, 4) : "";
  const albumYear = album => {
    if (album?.dateBasis === "session") return `Recorded ${year(album.date)}`;
    const first = year(album?.date);
    const original = year(album?.attributes?.original_release_year);
    if (!first && original) return `Album first issued ${original}`;
    if (!first || typeOf(album) !== "release_group") return first;
    const us = list(album.editions).filter(r => r.attributes?.country === "US" &&
      r.attributes.status === "Official").map(r => year(r.date)).filter(Boolean).sort()[0];
    return us > first ? `${first} · US release ${us}` : first;
  };
  const human = (value) => String(value || "").replace(/_/g, " ");
  const quantity = (count, singular, plural = `${singular}s`) =>
    `${count} ${count === 1 ? singular : plural}`;
  const duration = (ms) =>
    ms
      ? `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`
      : "";
  const dateLabel = (track) => {
    if (!track?.date) return "Date not documented";
    const format = value => {
      const raw = String(value).replace(/-00/g, "");
      if (!/^\d{4}-\d\d(-\d\d)?$/.test(raw)) return raw;
      const date = new Date((raw.length === 7 ? raw + "-01" : raw) + "T12:00:00Z");
      return Number.isFinite(date.getTime()) ? date.toLocaleDateString("en-US", {
        month: "short", ...(raw.length === 10 ? {day: "numeric"} : {}),
        year: "numeric", timeZone: "UTC",
      }) : raw;
    };
    if (track.dateBasis === "session") {
      const first = format(track.date), last = format(track.dateEnd || track.date);
      const period = first === last ? first : first + " – " + last;
      const albumYear = track.representativeAlbum?.attributes?.original_release_year;
      if (!track.releaseDate && year(albumYear)) return `Recorded ${period} · album first issued ${year(albumYear)}`;
      const qualifier = albumYear && year(track.releaseDate) > albumYear ? "edition" : "released";
      return `Recorded ${period}${track.releaseDate ? ` · ${qualifier} ${year(track.releaseDate)}` : ""}`;
    }
    if (track.albumSession) {
      const window = track.albumSession.split("/").map(format).join(" – ");
      return `Album sessions ${window} · released ${format(track.date)} · exact take date unknown`;
    }
    return `Released ${format(track.date)}${track.dateBasis === "release" ? " · session date unknown" : ""}`;
  };
  const reviewCredit = person => list(person.credits).some(r => r.detail?.role_basis === "review");
  const roleLabel = (person) =>
    [
      ...new Set(
        [
          ...list(person.roles).filter(
            (role) =>
              !["performer", "instrument", "performed together"].includes(role),
          ),
          ...list(person.credits).filter(r => r.detail?.disc).map(r => r.detail.scope || `disc ${r.detail.disc}`),
          ...list(person.instruments).map(
            (instrument) =>
              ({
                membranophone: "percussion",
                "drums (drum set)": "drums",
                "drum set": "drums",
              })[instrument] || instrument,
          ),
          ...(reviewCredit(person) ? ["reported in a review"] : []),
        ]
          .map(human)
          .filter(Boolean),
      ),
    ].join(" · ");
  const normalState = (id, options = {}) => ({
    id,
    lens: lenses.includes(options.lens) ? options.lens : "",
    role: options.role || "all",
    scope: options.scope === "band" ? "band" : "all",
    bandId: options.bandId || "",
    personId: options.personId || "",
    viaMember: options.viaMember || "",
    compare: options.compare || "",
    compareTo: options.compareTo || "",
    version: options.version || "",
    priorVersion: options.priorVersion || "",
    pairId: options.pairId || "",
    query: options.query || "",
    limit: Number(options.limit) || 24,
    era: options.era || "all",
    audio: options.audio === "playable" ? "playable" : "",
    releaseType: options.releaseType || "",
    mapLeft: Math.max(0, Math.floor(Number(options.mapLeft) || 0)),
    mapRight: Math.max(0, Math.floor(Number(options.mapRight) || 0)),
    groupBy: ["band", "album", "song"].includes(options.groupBy)
      ? options.groupBy
      : "band",
  });
  function href(id, options = {}) {
    const state = normalState(id, options);
    const params = new URLSearchParams({ focus: id });
    for (const key of [
      "lens",
      "role",
      "scope",
      "bandId",
      "personId",
      "compare",
      "compareTo",
      "version",
      "pairId",
      "era",
      "groupBy",
      "releaseType",
      "audio",
      "mapLeft",
      "mapRight",
      "limit",
    ]) {
      if (
        state[key] &&
        !(["role", "scope"].includes(key) && state[key] === "all")
      )
        params.set(key, state[key]);
    }
    return `#${params}`;
  }
  function parseHash() {
    const target = window.ListeningAtlas?.destination(location.hash);
    if (target) return normalState(target);
    if (!location.hash.startsWith("#focus=")) return null;
    const params = new URLSearchParams(location.hash.slice(1));
    return normalState(params.get("focus"), Object.fromEntries(params));
  }
  const navigationCache = new Map();
  function mount(options) {
    const root =
      typeof options.container === "string"
        ? document.querySelector(options.container)
        : options.container;
    if (!root) throw new Error("The music map needs a container.");
    const input = options.index || options.graph || options.archive;
    const index =
      typeof input?.focus === "function"
        ? input
        : window.createFocusIndex(input);
    const artworks = options.artworks || window.albumArtwork || {};
    const stageContainer = options.stageContainer;
    const initial = options.restored || history.state?.musicFocus;
    let state = parseHash() || normalState(options.initialId);
    let trail = list(initial?.trail);
    let destroyed = false;
    let focusModel;
    let topControls = "";
    root.classList.add("music-focus");

    const get = (id) => index.entity(id);
    const entityLabel = (value) => {
      const type = typeOf(value);
      if (!["release", "release_group"].includes(type)) return labels[type] || "Connection";
      const label = index.releaseLabel?.(idOf(value));
      if (!label || label === "Release type unknown") return "Release";
      return type === "release" ? `${label} edition` : label;
    };
    const hasExactPlayback = (value) =>
      window.MusicPlayback?.resolve?.(idOf(value))?.match === "track";
    const exactPlayback = (value) =>
      hasExactPlayback(value) ? window.MusicPlayback.control(idOf(value)) : "";
    const track = (value) =>
      value?.performers ? value : index.track(idOf(value) || value);
    function releaseLink(recording, family) {
      return index.releaseForRecording?.(recording, family) || family;
    }
    function representativeRelease(recording) {
      return releaseLink(recording, recording.representativeAlbum) ||
        list(recording.releases)[0] || list(recording.albums)[0];
    }
    const pivot = (entity, body, className = "mf-link", extra = "") =>
      idOf(entity)
        ? `<button type="button" class="${className}" data-mf-open="${escape(idOf(entity))}" ${extra}>${body ?? escape(nameOf(entity))}</button>`
        : "";
    // Keep the work that connects each performance. A medley can lead to several
    // different works, and editions of one recording are not additional performances.
    const versionGroupCache = new Map();
    function versionGroups(recording) {
      const id = idOf(recording);
      if (versionGroupCache.has(id)) return versionGroupCache.get(id);
      const groups = [], visited = new Set();
      for (const work of list(recording.works)) {
        if (visited.has(idOf(work))) continue;
        const song = index.song(idOf(work));
        if (!song) continue;
        for (const linked of list(song.works)) visited.add(idOf(linked));
        const others = list(song.allInterpretations || song.interpretations).filter(t => idOf(t) !== id);
        groups.push({work, song, others});
      }
      versionGroupCache.set(id, groups);
      return groups;
    }
    function versionsLink(value) {
      function link(id, song, prefix) {
        if (!id || !song) return "";
        const info = index.versionSummary(song.allInterpretations || song.interpretations);
        const label = prefix ? prefix + " · " + info.description : info.link;
        return info.main.length ? `<button type="button" class="mf-link mf-all-versions" data-mf-versions="${escape(id)}">${escape(label)} ↗</button>` : "";
      }
      if (typeOf(value) === "recording" && list(value.works).length) {
        const groups = versionGroups(value);
        return groups.map(({work,song}) => link(idOf(work),song,
          groups.length > 1 ? `Versions of ${nameOf(work)}` : "")).join(" ");
      }
      const song = index.song(idOf(value));
      return link(typeOf(value) === "composition" ? idOf(value) : song?.possibleCompositionId,
        song, song?.possibleCompositionId ? "Possible match" : "");
    }
    const probableVersion = (work, other) => work.matchStatus === "inferred" || other.workMatch?.matchStatus === "inferred";
    function otherAlbumEdges(recording) {
      const own = new Set(list(recording.albums).map(idOf));
      const albums = new Map();
      for (const {work, others} of versionGroups(recording)) {
        const {main, more} = sections(others);
        for (const other of [...main,...more].flat()) {
          if (index.recordingContext?.(other).bootleg) continue;
          const label = probableVersion(work, other) ? "probable version on" : "another version on";
          const appearances = new Set(list(other.compilationAppearances).map(idOf));
          for (const album of list(other.albums).filter(a => !appearances.has(idOf(a)))) {
            const id = idOf(album);
            if (!own.has(id) && (!albums.has(id) || label === "another version on")) albums.set(id, [releaseLink(other, album), label]);
          }
        }
      }
      return [...albums.values()];
    }
    const sections = rows => index.versionSummary(rows);
    function secondary(groups, html, current) {
      if (!groups.length) return "";
      const reveal = groups.flat().some(t => [state.version, state.compare, state.compareTo, current].includes(t.id));
      return `<details class="mf-extra-interpretations"${reveal ? " open" : ""}>
        <summary>${index.extraLabel(groups)} · ${groups.length}</summary>${html}</details>`;
    }
    function splitRecordings(rows, render, current, omit) {
      const {main, more} = sections(rows);
      const include = t => t.id !== omit;
      const extra = more.map(group => group.filter(include)).filter(group => group.length);
      return main.flat().filter(include).map(render).join("") + secondary(extra, extra.flat().map(render).join(""), current);
    }
    function recordingVersions(item) {
      return versionGroups(item).filter(group => group.others.length).map(({work, song, others}) => {
        const title = song.includesEditionListings ? "Other catalog listings for " + nameOf(work) :
          list(item.works).length > 1 ? `Other recordings of ${nameOf(work)}` : "Other recordings of this song";
        const cards = splitRecordings([...others,item], other => {
          const {album: release, artist, credit} = versionInfo(other);
          const label = probableVersion(work, other) ? "Probable composition match" : credit;
          return `<article class="mf-listening-version">${release ? pivot(release, sleeve(release), "mf-version-cover", `aria-label="Open album ${escape(nameOf(release))}"`) : ""}
            <div>${pivot(other, `<strong>${escape(release ? nameOf(release) : nameOf(other))}</strong> ↗`, "mf-version-artist", `aria-label="Open recording of ${escape(nameOf(other))}${release ? " on " + escape(nameOf(release)) : ""}"`)}
            <span>${escape([artist, year(release?.date || other.releaseDate || other.date), other.listeningHint].filter(Boolean).join(" · "))}</span>${label ? `<small>${escape(label)}</small>` : ""}${exactPlayback(other)}</div></article>`;
        }, null, item.id);
        const sources = [...list(work.matchEvidence), ...others.flatMap(other => list(other.workMatch?.matchEvidence))];
        return `<section class="mf-listening-compare" aria-label="${escape(title)}"><h2>${escape(title)}</h2><div>${cards}</div>${evidenceButton(sources, "Version sources")}</section>`;
      }).join("");
    }
    const versionArtists = (item) => {
      const direct = list(item.artists);
      const artists = direct.length ? direct : list(item.releaseArtists);
      return artists.map(nameOf).join(" & ") + (!direct.length && artists.length ? " (release artist)" : "");
    };
    function credits(people, emptyText = "Credits not documented") {
      return list(people).length
        ? list(people)
            .map((person) =>
              pivot(
                person,
                `${playerName(person)}${roleLabel(person) ? `<small>${escape(roleLabel(person))}</small>` : ""}`,
                "mf-person",
              ),
            )
            .join("")
        : `<span class="mf-quiet">${escape(emptyText)}</span>`;
    }
    const voices = new Set(list(window.ListeningAtlas?.members).map(idOf));
    const playerName = p => (voices.has(idOf(p)) ? window.ListeningAtlas.voiceDot?.(idOf(p)) || "" : "") + escape(nameOf(p));
    function trackPersonnel(item, album) {
      const tiers = index.performanceTiers?.(item, album);
      if (!tiers) return {confirmed:list(item.performers), likely:[], album:index.albumPersonnel?.(item, album) || []};
      // A group can have its own track credit. Never expand it into inferred members.
      const groups = list(item.performers).filter(p => typeOf(p) === "ensemble");
      return {...tiers, confirmed:[...tiers.confirmed, ...groups]};
    }
    // A clue belongs with the album credit until a source documents the take.
    // Keep it visible in the notes without listing anyone twice.
    function creditNotes(tiers, collapsed = false) {
      const {confirmed, likely, album} = tiers;
      const comments = likely.map(p =>
        `<p class="mf-credit-scope"><strong>${escape(nameOf(p))}</strong> · ${escape(p.reason)}</p>`).join("");
      const people = [...confirmed,...likely,...album];
      const sources = evidenceButton(people.flatMap(p => list(p.evidence)), "Performance sources");
      if (!(comments || sources)) return "";
      return collapsed ? `<details class="mf-credit-notes"><summary>Credit details</summary>${comments}${sources}</details>`
        : `<div class="mf-credit-notes">${comments}${sources}</div>`;
    }
    function playerSummary(item, album) {
      const {confirmed, likely, album:roster, billing} = trackPersonnel(item, album);
      const line = (title, people, limit, kind) => {
        if (!people.length) return "";
        const ranked = [...people].sort((a,b) => Number(voices.has(idOf(b))) - Number(voices.has(idOf(a))));
        const labels = ranked.slice(0,limit).map(p => pivot(p, playerName(p))).join("");
        return `<div class="la-credit-line ${kind}"><span>${title}</span> ${labels}${people.length > limit ? " +" + (people.length-limit) : ""}</div>`;
      };
      const people = confirmed.filter(p => typeOf(p) === "person");
      if (billing) return line("Credited on this track", [...people,...likely,...roster], 5, "la-track-billing");
      return line("On this recording", people, 5, "la-personnel") +
        line("Album personnel", [...likely,...roster], people.length ? 3 : 4, "la-album-credit");
    }
    function performerCredits(item, album) {
      const tiers = trackPersonnel(item, album);
      const roster = [...tiers.likely,...tiers.album];
      const group = (label, people) => people.length ?
        `<div><span class="mf-credit-label">${label}</span>${credits(people)}</div>` : "";
      const source = tiers.billing;
      const byline = source ? `<p class="mf-credit-scope"><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(source.source)} ↗</a> lists these musicians on this track. Instrument credits are grouped by source below.</p>` : "";
      return `<div class="mf-performer-credits">${byline}${group("On this recording", tiers.confirmed)}
        ${group("Album personnel", roster)}
        ${!tiers.confirmed.length && !roster.length ? '<span class="mf-quiet">No performer credits listed</span>' : ""}
        ${creditNotes(tiers, !album)}</div>`;
    }
    function writingCredits(item) {
      if (item.attributes?.writing_tradition !== "traditional" || item.trackRelation?.detail?.placement_writers?.length) {
        return credits(item.writers, "Writer not documented");
      }
      const names = list(item.writers).length ? credits(item.writers) : "";
      return `<span class="mf-quiet">Traditional</span>${names}${evidenceButton(item.evidence, "Writing sources")}`;
    }
    function sleeve(entity, className = "", decorative = true) {
      const item = object(entity);
      const cover = artworks[item?.id];
      const url = typeof cover === "string" ? cover : cover?.url;
      const accessibility = decorative
        ? 'aria-hidden="true"'
        : 'role="img" aria-label="' + escape(item?.name + " artwork") + '"';
      const seed = [...(item?.name || "Music")].reduce(
        (sum, char) => sum + char.charCodeAt(0),
        0,
      );
      const style = `--mf-cover-hue:${seed % 360};--mf-cover-angle:${(seed % 140) - 70}deg`;
      if (url && /^(https?:|\/)/.test(url)) {
        return `<span class="mf-sleeve ${className}" style="${style}" ${accessibility}><img src="${escape(url)}" alt="${decorative ? "" : escape(`${item.name} cover`)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"${cover.fallback ? ` data-fallback="${escape(cover.fallback)}"` : ""}><span class="mf-sleeve-fallback"><i aria-hidden="true"></i><b>${escape(item.name)}</b><small aria-hidden="true">LISTENING ATLAS</small></span></span>`;
      }
      return `<span class="mf-sleeve mf-art-failed ${className}" style="${style}" ${accessibility}><span class="mf-sleeve-fallback"><i aria-hidden="true"></i><b>${escape(item?.name)}</b><small aria-hidden="true">LISTENING ATLAS</small></span></span>`;
    }
    const billing = album => index.billing?.(idOf(album)) || "";
    const albumWithArtist = album => [nameOf(album), billing(album)].filter(Boolean).join(" · ");
    function card(entity, subtitle, className = "") {
      return pivot(
        entity,
        `${sleeve(entity)}<span class="mf-card-caption"><strong>${escape(nameOf(entity))}</strong><small>${escape(subtitle || [billing(entity), albumYear(entity), entityLabel(entity)].filter(Boolean).join(" · "))}</small></span><span class="mf-card-arrow" aria-hidden="true">↗</span>`,
        `mf-album-card ${className}`,
      );
    }
    function empty(title, description) {
      return `<div class="mf-empty"><span aria-hidden="true">◌</span><strong>${escape(title)}</strong><p>${escape(description)}</p></div>`;
    }
    function evidenceButton(ids, label = "Sources") {
      const clean = [...new Set(list(ids))];
      return options.onEvidence && clean.length
        ? `<button type="button" class="mf-source" data-mf-evidence="${escape(JSON.stringify(clean))}">${escape(label)} ↗</button>`
        : "";
    }
    function context() {
      return state.scope === "band" && state.bandId
        ? { bandId: state.bandId }
        : {};
    }
    function hasRecordingFilter() {
      return state.scope === "band" || state.role !== "all" || Boolean(state.personId) || state.era !== "all";
    }
    // A person known only through a single, compilation or broadcast
    // should open on those credits. Keep an explicit release filter intact.
    function defaultReleases() {
      const rows = list(focusModel?.albums);
      return get(state.id)?.type === "person" && rows.length && index.releaseMatches &&
        !rows.some(a => index.releaseMatches(a,"album")) ? "all" : "album";
    }
    function currentModel() {
      return index.focus(state.id, context());
    }
    function trailLabel(id, version) {
      const item = get(id);
      if (!item) return "Not found";
      if (typeOf(item) === "composition") return index.songTitle?.(id, version) || nameOf(item);
      if (typeOf(item) !== "recording") return nameOf(item);
      const album = representativeRelease(index.track(id));
      return album ? `${nameOf(item)} · ${nameOf(album)}` : nameOf(item);
    }
    function navigation() {
      const recent = trail.slice(-4);
      const origin = history.state?.pairBack;
      return `<div class="mf-topline"><div class="mf-trail"><button class="mf-back${origin ? " mf-back-page" : ""}" type="button" data-mf-action="back"${origin ? "" : ' aria-label="Go back to the previous view"'}>${origin ? escape(origin) : "←"}</button><nav aria-label="Exploration trail"><a href="#opportunities">Atlas</a>${recent.map((step, i) => `<span aria-hidden="true">/</span><button type="button" data-mf-trail="${trail.length - recent.length + i}">${escape(trailLabel(step.state.id, step.state.version))}</button>`).join("")}<span aria-hidden="true">/</span><span aria-current="page">${escape(trailLabel(state.id, state.version))}</span></nav></div></div>`;
    }
    function certainty(entity) {
      const attributes = object(entity)?.attributes || {};
      return attributes.inferred ||
        attributes.status === "inferred" ||
        entity?.status === "inferred"
        ? " · inferred"
        : "";
    }
    function versionInfo(item) {
      const album = representativeRelease(item);
      const source = window.MusicPlayback?.resolve?.(idOf(item));
      const namedBand = album && source?.match === "track" &&
        index.billedArtists?.(index.familyOf(idOf(album))).find(a => a.type === "ensemble" && a.name === source.artist);
      const artist = namedBand && !list(item.artists).some(a => a.type === "ensemble")
        ? namedBand.name : list(item.artists).map(nameOf).join(" & ")
        || (album && billing(album)) || (source?.match === "track" && source.artist)
        || versionArtists(item) || nameOf(item);
      const alias = list(album?.attributes?.aliases).find(a => !nameOf(album).includes(`(${a})`));
      const title = album && (alias ? `${nameOf(album)} (${alias})` : nameOf(album));
      const issued = year(album?.date || item.date);
      const original = item.representativeAlbum?.attributes?.original_release_year;
      const when = original && issued > original ? `${original} album · ${issued} edition` : issued;
      const release = [title, when, item.listeningHint, duration(item.lengthMs)].filter(Boolean).join(" · ");
      // Reviewed originals only. An original-artist flag alone could also
      // refer to a later performance by the same artist.
      const credit = item.workMatch?.originalArtist
        ? ["primary:vast:recording:9", "recording:apple-1440820524"].includes(idOf(item))
          ? "Original recording" : "Original artist"
        : item.workMatch?.referencePerformance ? "Reference performance"
        : item.workMatch?.matchStatus === "inferred" ? "Probable composition match" : "";
      return { album, artist, release, credit, playable: source?.match === "track" };
    }
    function versionListen(item, info = versionInfo(item), label = "Listen") {
      if (!info.playable) return "";
      const action = window.MusicPlayback?.listenAction?.(idOf(item));
      const description = `${action?.description || "Listen to"} ${info.artist}${info.release ? " on " + info.release : ""}`;
      return `<button type="button" class="mf-version-listen" data-version-listen data-music-listen="${escape(idOf(item))}" data-version-caption="${escape([info.artist, info.release].filter(Boolean).join(" · "))}"${item.workMatch?.originalArtist ? " data-original-version" : ""} aria-pressed="false" aria-controls="music-player" aria-label="${escape(description)}"><span aria-hidden="true">${action?.icon || "♫"}</span> ${escape(action?.label || label)}</button>`;
    }
    function versionNode(item, side) {
      const info = versionInfo(item);
      const art = info.album ? sleeve(info.album, "mf-node-sleeve") : '<span class="mf-node-mark" aria-hidden="true">♫</span>';
      const body = `${art}<span class="mf-node-copy"><strong>${escape(info.artist)}</strong><small>${escape(info.release)}</small></span><span class="mf-node-arrow" aria-hidden="true">↗</span>`;
      const explore = `Explore recording by ${info.artist}${info.release ? " on " + info.release : ""}`;
      return `<div class="mf-branch mf-branch-${side} mf-recorded-version">${info.credit ? `<span class="mf-edge-label">${escape(info.credit)}</span>` : ""}<div class="mf-recording-card">${pivot(item, body, "mf-map-node", `aria-label="${escape(explore)}"`)}${versionListen(item, info)}</div></div>`;
    }
    function node(entity, relation, side) {
      if (state.lens === "collaborators" && typeOf(get(state.id)) === "person" && typeOf(entity) === "person") {
        return `<div class="mf-branch mf-branch-${side}"><button type="button" class="mf-map-node" data-mf-pair="${escape(idOf(entity))}"><span class="mf-node-copy"><strong>${escape(nameOf(entity))}</strong><small>Shared music →</small></span></button>${pivot(entity,"Artist page ↗","mf-link la-pair-profile")}</div>`;
      }
      if (typeOf(get(state.id)) === "composition" && typeOf(entity) === "recording") return versionNode(entity, side);
      const isAlbum = ["release", "release_group"].includes(typeOf(entity));
      const personCredit = typeOf(entity) === "person" && ["release", "release_group", "recording", "composition"].includes(typeOf(get(state.id)));
      return `<div class="mf-branch mf-branch-${side}">${personCredit ? "" : `<span class="mf-edge-label">${escape(relation + certainty(entity))}</span>`}${pivot(
        entity,
        `${isAlbum ? sleeve(entity, "mf-node-sleeve") : typeOf(entity) === "person" ? window.ListeningAtlas?.voiceDot?.(idOf(entity)) || "" : `<span class="mf-node-mark" aria-hidden="true">${typeOf(entity) === "composition" ? "♮" : "♫"}</span>`}<span class="mf-node-copy">${personCredit ? "" : `<small>${escape(entityLabel(entity))}${entity.date && typeOf(entity) !== "person" ? ` · ${isAlbum ? albumYear(entity) : year(entity.date)}` : ""}</small>`}<strong>${escape(nameOf(entity))}</strong>${isAlbum ? `<small class="mf-billed">${escape(billing(entity))}</small>` : personCredit && relation !== "written by" ? `<small class="mf-credit-instrument">${escape(relation + certainty(entity))}</small>` : ""}</span><span class="mf-node-arrow" aria-hidden="true">↗</span>`,
        "mf-map-node",
      )}</div>`;
    }
    function mapPager(key, page, total, size, title) {
      const pages = Math.max(1, Math.ceil(total / size));
      if (pages === 1) return "";
      return `<nav class="mf-map-pager" aria-label="Browse ${escape(title)}"><button type="button" data-mf-map-side="${key}" data-mf-map-page="${page - 1}" aria-label="Previous ${escape(title)}"${page === 0 ? " disabled" : ""}>← Previous</button><span>Page ${page + 1} of ${pages}</span><button type="button" data-mf-map-side="${key}" data-mf-map-page="${page + 1}" aria-label="Next ${escape(title)}"${page + 1 >= pages ? " disabled" : ""}>Next →</button></nav>`;
    }
    function mapSide(items, side, title, size = 2) {
      const key = side === "left" ? "mapLeft" : "mapRight";
      const page = Math.min(
        state[key],
        Math.max(0, Math.ceil(items.length / size) - 1),
      );
      state[key] = page;
      const start = page * size;
      const visible = items.slice(start, start + size);
      return {
        visible,
        html: `<div class="mf-map-side"><div class="mf-map-side-heading"><strong>${escape(title)}</strong>${items.length > size ? `<span role="status">${start + 1}–${start + visible.length} of ${items.length}</span>` : ""}</div><div class="mf-map-nodes${visible.length > 2 ? " mf-map-group" : ""}">${visible.map(([item, relation]) => node(item, relation, side)).join("") || `<p class="mf-map-empty">No connections in this view</p>`}</div>${mapPager(key, page, items.length, size, title)}</div>`,
      };
    }
    // Only the side for players identifies performers. Writing and production
    // stay separate even when the same person has several jobs on the track.
    function trackCredits(recording) {
      const {likely, album:albumPlayers} = trackPersonnel(recording);
      return [[recording.writers, "Written by"], [recording.producers, "Produced by"],
        [[...likely,...albumPlayers], "Album personnel"]]
        .filter(([people]) => list(people).length)
        .map(([people, label]) => `<div class="mf-recording-credit"><span>${label}</span>${unique(people).map(p => pivot(p)).join(" · ")}</div>`).join("");
    }
    function recordingAlbums(recording) {
      const seen = new Set(list(recording.compilationAppearances).map(idOf));
      return [representativeRelease(recording), ...list(recording.albums).map(album => releaseLink(recording, album)), ...list(recording.releases)]
        .filter(item => {
          if (!item) return false;
          const family = index.familyOf(item.id);
          if (seen.has(family)) return false;
          seen.add(family);
          return true;
        });
    }
    function stage(model, { picker, standalone, single }) {
      if (
        state.pairId &&
        typeOf(get(state.id)) === "person" &&
        typeOf(get(state.pairId)) === "person"
      ) {
        const a = get(state.id),
          b = get(state.pairId);
        const connection = index.pair(state.id, state.pairId, context());
        const connectionLabel = list(connection.recordings).length ? "recorded together" :
          list(connection.sharedReleases).length ? "shared release credits" :
            list(connection.productionCredits).length ? "production connection" : "shared music";
        return `<section class="mf-pair-map" aria-label="Shared music"><span class="mf-kicker">TWO MUSICIANS / SHARED MUSIC</span><h1 tabindex="-1">${escape(a.name)} <em>&</em> ${escape(b.name)}</h1><div class="mf-pair-nodes">${pivot(
          a,
          `<span class="mf-avatar" aria-hidden="true">${escape(
            a.name
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join(""),
          )}</span><strong>${escape(a.name)}</strong><span aria-hidden="true">↗</span>`,
          "mf-pair-node",
        )}<span class="mf-pair-connection"><i></i><small>${escape(connectionLabel)}</small><i></i></span>${pivot(
          b,
          `<span class="mf-avatar" aria-hidden="true">${escape(
            b.name
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join(""),
          )}</span><strong>${escape(b.name)}</strong><span aria-hidden="true">↗</span>`,
          "mf-pair-node",
        )}</div></section>`;
      }
      const entity = object(model.entity) || get(state.id);
      const type = entity?.type;
      let centerPlayer = ["release", "release_group", "recording"].includes(type)
        ? window.MusicPlayback?.control(state.id) || "" : "";
      let versionCount = 0, versionNote = "", editionListings = false, featuredCover = "", recordingArtist = "", creditSummary = "";
      let left = [],
        right = [];
      let leftTitle = "Artists & editions",
        rightTitle = ({ composer: "Composers", writer: "Writers", producer: "Producers" })[state.role] || "Performers",
        artistItems;
      if (["release", "release_group"].includes(type)) {
        const album = index.album(state.id);
        const tracks = visibleAlbumTracks(album);
        leftTitle = "Tracks";
        left = tracks.map((item, i) => [item, `track ${item.disc > 1 ? item.disc + "." : ""}${item.position || i + 1}`]);
        const group =
          { composer: "writers", writer: "writers", producer: "producers" }[
            state.role
          ] || "performers";
        const releaseCredits = group === "performers" ? list(album.releasePerformers)
          : group === "producers" ? list(album.releaseProducers) : list(album.releaseWriters);
        const people = new Map();
        for (const credit of [...releaseCredits, ...tracks.flatMap(item => list(item[group]))]) {
          if (state.role === "composer" && !list(credit.roles).includes("composer")) continue;
          const id = idOf(credit);
          const person = people.get(id) || { ...credit, roles: [], instruments: [] };
          person.roles = [...new Set([...person.roles, ...list(credit.roles)])];
          person.instruments = [...new Set([...person.instruments, ...list(credit.instruments)])];
          people.set(id, person);
        }
        const contributors = [...people.values()].sort((a, b) =>
          Number(typeOf(b) === "person") - Number(typeOf(a) === "person") || nameOf(a).localeCompare(nameOf(b)));
        if (state.personId)
          contributors.sort(
            (a, b) =>
              Number(idOf(b) === state.personId) -
              Number(idOf(a) === state.personId),
          );
        right = contributors.map(person => [person, roleLabel(person) || "Performer"]);
      } else if (type === "recording") {
        const recording = index.track(state.id);
        const album = representativeRelease(recording);
        const number = !standalone && window.AtlasVersions?.trackNumber?.(
          index, recording, window.MusicPlayback?.resolve?.(recording.id));
        if (number) centerPlayer += `<span class="mf-recording-track-number">${escape(number)}</span>`;
        if (album && window.AtlasResonance)
          featuredCover = pivot(album, sleeve(album, "mf-focus-sleeve", false),
            "ar-jacket", `aria-label="Open album ${escape(nameOf(album))}"`);
        else if (window.AtlasResonance)
          featuredCover = `<span class="ar-jacket">${sleeve(recording, "mf-focus-sleeve")}</span>`;
        recordingArtist = versionArtists(recording);
        creditSummary = trackCredits(recording);
        const ownReleases = recordingAlbums(recording).map(item => [item, "Released on"]);
        const works = versionGroups(recording).map(({work, song, others}) => [work,
          work.matchStatus === "inferred" ? "Probable composition match" :
            others.length ? "Compare " + index.versionSummary(song.allInterpretations || song.interpretations).description : "A version of"]);
        left = [...works, ...ownReleases];
        const people = state.role === "producer" ? list(recording.producers)
          : ["writer", "composer"].includes(state.role) ? list(recording.writers)
          : trackPersonnel(recording).confirmed;
        right = people.filter(item => state.role !== "composer" || list(item.roles).includes("composer"))
          .filter(item => !state.personId || idOf(item) === state.personId)
          .map(item => [item, roleLabel(item) || "Performer"]);
        leftTitle = "Composition & releases";
      } else if (type === "composition") {
        const song = index.song(state.id, context());
        left = list(song.writers).map((item) => [item, "written by"]);
        const versions = unique(list(song.interpretations).filter(matchesRole).filter(matchesPeriod));
        const info = index.versionSummary(versions);
        versionCount = info.main.length;
        versionNote = info.detail;
        editionListings = song.includesEditionListings;
        const all = list(song.allInterpretations || song.interpretations);
        const featureable = all.filter(t => !index.recordingContext?.(t).bootleg);
        const featured = featureable.find(t => index.recordingContext?.(t).original ?? t.workMatch?.originalArtist)
          || featureable.find(t => index.recordingContext?.(t).reference ?? t.workMatch?.referencePerformance);
        if (featured) {
          const info = versionInfo(featured);
          const outside = versions.some(item => idOf(item) === idOf(featured)) ? "" : " · outside current filters";
          const explore = `Explore recording by ${info.artist}${info.release ? " on " + info.release : ""}`;
          if (info.album) featuredCover = pivot(info.album, sleeve(info.album, "mf-original-sleeve"),
            "mf-original-cover", `aria-label="Open album ${escape(albumWithArtist(info.album))}"`);
          centerPlayer = `<div class="mf-center-version"><small>${escape(info.credit + outside)}</small>${pivot(featured, `<strong>${escape(info.artist)} ↗</strong><small>${escape(info.release)}</small>`, 'mf-link mf-center-explore', `aria-label="${escape(explore)}"`)}${versionListen(featured, info, "Listen to " + info.artist)}</div>`;
        }
        const {main, more} = sections(versions);
        right = [...main.flat(),...more.flat()].filter(item => idOf(item) !== idOf(featured))
          .map(item => [item, index.recordingContext?.(item).bootleg ? "bootleg" : "recorded version"]);
        leftTitle = "Writers";
        rightTitle = editionListings ? "Recordings & editions" : featured ? "Other recordings" : "Recorded versions";
      } else {
        const selected =
          typeof window.MusicFocusArtist?.items === "function"
            ? window.MusicFocusArtist.items({
                state,
                model,
                index,
                helpers: { matchesPeriod, hasExactPlayback },
              })
            : list(model[state.lens]).filter(matchesRole).filter(matchesPeriod);
        const relations = {
          albums:
            state.role === "composer"
              ? "composed music on"
              : state.role === "performer"
                ? "performed on"
                : state.role === "producer"
                  ? "produced"
                  : state.role === "writer" ? "songwriting" : "release credits",
          songs:
            state.role === "composer"
              ? "composed"
              : state.role === "performer"
                ? "performed a version of"
                : "connected through credits",
          projects: type === "ensemble" ? "documented member" : "member of",
          collaborators: "recorded together",
        };
        const edge = (item) => {
          if (state.lens === "albums" && state.role === "all" && type === "person")
            return [item, window.MusicFocusArtist?.albumRole?.(item) || relations.albums];
          if (state.lens === "collaborators") return [item,
            list(item.recordings).length ? "recorded together" : list(item.sharedReleases).length ?
              "shared release credits" : "production connection"];
          if (
            state.lens === "projects" &&
            !item.memberships?.length
          )
            return [item, "recording credit with"];
          return [item, relations[state.lens]];
        };
        artistItems = list(selected).map(edge);
        const page = Math.min(
          state.mapLeft,
          Math.max(0, Math.ceil(artistItems.length / 4) - 1),
        );
        state.mapLeft = page;
        left = artistItems.slice(page * 4, page * 4 + 2);
        right = artistItems.slice(page * 4 + 2, page * 4 + 4);
      }
      const albumType = ["release", "release_group"].includes(type);
      const releaseNouns = {
        album: "album",
        live_album: "live album",
        ep: "EP",
        single: "single",
        compilation: "compilation",
        playlist: "playlist",
        bootleg: "bootleg recording",
        broadcast: "broadcast",
        unknown: "unclassified release",
        all: "release",
      };
      const listingMap = state.lens === "songs" && artistItems &&
        index.groupListings?.(artistItems.map(([item]) => item)).length < artistItems.length;
      const category =
        state.lens === "albums"
          ? releaseNouns[state.releaseType] || "release"
          : state.lens === "songs"
            ? listingMap ? "catalog listing" : "song / recording"
            : state.lens === "projects"
              ? type === "ensemble"
                ? "member"
                : "band / project"
              : "collaborator";
      const categoryPlural =
        state.lens === "songs"
          ? listingMap ? "catalog listings" : "songs & recordings"
          : state.lens === "projects" && type !== "ensemble"
            ? "bands & projects"
            : `${category}s`;
      const studioSummary = state.lens === "albums" && artistItems
        ? window.MusicFocusArtist?.bandAlbumSummary?.(artistItems.map(([item]) => item)) : "";
      const count =
        type === "composition"
          ? single && versionCount ? "" : [`${quantity(versionCount, "recorded version")} in this view`,versionNote].filter(Boolean).join(" · ")
          : albumType
            ? `${quantity(visibleAlbumTracks(index.album(state.id)).length, "track")} in this view`
            : type === "recording"
              ? dateLabel(index.track(state.id))
              : studioSummary || `${quantity(artistItems.length, category, categoryPlural)} in this view`;
      const leftSide = artistItems ? null : mapSide(left, "left", leftTitle, type === "composition" && left.length === 3 ? 3 : 2);
      const rightSide = artistItems
        ? null
        : mapSide(right, "right", rightTitle,
          right.length === 3 || (rightTitle === "Performers" && right.length === 4)
            ? right.length : 2);
      const visibleLeft = leftSide ? leftSide.visible : left;
      const visibleRight = rightSide ? rightSide.visible : right;
      const artistStart = state.mapLeft * 4;
      const mapTitle =
        state.lens === "albums"
          ? index.releaseTypes?.find((item) => item.value === state.releaseType)
              ?.label || "Releases"
          : state.lens === "songs"
            ? "Songs & recordings"
            : state.lens;
      const mapSummary = artistItems
        ? `${artistItems.length ? `${artistStart + 1}–${artistStart + left.length + right.length} of ` : ""}${quantity(artistItems.length, category, categoryPlural)} · current filters`
        : `${quantity(left.length + (type === "composition" ? versionCount : right.length), "connection")} · current filters`;
      const paths = (side, items) =>
        items
          .map((_, i) => {
            const endX = side === "left" ? 240 : 760;
            const middleX = side === "left" ? 340 : 660;
            const targetY = items.length > 2 ? (i + 0.5) * 420 / items.length : items.length === 1 ? 210 : i === 0 ? 140 : 290;
            return `<path d="M500 210 C${middleX} 210 ${middleX} ${targetY} ${endX} ${targetY}"/>`;
          })
          .join("");
      const member = window.ListeningAtlas?.members?.find(m => m.id === state.id);
      const bandMark = window.ListeningAtlas?.band === state.id;
      const mapHeading = picker || (albumType && window.AtlasListening) ||
        (type === "person" && !state.pairId && window.AtlasResonance) ? "h2" : "h1";
      const mapAction = single ? "" : `<button type="button" class="mf-map-results" data-mf-action="${type === "composition" ? "versions" : "results"}">${type === "composition" ? "Recording timeline" : "View results"} ↓</button>`;
      const atlasMark = member || bandMark
        ? `<div class="at-vinyl" style="--voice:${member?.color || "#f4ead3"}" aria-hidden="true"></div>`
        : "";
      return `<section class="mf-map"${type === "composition" ? ` data-composition-id="${escape(state.id)}"` : ""} aria-label="Connections around ${escape(entity?.name)}"><div class="mf-map-heading"><span class="mf-kicker">THE LISTENING MAP</span><span>${escape(albumType ? "Release / tracks / credits" : type === "composition" ? (single ? "Composition / credits" : editionListings ? "One composition / multiple listings" : "One composition / many performances") : type === "recording" ? "Recording / releases / credits" : mapTitle)}</span></div><div class="mf-map-layout"><svg class="mf-connections" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true">${paths("left", visibleLeft)}${paths("right", visibleRight)}<circle cx="500" cy="210" r="7"/></svg>${leftSide ? leftSide.html : `<div class="mf-map-side"><div class="mf-map-nodes">${left.map(([item, relation]) => node(item, relation, "left")).join("")}</div></div>`}<div class="mf-center ${albumType ? "mf-center-album" : ""}">${albumType ? sleeve(entity, "mf-focus-sleeve", false) : featuredCover || atlasMark || `<div class="mf-focus-symbol ${type === "person" ? "mf-person-symbol" : ""}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><span>${type === "composition" ? "♮" : type === "recording" ? "♫" : ""}</span></div>`}<span class="mf-kicker">${escape(entityLabel(entity))}${certainty(entity)}</span><${mapHeading}${mapHeading === "h1" ? ' tabindex="-1"' : ""}>${escape(entity?.name)}</${mapHeading}>${albumType ? `<div class="mf-billing">${list(index.billedArtists?.(state.id) || index.album(state.id).artists).map(a => pivot(a)).join(" &amp; ")}</div>` : escape(recordingArtist)}${count ? `<p>${escape(count)}</p>` : ""}${centerPlayer}${type === "recording" && !standalone && window.AtlasListening ? window.AtlasListening.saveButton(index.track(state.id)) : ""}${creditSummary}${state.personId ? `<span class="mf-context-note">Following ${escape(nameOf(get(state.personId)))}</span>` : ""}</div>${rightSide ? rightSide.html : `<div class="mf-map-side"><div class="mf-map-nodes">${right.map(([item, relation]) => node(item, relation, "right")).join("")}</div></div>`}</div><div class="mf-map-foot"><span role="status">${escape(mapSummary)}</span>${mapAction}</div>${artistItems ? mapPager("mapLeft", state.mapLeft, artistItems.length, 4, mapTitle) : ""}</section>`;
    }
    function sectionHeading(title, description, count) {
      return `<div class="mf-section-heading"><div><h2>${escape(title)}${Number.isFinite(count) ? `<span>${count}</span>` : ""}</h2>${description ? `<p>${escape(description)}</p>` : ""}</div></div>`;
    }
    function filters(showLenses = true, extra = "") {
      const currentType = typeOf(get(state.id));
      const band = ["person","composition"].includes(currentType) ? get(state.bandId) : null;
      const person = get(state.personId);
      const periods = [
        ["all", "All years"],
        ["before2000", "Before 2000"],
        ["2000s", "2000–2009"],
        ["2010s", "2010–2019"],
        ["2020s", "2020–2029"],
        ["undated", "Date unknown"],
      ];
      if (showLenses && state.lens === "albums")
        extra = `<label>Release type <select data-mf-filter="releaseType" aria-label="Filter release type">${(
          index.releaseTypes || [
            { value: "album", label: "Artist albums" },
            { value: "all", label: "All releases" },
          ]
        )
          .map(
            ({ value, label }) =>
              `<option value="${escape(value)}"${state.releaseType === value ? " selected" : ""}>${escape(value === "album" ? "Albums (including live)" : value === "all" ? "All releases" : label)}</option>`,
          )
          .join("")}</select></label>${extra}`;
      extra += `<label>Period <select data-mf-filter="era" aria-label="Filter by period">${periods.map(([id, text]) => `<option value="${id}"${state.era === id ? " selected" : ""}>${text}</option>`).join("")}</select></label>`;
      const guest = currentType === "person" && state.lens === "albums" && window.ListeningAtlas &&
        !window.ListeningAtlas.members.some(p=>p.id === state.id);
      const activeFilters = state.role !== "all" || state.personId || state.query || state.era !== "all" ||
        state.releaseType !== defaultReleases() || state.audio || state.scope === "band" || state.groupBy !== "band";
      const showFilters = activeFilters || stageContainer?.querySelector?.(".mf-refine[open]")?.dataset.for === state.id;
      const refine = guest ? `<details class="mf-refine" data-for="${escape(state.id)}"${showFilters ? " open" : ""}><summary>Filter credits</summary>` : "";
      topControls = `<div class="mf-controls">${showLenses ? `<nav class="mf-tabs" aria-label="Explore connections">${lenses.map((lens) => `<button type="button" data-mf-lens="${lens}" aria-pressed="${state.lens === lens}">${lens === "albums" ? "Releases" : lens[0].toUpperCase() + lens.slice(1)}</button>`).join("")}</nav>` : ""}${refine}<div class="mf-filter-row"><label>Credit <select data-mf-filter="role" aria-label="Filter by credit role"><option value="all"${state.role === "all" ? " selected" : ""}>All roles</option><option value="performer"${state.role === "performer" ? " selected" : ""}>Performer</option><option value="composer"${state.role === "composer" ? " selected" : ""}>Composer</option><option value="writer"${state.role === "writer" ? " selected" : ""}>All writing</option><option value="producer"${state.role === "producer" ? " selected" : ""}>Producer</option></select></label>${band ? `<div class="mf-segment" role="group" aria-label="Version scope"><button type="button" data-mf-scope="band" aria-pressed="${state.scope === "band"}">${escape(band.name)}</button><button type="button" data-mf-scope="all" aria-pressed="${state.scope === "all"}">All artists</button></div>` : ""}${person ? `<span class="mf-filter-chip">${escape(person.name)} <button type="button" data-mf-action="clear-person" aria-label="Clear musician filter">×</button></span>` : ""}${extra}<button class="mf-clear-filters" type="button" data-mf-action="clear"${state.role === "all" && !state.personId && !state.query && state.era === "all" && state.releaseType === defaultReleases() && !state.audio ? " hidden" : ""}>Clear filters</button></div>${guest ? "</details>" : ""}</div>`;
      return "";
    }
    function matchesRole(item) {
      return matchesCredit(item, state);
    }
    function matchesCredit(item, state) {
      if (state.role === "all" && !state.personId) return true;
      let recording;
      if (typeOf(item) === "recording" || item.performers)
        recording = track(item);
      if (recording) {
        const people =
          state.role === "composer"
            ? list(recording.writers).filter((person) =>
                list(person.roles).includes("composer"),
              )
            : state.role === "writer"
              ? recording.writers
              : state.role === "performer"
                ? recording.performers
                : state.role === "producer"
                  ? list(recording.producers)
                  : [
                      ...list(recording.performers),
                      ...list(recording.writers),
                      ...list(recording.producers),
                    ];
        return list(people).some(
          (person) => !state.personId || idOf(person) === state.personId,
        );
      }
      if (state.role === "composer" && item.composedCount > 0) return true;
      if (state.role === "performer" && item.performedCount > 0) return true;
      if (state.role === "producer" && item.producedCount > 0) return true;
      return list(item.roles).some((role) =>
        state.role === "composer"
          ? role === "composer"
          : state.role === "writer"
            ? ["composer", "writer", "lyricist"].includes(role)
            : role.includes(state.role),
      );
    }
    function matchesPeriod(item) {
      if (state.era === "all") return true;
      let dates = [item.date, item.membership?.detail?.begin];
      if (typeOf(item) === "composition")
        dates = list(index.song(idOf(item), context())?.interpretations).map(
          (version) => version.date,
        );
      else if (list(item.recordings).length)
        dates = item.recordings.map((version) => version.date);
      const years = dates.map(year).filter(Boolean).map(Number);
      if (state.era === "undated") return !years.length;
      if (state.era === "before2000")
        return years.some((value) => value < 2000);
      const decade = Number(state.era.slice(0, 4));
      return years.some((value) => value >= decade && value < decade + 10);
    }
    function albumIntro(album) {
      const artists = list(index.billedArtists(state.id));
      const players = unique([...list(album.releasePerformers), ...album.tracks.flatMap(t => trackPersonnel(t, album).confirmed)]
        .filter(p => typeOf(p) === "person"));
      if (players.length > 6) {
        // Keep the musicians whose careers the Atlas follows above the fold.
        const members = new Set(list(window.ListeningAtlas?.members).map(idOf));
        players.sort((a, b) => Number(members.has(idOf(b))) - Number(members.has(idOf(a))));
      }
      const names = players.slice(0, 6).map(p => pivot(p)).join(" · ");
      const other = players.length > 6
        ? `<details><summary>${players.length - 6} more</summary>${players.slice(6).map(p => pivot(p)).join(" · ")}</details>` : "";
      return `<header class="la-record">
        ${sleeve(album, "la-cover", false)}
        <div><small>${escape([albumYear(album), entityLabel(album.entity), album.attributes?.tracklist_partial && album.attributes.documented_track_count
          ? `${album.tracks.length} of ${album.attributes.documented_track_count} tracks indexed`
          : quantity(album.tracks.length, "track")].filter(Boolean).join(" · "))}</small>
        <h1 tabindex="-1">${escape(nameOf(album))}</h1>
        <div class="la-billed">${artists.map(a => pivot(a)).join(" &amp; ")}</div>
        ${window.MusicPlayback.control(state.id)}</div>
        ${names ? `<div class="la-players"><small>Players on this album</small><div>${names}${other}</div></div>` : ""}</header>
        ${window.AtlasLiner?.album(index,album) || ""}`;
    }
    // Recording billing can explain a discography entry even without a
    // performance credit. Never substitute the album artist or band members.
    function billedPeople(item, album) {
      // A lead already shown above the tracklist is not an extra guest.
      const shown = new Set([...list(item.performers), ...list(album.artists)].map(idOf));
      return unique(item.artists).filter(p => typeOf(p) === "person" && !shown.has(idOf(p)));
    }
    function trackBilling(item, album) {
      const people = billedPeople(item, album);
      return people.length
        ? `<div class="mf-track-billing">Billed on track · ${people.map(p => pivot(p)).join(" · ")}</div>`
        : "";
    }
    function compactTrack(item, i, album) {
      const listening = window.AtlasListening;
      const writers = list(item.writers);
      const matches = t => hasExactPlayback(t) && !window.MusicPlayback.resolve(t.id)?.editionMatch;
      const groups = versionGroups(item).filter(g => g.others.some(matches));
      const versions = unique(groups.flatMap(g => g.song.allInterpretations || g.song.interpretations)).filter(matches);
      const count = index.versionSummary(versions).main.length;
      const position = item.disc > 1 ? item.disc + "." + item.position : item.position || i + 1;
      const controls = listening.listen(item) || exactPlayback(item);
      const writerLine = writers.length && item.attributes?.writing_tradition !== "traditional"
        ? `<div class="la-written">Written by ${writers.map(w => pivot(w)).join(", ")}</div>` : "";
      const comparison = groups.map(({work,song}) => {
        const items = list(song.allInterpretations || song.interpretations).filter(matches);
        return `<div class="la-versions" data-local-versions data-composition-id="${escape(work.id)}">
          <div class="la-section"><h3>${escape(groups.length > 1 ? nameOf(work) : song.includesEditionListings ? "Compare listings" : "Compare recordings")}</h3><button type="button" class="mf-link" data-mf-versions="${escape(work.id)}">Full timeline ↗</button></div>
          ${splitRecordings(items, t => {
            const info = versionInfo(t);
            const credit = probableVersion(work,t) ? "Probable composition match" : info.credit;
            const tag = t.id === item.id ? "On this album" : credit;
            return `<div class="la-version-row">${timelineCover(t)}
              ${pivot(t, `<strong>${escape(info.artist)}&nbsp;<span aria-hidden="true">↗</span></strong><small>${escape(info.release)}</small>${tag ? `<em>${escape(tag)}</em>` : ""}`, "la-title")}
              ${versionListen(t,info)}${listening.saveButton(t)}</div>`;
          }, item.id)}
          <div class="la-inline"></div>
        </div>`;
      }).join("");
      const title = item.trackTitle || item.name;
      const songId = index.songForRecording?.(item.id);
      const titleLink = pivot(songId ? get(songId) : item, `<strong>${escape(title)}&nbsp;<span aria-hidden="true">↗</span></strong>`,
        "mf-track-title", songId ? `data-mf-version="${escape(item.id)}"` : "");
      return `<article class="mf-track-row la-album-row" data-track="${escape(item.id)}">
        <span class="mf-track-number">${escape(position)}</span>
        <div class="la-song">${titleLink}${trackBilling(item, album)}${writerLine}</div>
        <div class="la-on-track">${playerSummary(item, album)}</div>
        <span class="la-time">${duration(item.lengthMs)}</span><div class="la-actions">${controls}${listening.saveButton(item)}</div>
        <details name="album-track" class="la-reveal">
          <summary>Credits${count > 1 ? ` <span>· ${count} versions</span>` : ""}</summary>
          <div class="mf-track-credits">${performerCredits(item, album)}<div><span class="mf-credit-label">Written by</span>${writingCredits(item)}</div>
            ${list(item.producers).length ? `<div><span class="mf-credit-label">Produced by</span>${credits(item.producers)}</div>` : ""}</div>
          ${item.attributes?.performer_credit_caveat ? `<p class="mf-note">${escape(item.attributes.performer_credit_caveat)}</p>` : ""}
          ${comparison}
          <div class="la-row-paths"></div>
        </details>
      </article>`;
    }
    function songRow(value, i, withComparison = false, album = null, allowCompare = false) {
      const item = track(value);
      const entity = object(item);
      if (!item || !entity) return "";
      if (album && window.AtlasListening) return compactTrack(item, i, album);
      const note = item.attributes?.performer_credit_caveat;
      return `<article class="mf-track-row"><span class="mf-track-number">${escape(value.disc > 1 ? `${value.disc}.${value.position || i + 1}` : value.position || i + 1)}</span><div class="mf-track-main"><div class="mf-track-heading">${pivot(entity, `<strong>${escape(value.trackTitle || entity.name)}</strong><span aria-hidden="true">↗</span>`, "mf-track-title")}${withComparison ? versionListen(value) : exactPlayback(entity)}${window.AtlasListening?.saveButton(item) || ""}</div>${album ? trackBilling(item, album) : `<div class="mf-track-meta">${[
        representativeRelease(item),
      ]
        .filter(Boolean)
        .map((album) => pivot(album, escape(nameOf(album))))
        .join(
          "",
        )}${item.listeningHint ? `<span>${escape(item.listeningHint)}</span>` : ""}${versionArtists(item) ? `<span>${escape(versionArtists(item))}</span>` : ""}${withComparison && item.workMatch?.originalArtist ? `<strong>${escape(versionInfo(item).credit)}</strong>` : ""}${item.date ? `<span>${escape(dateLabel(item))}</span>` : ""}</div>`}${item.workMatch?.identityStatus === "inferred" ? `<p class="mf-probable">Probable same-composition link${evidenceButton(item.workMatch.identityEvidence, "Identity sources")}</p>` : ""}${
        list(item.works).length
          ? `<div class="mf-work-links"><span>Composition</span>${list(
              item.works,
            )
              .map(
                (work) =>
                  `${pivot(work)}${work.matchStatus === "inferred" ? `<span class="mf-probable">Probable composition match</span>${evidenceButton(work.matchEvidence, "Match sources")}` : ""}`,
              )
              .join(" · ")}</div>`
          : ""
      }${withComparison ? "" : album ? albumVersionLinks(item) : versionsLink(item)}<div class="mf-track-credits">${performerCredits(item, album)}<div><span class="mf-credit-label">Written by</span>${writingCredits(item)}</div>${list(item.producers).length ? `<div><span class="mf-credit-label">Produced by</span>${credits(item.producers)}</div>` : ""}</div>${note ? `<span class="mf-partial-credit">${escape(note)}</span>` : ""}${allowCompare && canCompare(item) ? `<button type="button" class="mf-compare-button" data-mf-compare="${escape(entity.id)}" aria-pressed="${[state.compare, state.compareTo].includes(entity.id)}">${state.compare === entity.id ? "First version selected" : state.compareTo === entity.id ? "Comparing this version" : "Compare lineup"}<span aria-hidden="true"> ⇄</span></button>` : ""}</div><span class="mf-duration">${duration(value.lengthMs)}</span></article>`;
    }
    function albumVersionLinks(item) {
      const albums = otherAlbumEdges(item);
      if (!albums.length) return versionsLink(item);
      const links = albums.map(([album, label]) => {
        const note = label === "probable version on" ? ' <small>(probable)</small>' : "";
        return pivot(album, escape(albumWithArtist(album)) + note, "mf-link", `aria-label="${escape(label)} ${escape(albumWithArtist(album))}"`);
      });
      const visible = links.slice(0, 2).join(" · ");
      const more = links.length > 2 ? `<details><summary>${links.length - 2} more</summary>${links.slice(2).join(" · ")}</details>` : "";
      return `<div class="mf-track-other-albums"><span>Versions on other releases</span> ${visible} ${more}</div>${versionsLink(item)}`;
    }
    function visibleAlbumTracks(album) {
      return list(album.tracks)
        .filter(
          (t) =>
            state.scope !== "band" ||
            !state.bandId ||
            list(t.bands).some((band) => band.id === state.bandId),
        )
        .filter(matchesRole)
        .filter(matchesPeriod);
    }
    function editionLabel(edition, siblings = []) {
      const formats = list(edition?.attributes?.media_formats).map(f =>
        f === "Digital Media" ? "Digital edition" : f.replace(/^(\d+)" Vinyl$/, "$1-inch vinyl"));
      const code = edition?.attributes?.country;
      let region = { XW: "Worldwide", XE: "Europe" }[code];
      if (!region && /^[A-Z]{2}$/.test(code || "") && typeof Intl.DisplayNames === "function") {
        region = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" }).of(code);
      }
      const label = [...formats, region].filter(Boolean).join(" · ") || "Release edition";
      const twins = siblings.filter(other => other.id !== edition.id && other.date === edition.date &&
          editionLabel(other) === label);
      if (!twins.length) return label;
      const number = item => list(item.attributes?.catalog_numbers).filter(n => n !== "[none]").join(", ");
      const same = twins.filter(t => number(t) === number(edition));
      const catalog = number(edition) || "No catalog number listed";
      if (!same.length) return label + " · " + catalog;
      const order = [...same, edition].map(item => item.id).sort();
      return label + " · " + (number(edition) ? catalog + " · " : "") + "Listing " + (order.indexOf(edition.id) + 1);
    }
    function albumPanel() {
      const album = index.album(state.id);
      const tracks = visibleAlbumTracks(album);
      const edition = get(album.representativeEditionId) || album.entity;
      const appearances = visibleAlbumTracks({tracks: album.unpositioned});
      const otherRecordings = appearances.length
        ? `<section class="mf-editions"><h3>Also documented on this release</h3><p>Track positions are unavailable for these recordings.</p><div class="mf-person-list">${appearances.map(item => pivot(item)).join("")}</div></section>` : "";
      const artwork = artworks[state.id] || artworks[album.familyId];
      const artworkSource = /^https?:/.test(artwork?.source || "")
        ? `<a href="${escape(artwork.source)}" target="_blank" rel="noopener noreferrer">Artwork source ↗</a>`
        : "";
      const aliases = [...new Set([...list(album.attributes?.aliases), ...list(edition?.attributes?.aliases)])].filter(a => typeof a === "string" && !nameOf(album).includes(`(${a})`));
      const caption = [
        albumYear(album) || "Release date not documented",
        list(album.artists).map(nameOf).join(", "),
        entityLabel(album.entity),
        aliases.length ? "Also released as " + aliases.join(", ") : "",
        album.selectedEditionId && list(album.editions).length > 1
          ? editionLabel(edition)
          : "",
      ]
        .filter(Boolean)
        .join(" · ");
      const description = album.attributes?.archival_series && album.description;
      const releaseCredits = [[album.releasePerformers, "Album personnel"], [album.releaseProducers, "Album produced by"],
        [album.releaseWriters, "Album writing credits"]]
        .filter(([people]) => list(people).length)
        .map(([people,title]) => `<div><span class="mf-credit-label">${title}</span><div class="mf-person-list">${credits(people)}</div></div>`).join("");
      const albumSources = [...list(album.releasePerformers), ...list(album.releaseProducers), ...list(album.releaseWriters)]
        .flatMap(p => list(p.evidence));
      const billingNote = tracks.some(t => billedPeople(t, album).length)
        ? '<p class="mf-note mf-billing-note">“Billed on track” names artists whose performance roles on that track are unconfirmed.</p>' : "";
      const total = list(album.tracks).length;
      const titles = tracks.length === total ? list(album.attributes?.program_titles) : [];
      const unlinked = titles.length ? `<section class="mf-editions"><h3>Also on this edition</h3>
        <p>The label lists these titles. The exact recordings are still unconfirmed.</p>
        ${titles.map(t => `<p>${t.disc > 1 ? "Disc " + escape(t.disc) + " · " : ""}${escape(t.position)} · ${escape(t.title)}</p>`).join("")}</section>` : "";
      const showAll = tracks.length < total ? `<button class="mf-link" type="button" data-mf-action="all-tracks">Show all ${total} tracks</button>` : "";
      const preferred = album.selectedEditionId && album.bestEditionId !== album.selectedEditionId ? get(album.bestEditionId) : null;
      const richer = preferred && index.album(preferred.id).tracks.filter(t => t.performers.length && t.writers.length).length >
        album.tracks.filter(t => t.performers.length && t.writers.length).length;
      const compare = richer ? `<p class="mf-note">${pivot(preferred, escape("View fuller track credits · " + editionLabel(preferred)))}</p>` : "";
      return `${filters(false)}${description ? `<p class="mf-release-context">${escape(description)}</p>` : ""}${releaseCredits ? `<details class="la-credits"><summary>Album credits</summary><section class="mf-release-credits">${releaseCredits}${evidenceButton(albumSources, "Album credit sources")}</section></details>` : ""}${sectionHeading(album.attributes?.tracklist_partial ? "Indexed tracks" : "Tracklist", window.AtlasListening && !aliases.length ? "" : caption, tracks.length)}${showAll}${compare}${billingNote}${tracks.length ? `<div class="mf-tracklist">${tracks.map((item, i) => songRow(item, i, false, album)).join("")}</div>` : total ? empty("No tracks match these filters", "") : empty("Tracklist unavailable", "This release has no numbered tracks in the archive.")}${
        unlinked}${list(album.editions).length > 1
          ? `<details class="mf-editions"><summary>${album.editions.length} documented editions</summary><div>${list(
              album.editions,
            )
              .map(
                (item) =>
                  `<div>${pivot(item, `<strong>${escape(editionLabel(item, album.editions))}</strong>`)}<span>${escape([item.date, quantity(list(item.tracks).length, "track"), list(item.tracks).length ? `${list(item.tracks).filter(t => list(t.performers).some(p => typeOf(p) === "person")).length} with named players` : ""].filter(Boolean).join(" · "))}</span></div>`,
              )
              .join("")}</div></details>`
          : ""
      }${otherRecordings}${artwork?.credit || artworkSource ? `<p class="mf-art-credit">${artwork?.credit ? escape(artwork.credit) + " " : ""}${artworkSource}</p>` : ""}${edition ? evidenceButton(edition.evidence, "Release sources") : ""}`;
    }
    function recordingPanel(standalone) {
      const item = index.track(state.id);
      const related = index.song(state.id);
      const tiers = trackPersonnel(item);
      const roster = [...tiers.likely,...tiers.album];
      const editions = recordingAlbums(item);
      const compilationRows = list(item.compilationAppearances).map(release => ({recording:item,release,evidence:release.evidence}));
      const personnel = (tiers.confirmed.length ?
        `<h3>On this recording</h3><div class="mf-person-list">${credits(tiers.confirmed)}</div>` : "") +
        (roster.length ? `<h3>Album personnel</h3><div class="mf-person-list">${credits(roster)}</div>` : "") +
        (tiers.confirmed.length || roster.length ? creditNotes(tiers,true) : '<p class="mf-note">No performer credits listed</p>');
      const writing = !standalone || list(item.writers).length || item.attributes?.writing_tradition === "traditional"
        ? `<h3>Written by</h3><div class="mf-person-list">${writingCredits(item)}</div>` : "";
      return `${filters(false)}${versionsLink(item)}${related?.possibleCompositionId ? `<p class="mf-note">A possible connection uses this title and source-backed artist context. This recording has no linked composition; its identity is unconfirmed.</p>` : ""}${recordingVersions(item)}${sectionHeading("The recording", [versionArtists(item), dateLabel(item)].filter(Boolean).join(" · "))}<div class="mf-recording-details"><section><h3>The composition</h3>${
        list(item.works).length
          ? list(item.works)
              .map((work) =>
                pivot(
                  work,
                  `<span aria-hidden="true">♮</span><strong>${escape(nameOf(work))}</strong><span>${work.matchStatus === "inferred" ? "Probable composition match · " : ""}Hear other versions ↗</span>`,
                  "mf-work-card",
                ),
              )
              .join("")
          : empty(
              "Composition not linked",
              "This recording has no documented composition link in the archive.",
            )
      }${writing}</section><section>${personnel}${item.attributes?.performer_credit_caveat ? `<p class="mf-note">${escape(item.attributes.performer_credit_caveat)}</p>` : ""}</section></div>${list(item.producers).length ? `<section class="mf-recording-producers"><h3>Produced by</h3>${credits(item.producers)}</section>` : ""}${sectionHeading("Releases with this recording", "")}<div class="mf-album-grid">${editions.map(album => card(album)).join("") || (compilationRows.length ? "" : empty("No release linked", "A release connection has not been documented."))}</div>${compilationAppearances({compilationAppearances:compilationRows}, [item])}${evidenceButton([...list(item.dateEvidence), ...list(item.albumSessionEvidence), ...[...list(item.performers), ...list(item.writers), ...list(item.producers)].flatMap(p => list(p.evidence))], "Recording sources")}`;
    }
    const lineup = item => item ? trackPersonnel(item).confirmed.filter(p => typeOf(p) === "person") : [];
    const canCompare = item => lineup(item).length > 0;
    function comparableGroups(items) {
      const documented = items.filter(canCompare);
      return index.groupListings?.(documented) || documented.map(t => [t]);
    }
    function comparePanel(interpretations) {
      if (!state.compare || state.compare === "none") return "";
      const a = interpretations.find((item) => idOf(item) === state.compare);
      const b = state.compareTo
        ? interpretations.find((item) => idOf(item) === state.compareTo)
        : null;
      if (!a?.entity || !canCompare(a) || (b && comparableGroups([a, b]).length < 2)) return "";
      if (!b?.entity)
        return `<aside class="mf-comparison"><div><span class="mf-kicker">LINEUP COMPARISON</span><h3>${escape(nameOf(a))}</h3><p>First version selected. Choose “Compare lineup” on another version to compare its documented track credits.</p></div><button type="button" class="mf-close" data-mf-action="clear-compare" aria-label="Clear comparison">×</button></aside>`;
      const first = lineup(a), second = lineup(b);
      const idsA = new Set(first.map(idOf)), idsB = new Set(second.map(idOf));
      const shared = first.filter(person => idsB.has(idOf(person)));
      const onlyA = first.filter(person => !idsB.has(idOf(person)));
      const onlyB = second.filter(person => !idsA.has(idOf(person)));
      const title = (value) =>
        `${albumWithArtist(representativeRelease(value) || value)}${year(value.date) ? ` · ${year(value.date)} ${value.dateBasis === "session" ? "session" : "release"}` : ""}`;
      const complete = a.personnelComplete && b.personnelComplete;
      return `<aside class="mf-comparison"><div class="mf-comparison-heading"><div><span class="mf-kicker">LINEUP COMPARISON</span><h3>${complete ? "Same music. Who changes?" : "Compare documented track credits"}</h3></div><button type="button" class="mf-close" data-mf-action="clear-compare" aria-label="Clear comparison">×</button></div><div class="mf-shared"><h4>${complete ? "Shared players" : "Credited on both tracks"} <span>${shared.length}</span></h4>${credits(shared, "No shared players in the documented credits")}</div><div class="mf-comparison-columns"><div><h4>${escape(title(a))}</h4><p class="mf-comparison-date">${escape(dateLabel(a))}</p><span class="mf-credit-label">Only in these credits</span>${credits(onlyA, "All documented players are shared")}</div><div><h4>${escape(title(b))}</h4><p class="mf-comparison-date">${escape(dateLabel(b))}</p><span class="mf-credit-label">Only in these credits</span>${credits(onlyB, "All documented players are shared")}</div></div><p class="mf-note">${complete ? "Compared from the documented performer credits for these two recordings." : "Personnel credits are incomplete. Either recording may have additional players."}</p></aside>`;
    }
    function compilationAppearances(song, versions) {
      const included = new Set(versions.map(t => t.id));
      const rows = list(song.compilationAppearances).filter(row => included.has(row.recording.id));
      if (!rows.length) return "";
      return `<details class="mf-appearances"><summary>Compilation appearances · ${rows.length}</summary><p>These releases include a recording listed above.</p>${rows.map(row => `<div>${pivot(releaseLink(row.recording, row.release))} <small>${escape([year(releaseLink(row.recording, row.release).date), versionArtists(row.recording)].filter(Boolean).join(" · "))}</small>${evidenceButton(row.evidence)}</div>`).join("")}</details>`;
    }
    function contextualVersions(song) {
      const rows = list(song.relatedRecordings).filter(item => state.scope !== "band" || !state.bandId ||
        [...list(item.bands), ...list(item.releaseArtists)].some(artist => idOf(artist) === state.bandId))
        .filter(matchesRole).filter(matchesPeriod);
      if (!rows.length) return "";
      return `<details class="mf-extra-interpretations mf-contextual-versions"><summary>Possible related recordings · ${rows.length}</summary><p class="mf-note">These title matches have no confirmed link to the composition and are excluded from the linked version count.</p>${rows.map(item => `<article class="mf-version"><div>${pivot(item, `<strong>${escape(nameOf(item))}</strong> ↗`)}${item.alternativeEditionOf ? `<p class="mf-probable">Possible alternate edition identity · ${pivot(get(item.alternativeEditionOf), "Compare linked recording")}. Matching release family, track position and length do not prove the same recording.</p>` : `<p class="mf-probable">Possible version · composition not linked</p>`}<p>${escape([versionArtists(item), dateLabel(item)].filter(Boolean).join(" · "))}</p><div>${list(item.albums).map(album => pivot(releaseLink(item, album))).join(" · ")}</div>${exactPlayback(item)}${evidenceButton(item.contextEvidence, "Context sources")}</div></article>`).join("")}</details>`;
    }
    function timelineCover(item) {
      const album = representativeRelease(item);
      return album ? pivot(album, sleeve(album, "mf-timeline-sleeve"), "mf-version-cover",
        `aria-label="Open album ${escape(albumWithArtist(album))}"`) : "";
    }
    function compositionPanel(single) {
      const song = index.song(state.id, context());
      if (!state.bandId) {
        const bands = unique(
          list(song.allInterpretations || song.interpretations).flatMap((item) => list(item.bands)),
        );
        if (bands.some(b => idOf(b) === window.ListeningAtlas?.band)) state.bandId = window.ListeningAtlas.band;
        else if (bands.length === 1) state.bandId = idOf(bands[0]);
      }
      const interpretations = list(song.interpretations)
        .filter(matchesRole)
        .filter(matchesPeriod);
      const {main, more, detail} = sections(interpretations);
      // The picker starts with the band. The timeline follows the dates of
      // the displayed recordings, including originals and references.
      const order = new Map(interpretations.map((t,i) => [t.id,i]));
      main.sort(([a],[b]) => order.get(a.id) - order.get(b.id));
      const groups = comparableGroups(interpretations);
      // Two editions of one track cannot establish a lineup change.
      const selected = !state.compareTo && groups.find(group => group.some(t => t.id === state.compare));
      const allowCompare = item => groups.length > 1 &&
        (!selected || item.id === state.compare || !selected.includes(item));
      if (!state.compare && interpretations.length === 2 && groups.length === 2) {
        state.compare = idOf(interpretations[0]);
        state.compareTo = idOf(interpretations[1]);
      }
      const row = (item, i) => `<div class="mf-version" data-version-row="${escape(idOf(item))}"><div class="mf-version-year">${timelineCover(item)}<strong>${year(item.date) || "?"}</strong><span>${item.dateBasis === "session" ? "SESSION" : item.dateBasis === "release" ? "RELEASE" : "UNDATED"}</span></div>${songRow(item, i, true, null, allowCompare(item))}</div>`;
      const renderListing = ([first,...extra], i) => {
        if (!extra.length) return row(first, i);
        const reveal = extra.some(t => [state.version,state.compare,state.compareTo].includes(t.id));
        const hint = extra.map(t => index.variantLabel(t) || t.name).join(" / ");
        return row(first,i) + `<details class="mf-other-cuts"${reveal ? " open" : ""}>
          <summary>${escape(hint)} · ${escape(nameOf(first.representativeAlbum))}</summary>
          ${extra.map(t => row(t,i)).join("")}</details>`;
      };
      const timeline = main.map(renderListing).join("") + secondary(more,
        more.map((group,i) => renderListing(group, main.length+i)).join(""));
      const emptyTimeline = empty("No versions in this view", "Clear the filters to see every version.");
      if (single) {
        if (hasRecordingFilter()) filters(false);
        return `${timeline ? `<div class="mf-versions" data-composition-id="${escape(state.id)}" hidden>${timeline}</div>` : emptyTimeline}${compilationAppearances(song, interpretations)}${contextualVersions(song)}`;
      }
      const total = song.totalVersionCount ?? list(song.interpretations).length;
      const scope = interpretations.length < total
        ? `<p class="mf-note">Filtered view · ${versionsLink(song.entity)}</p>`
        : !detail && total ? `<p class="mf-note">All ${total} linked recording${total === 1 ? "" : "s"} in this archive.</p>` : "";
      const description = [detail, "Dates show recording sessions where known and release dates otherwise."].filter(Boolean).join(" · ");
      return `${filters(false)}${scope}${sectionHeading("The life of a song", description, main.length)}${list(song.allInterpretations || song.interpretations).some((item) => item.workMatch?.matchStatus === "inferred") ? `<p class="mf-note mf-inference-note">Includes probable composition matches, labeled beside their recordings. Source-scoped composition identities remain separate.</p>` : ""}${list(song.writers).length ? `<div class="mf-composition-writers"><span class="mf-credit-label">Written by</span>${credits(song.writers)}</div>` : ""}${groups.length > 1 ? comparePanel(interpretations) : ""}<div class="mf-versions" data-composition-id="${escape(state.id)}">${timeline || emptyTimeline}</div>${compilationAppearances(song, interpretations)}${contextualVersions(song)}`;
    }
    function pairPanel() {
      if (
        !state.pairId ||
        typeOf(get(state.id)) !== "person" ||
        typeOf(get(state.pairId)) !== "person"
      )
        return "";
      const pair = index.pair(state.id, state.pairId, context());
      const ownRole = (item) => {
        if (state.role === "all") return true;
        const people =
          state.role === "performer"
            ? item.performers
            : state.role === "producer"
              ? item.producers
              : item.writers;
        return list(people).some(
          (person) =>
            idOf(person) === state.id &&
            (state.role !== "composer" ||
              list(person.roles).includes("composer")),
        );
      };
      const recordings = list(pair.timeline)
        .filter(matchesPeriod)
        .filter(ownRole);
      const creditRole = (rows) => state.role === "all" || list(rows).some(r =>
        r.subject === state.id && (state.role === "performer" ?
          ["performer", "instrument", "vocal", "conductor", "performing_orchestra", "orchestra"].includes(r.predicate) :
          state.role === "writer" ? ["composer", "writer", "lyricist"].includes(r.predicate) :
            state.role === "producer" ? /(^|_)producer$|^production$/.test(r.predicate) : r.predicate === state.role));
      const releases = index.groupSharedReleases(pair.sharedReleases,
        item => matchesPeriod(item) && creditRole(item.credits));
      const production = new Map();
      for (const item of pair.productionCredits) {
        if (!matchesPeriod(item.target) || !creditRole(item.credits)) continue;
        const key = item.scope === "release" ? index.familyOf(item.target.id) : item.target.id;
        if (!production.has(key)) production.set(key, []);
        production.get(key).push(item);
      }
      const shelfByFamily = new Map();
      for (const recording of recordings) {
        const album = representativeRelease(recording);
        if (!album || ["compilation","playlist","bootleg","broadcast"].includes(index.releaseType?.(album))) continue;
        const key = index.familyOf(album.id);
        // Keep a later edition for tracks exclusive to it, unless multiple issues are represented.
        shelfByFamily.set(key, shelfByFamily.has(key) && shelfByFamily.get(key).id !== album.id ? get(key) : album);
      }
      const albums = [...shelfByFamily.values()];
      const shelf = albums.length ? `<h4>Releases with shared tracks · ${albums.length}</h4><div class="mf-album-grid la-pair-shelf">${albums.map(a => card(a, [billing(a),albumYear(a)].filter(Boolean).join(" · "))).join("")}</div>` : "";
      const row = (item) =>
        `<div class="mf-pair-event"><span class="mf-pair-date">${escape(year(item.date) || "Undated")}</span><div>${pivot(item, `<strong>${escape(nameOf(item))}</strong><span aria-hidden="true">↗</span>`, "mf-track-title")}<small>${escape([dateLabel(item), item.listeningHint].filter(Boolean).join(" · "))}</small><div>${representativeRelease(item) ? pivot(representativeRelease(item)) : ""}</div></div>${window.AtlasListening?.listen(item) || exactPlayback(item)}</div>`;
      const targetLink = target => pivot(target, escape([
        target.type === "release" ? "Edition credit" : "Release group credit",
        (target.dateBasis === "session" ? albumYear(target) : target.date) || "Undated", target.attributes?.country, ...list(target.attributes?.media_formats),
      ].filter(Boolean).join(" · ")));
      const roleLabel = r => [r.predicate.replaceAll("_", " "), r.detail?.instrument,
        r.detail?.disc && (r.detail.scope || `Disc ${r.detail.disc}`)].filter(Boolean).join(" · ");
      const roleSummary = (credits, detailed = false) => [state.id, state.pairId].map(id => {
        const rows = credits.filter(r => r.subject === id);
        const roles = new Set(rows.map(r => {
          if (detailed) return roleLabel(r);
          if (r.predicate === "primary_artist") return "billed artist";
          if (["performer","instrument"].includes(r.predicate) && r.detail?.instrument)
            return r.detail.instrument === "drums (drum set)" ? "drums" : r.detail.instrument;
          return r.predicate.replaceAll("_", " ");
        }));
        if (!detailed) {
          if (roles.has("double bass") || roles.has("acoustic bass")) roles.delete("bass");
          if (roles.has("membranophone")) {
            roles.delete("membranophone");
            if (!roles.has("drums")) roles.add("percussion");
          }
          if (rows.some(r => r.detail?.instrument)) roles.delete("performer");
          if (roles.size > 1) roles.delete("billed artist");
        }
        return `<span><b>${escape(nameOf(get(id)))}</b> · ${escape([...roles].join(", "))}</span>`;
      }).join("");
      const releaseRow = item => {
        const sources = item.creditTargets.map(target =>
          `<div>${targetLink(target)}<div class="mf-pair-roles">${roleSummary(target.credits, true)}</div></div>`).join("");
        return `<div class="mf-pair-event"><span class="mf-pair-date">${escape(albumYear(item.creditTargets[0]) || "Undated")}</span><div>
          ${pivot(item, `<strong>${escape(nameOf(item))}</strong>`, "mf-track-title")}
          <small class="mf-pair-roles">${roleSummary(item.credits)}</small>
          <details class="mf-track-meta"><summary>${quantity(item.creditTargets.length, "credit source")}</summary>${sources}</details></div></div>`;
      };
      const productionRow = ([id, items]) => {
        const direction = item => `${escape(nameOf(get(item.production.subject)))} · ${escape(roleLabel(item.production))} → ${pivot(item.artist)}`;
        const directions = rows => [...new Set(rows.map(direction))].join(" · ");
        if (items[0].scope === "artist_relation")
          return `<p>${directions(items)} · documentary artist relation; recording or release not specified</p>`;
        if (items[0].scope === "recording")
          return `<p>${directions(items)} · ${pivot(get(id))} (recording credit)</p>`;
        const targets = unique(items.map(item => item.target));
        const sources = targets.map(target => `<p>${targetLink(target)} · ${directions(items.filter(item => item.target.id === target.id))}</p>`).join("");
        return `<p>${pivot(get(id))} (release credit) · ${directions(items)}</p><details><summary>${quantity(targets.length, "credit source")}</summary>${sources}</details>`;
      };
      return `<section class="mf-pair"><div class="mf-comparison-heading"><div><span class="mf-kicker">SHARED MUSIC</span><h3>${pivot(get(state.id))} &amp; ${pivot(get(state.pairId))}</h3></div><button class="mf-close" type="button" data-mf-action="clear-pair" aria-label="Close shared timeline">×</button></div>
        ${window.AtlasLiner?.pair(index,recordings,[state.id,state.pairId])||""}
        ${shelf}<h4>Shared recordings · ${recordings.length}</h4><p class="mf-note">${state.role === "all" ? "Documented performer credits for both musicians." : `${escape(nameOf(get(state.id)))}’s ${escape(state.role === "writer" ? "writing" : state.role)} credits among their shared recordings.`}</p><div class="mf-pair-timeline">${recordings.slice(0, 20).map(row).join("") || empty("No shared recordings in this view", "Shared release or production credits are listed separately below.")}${recordings.length > 20 ? `<details class="mf-pair-more"><summary>Show ${quantity(recordings.length - 20, "more shared recording")}</summary>${recordings.slice(20).map(row).join("")}</details>` : ""}</div>
        ${releases.length ? `<h4>Shared release credits · ${releases.length}</h4><p class="mf-note">Both musicians have credits on the same release. They may not play on the same track.</p><div class="mf-pair-timeline">${releases.map(releaseRow).join("")}</div>` : ""}
        ${production.size ? `<h4>Production connections · ${production.size}</h4><div class="mf-production-connections">${[...production].map(productionRow).join("")}<p class="mf-note">Production credits do not establish a shared performance.</p></div>` : ""}</section>`;
    }

    function clearStage() {
      if (stageContainer) {
        stageContainer.replaceChildren();
        stageContainer.hidden = true;
      }
      window.MusicPlayback?.syncComposition?.();
    }
    function render({ restoreScroll, focusHeading = false, snapshot } = {}) {
      if (destroyed) return;
      if (restoreScroll !== undefined)
        requestAnimationFrame(() => {
          if (!destroyed) window.scrollTo(0, restoreScroll);
        });
      const entity = get(state.id);
      if (!entity) {
        root.innerHTML = `${navigation()}<section class="mf-empty mf-not-found">
          <h1>Page not found</h1><p>This page isn’t in the Atlas. The address may be old or mistyped.</p>
          <a href="#opportunities">Go to the home page <span aria-hidden="true">→</span></a></section>`;
        clearStage();
        return;
      }
      // Home aliases and deep links should offer the same scope as in-map visits.
      if (window.ListeningAtlas?.members?.some(member => member.id === state.id))
        state.bandId = window.ListeningAtlas.band;
      focusModel = currentModel();
      if (!focusModel) {
        root.innerHTML = `<a class="mf-link" href="#opportunities">Back to the Atlas</a>${empty("This connection is unavailable", "Choose a musician, album or song from Discover.")}`;
        clearStage();
        return;
      }
      if (!state.lens) state.lens = state.pairId || state.releaseType || state.role !== "all" || state.scope === "band"
        ? "albums" : window.MusicFocusArtist?.entryLens?.(focusModel, index) || "albums";
      if (!state.releaseType) state.releaseType = defaultReleases();
      if (!state.bandId && entity.type === "ensemble") state.bandId = entity.id;
      topControls = "";
      const listening = window.AtlasListening;
      const release = ["release", "release_group"].includes(entity.type);
      const recording = entity.type === "recording";
      const work = entity.type === "composition";
      const versionPicker = listening && window.AtlasVersions;
      const standalone = versionPicker && recording && !index.songForRecording?.(state.id);
      const single = versionPicker && work &&
        (focusModel.totalVersionCount ?? list(focusModel.allInterpretations || focusModel.interpretations).length) === 1;
      let mountCareer;
      const panel = release
        ? albumPanel()
        : recording
          ? recordingPanel(standalone)
          : work
            ? compositionPanel(single)
            : window.MusicFocusArtist?.render
              ? window.MusicFocusArtist.render({
                  state,
                  model: focusModel,
                  index,
                  helpers: {
                    priorFocus: trail.at(-1)?.state.id,
                    mountCareer: fn => { mountCareer = fn; },
                    pivot,
                    card,
                    filters,
                    pairPanel,
                    sectionHeading,
                    empty,
                    escape,
                    year,
                    songRow,
                    versionsLink,
                    dateLabel,
                    evidenceButton,
                    credits,
                    sleeve,
                    matchesRole,
                    matchesPeriod,
                    hasExactPlayback,
                    exactPlayback,
                    list,
                    unique,
                    nameOf,
                    idOf,
                    typeOf,
                    more: (total) =>
                      total > state.limit
                        ? `<button type="button" class="mf-load-more" data-mf-action="more">Show more ${escape(state.lens)} <span>${total - state.limit} remaining</span></button>`
                        : "",
                  },
                })
              : empty(
                  "Artist view unavailable",
                  "Reload to open the artist explorer.",
                );
      const member = state.viaMember ||
        [...trail].reverse().find(step => window.ListeningAtlas?.members?.some(m => m.id === step.state.id))?.state.id;
      const entry = snapshot || history.state?.musicFocus;
      const restored = entry?.state?.id === state.id ? entry.expanded : null;
      const isOpen = restored?.map || stageContainer?.querySelector?.(".la-map-toggle[open]")?.dataset.for === state.id;
      const versions = work && listening && list(index.song(state.id, context()).interpretations)
        .filter(matchesRole).filter(matchesPeriod);
      const picker = standalone
        ? listening.comparison([index.track(state.id)], state.id, state, creditNotes, member)
        : versions?.length && versionPicker ? listening.comparison(versions, state.id, state, creditNotes, member) : "";
      const detailsPicker = Boolean(standalone && picker);
      const map = stage(focusModel, { picker, standalone: detailsPicker, single });
      const artist = entity.type === "person" && !state.pairId && window.AtlasResonance;
      const pairMembers = state.pairId && window.ListeningAtlas?.members?.filter(m => m.id === state.id || m.id === state.pairId);
      const together = window.AtlasTogether && state.id === window.ListeningAtlas?.band
        ? '<a class="tg-shortcut" href="#together">Played together →</a>'
        : window.AtlasTogether && pairMembers?.length === 2
          ? `<a class="tg-shortcut" href="${window.AtlasTogether.address(pairMembers,"all")}">Played together · Add a musician →</a>` : "";
      // Keep the song and its player above the fold on small screens.
      // An active filter stays visible and never changes while browsing.
      const narrowSong = picker && window.matchMedia?.("(max-width:600px)")?.matches;
      const hasFilter = hasRecordingFilter();
      const showSongFilters = hasFilter || stageContainer?.querySelector?.(".mf-song-filters[open]")?.dataset.for === state.id;
      const songControls = narrowSong && topControls
        ? `<details class="mf-refine mf-song-filters" data-for="${escape(state.id)}"${showSongFilters ? " open" : ""}>
            <summary>Filter recordings${hasFilter ? " · Active" : "<span>All artists · All years</span>"}</summary>
            ${topControls}</details>`
        : topControls;
      const head = navigation() + together + (!listening ? topControls + map :
        detailsPicker ? picker :
        picker ? songControls + picker + `<details class="la-map-toggle" data-for="${escape(state.id)}"${isOpen ? " open" : ""}><summary>Explore the composition map</summary>${map}</details>` :
        release ? albumIntro(index.album(state.id)) + `<div class="la-album-nav"><details class="la-map-toggle" data-for="${escape(state.id)}"${isOpen ? " open" : ""}><summary>Explore the album map</summary>${map}</details>
        <details class="la-filter-toggle"${state.role !== "all" || state.personId || state.era !== "all" || stageContainer?.querySelector?.(".la-filter-toggle[open]") ? " open" : ""}>
        <summary>Filter tracks</summary>${topControls}</details></div>` :
        (artist ? artist.artistHeader(entity, Boolean(mountCareer), panel.includes('class="mf-authored"')) : "") + listening.starters(focusModel, state) +
          (artist ? window.MusicFocusArtist?.outsideRecords?.(state, index, {escape, pivot, sleeve,
            expanded: restored?.outsideRecords ?? (stageContainer || root).querySelector?.(".mf-outside-more[open]")?.dataset.for === state.id}) || "" : "") + topControls +
          (artist && state.lens === "albums" && (mountCareer || panel.includes('class="mf-authored"'))
            ? `<details class="la-map-toggle" data-for="${escape(state.id)}"${isOpen ? " open" : ""}><summary>Connections map</summary>${map}</details>` : map));
      let discovery = "";
      if (listening && recording && !detailsPicker) discovery = listening.panel(index.track(state.id), member);
      if (listening && work && !picker) discovery = listening.comparison(versions, undefined, state, undefined, member);
      const detailsOpen = restored?.recordingDetails ?? (root.querySelector("#av-details[open]")?.dataset.for === state.id);
      const content = detailsPicker
        ? `<details id="av-details" class="mf-detail-toggle" data-for="${escape(state.id)}" tabindex="-1"${detailsOpen ? " open" : ""}><summary>Recording details</summary>${topControls}${map}<div class="mf-recording-body">${panel}</div></details>`
        : discovery + panel;
      if (stageContainer) {
        stageContainer.innerHTML = head;
        stageContainer.hidden = false;
      }
      root.innerHTML = `${stageContainer ? "" : head}<section class="mf-content" aria-label="Explore ${escape(entity.name)}">${content}</section>`;
      if (picker) {
        const node = (stageContainer || root).querySelector(".av-picker");
        if (!detailsPicker) window.AtlasVersions.select(node, node.dataset.avCurrent);
        node.querySelector("h1")?.setAttribute("tabindex", "-1");
        const note = node.querySelector(".ln-song");
        if (note && restored?.songNote !== undefined) note.open = restored.songNote;
        if (detailsPicker) setDetailsExpanded(detailsOpen);
      }
      const career = root.querySelector(".mf-career");
      if (career) mountCareer?.(career, restored?.career);
      if (restored?.row && release) {
        const row = Array.from(root.querySelectorAll?.("[data-track]") || []).find(r => r.dataset.track === restored.row);
        if (row) row.querySelector(".la-reveal").open = true;
      }
      if (restored?.credits && root.querySelector(".la-credits")) root.querySelector(".la-credits").open = true;
      if (restored?.writing) {
        const more = root.querySelector(".mf-authored details");
        if (more) more.open = true;
      }
      window.MusicPlayback?.syncComposition?.();
      window.AtlasListening?.refresh();
      if (focusHeading) {
        const heading = (stageContainer && !stageContainer.hidden ? stageContainer : root).querySelector("h1");
        heading?.focus({ preventScroll: true });
      }
      window.AtlasResonance?.paint(state.id);
    }
    function snapshotPage() {
      return {
        state: { ...state },
        trail: [...trail],
        scroll: window.scrollY,
        expanded: {
          career: root.querySelector(".mf-career")?.dataset.career,
          map: Boolean(stageContainer?.querySelector?.(".la-map-toggle[open]")),
          outsideRecords: Boolean((stageContainer || root).querySelector?.(".mf-outside-more[open]")),
          songNote: stageContainer?.querySelector?.(".ln-song")?.open,
          recordingDetails: root.querySelector("#av-details")?.open,
          credits: Boolean(root.querySelector(".la-credits[open]")),
          writing: Boolean(root.querySelector(".mf-authored details[open]")),
          row: root.querySelector(".la-reveal[open]")?.closest("[data-track]")?.dataset.track,
        },
      };
    }
    function saveCurrent() {
      const snapshot = snapshotPage();
      const key = parseHash()
        ? href(parseHash().id, parseHash())
        : location.hash;
      navigationCache.set(key, snapshot);
      history.replaceState({ ...history.state, musicFocus: snapshot }, "");
      return snapshot;
    }
    function open(id, settings = {}) {
      if (!get(id)) return;
      if (!settings.replace) window.AtlasNavigation?.save();
      const current = saveCurrent();
      // Carry the recording the listener followed, even when the dock is
      // playing a different version. Never select outside the linked work.
      const source = settings.version || state.id;
      const version = get(id)?.type === "composition" && get(source)?.type === "recording"
        && index.song(id)?.interpretations?.some(t => t.id === source) ? source : "";
      const next = normalState(id, {
        bandId: state.bandId,
        ...settings,
        version,
      });
      if (id !== state.id && !settings.replace)
        trail = [
          ...trail,
          { state: current.state, scroll: current.scroll },
        ].slice(-12);
      state = next;
      const snapshot = {
        state: { ...state },
        trail: [...trail],
        scroll:
          settings.scroll ??
          (stageContainer ? 0 : root.getBoundingClientRect().top + window.scrollY - 24),
      };
      navigationCache.set(href(id, state), snapshot);
      history[settings.replace ? "replaceState" : "pushState"](
        { ...history.state, ...(settings.replace ? {} : {atlasVisit:undefined,pairBack:undefined}), musicFocus: snapshot },
        "",
        href(id, state),
      );
      render({
        restoreScroll: Math.max(0, snapshot.scroll),
        focusHeading: true,
      });
      options.onNavigate?.(id, { ...state });
    }
    function update(settings) {
      window.AtlasNavigation?.save();
      saveCurrent();
      const changesSet = [
        "lens",
        "role",
        "scope",
        "bandId",
        "personId",
        "era",
        "releaseType",
        "audio",
        "groupBy",
      ].some((key) => key in settings);
      state = normalState(state.id, {
        ...state,
        ...(changesSet ? { mapLeft: 0, mapRight: 0, compare: "", compareTo: "", version:"", priorVersion:"" } : {}),
        ...settings,
      });
      history.pushState(
        {
          ...history.state,
          atlasVisit: undefined,
          pairBack: undefined,
          musicFocus: {
            state: { ...state },
            trail: [...trail],
            scroll: window.scrollY,
          },
        },
        "",
        href(state.id, state),
      );
      const active = document.activeElement;
      const key = active?.dataset?.mfFilter;
      const mapKey = active?.dataset?.mfMapSide;
      render();
      if (mapKey)
        (stageContainer || root)
          .querySelector(`[data-mf-map-side="${mapKey}"]:not([disabled])`)
          ?.focus({ preventScroll: true });
      if (key)
        (stageContainer?.querySelector(`[data-mf-filter="${key}"]`) || root.querySelector(`[data-mf-filter="${key}"]`))
          ?.focus({ preventScroll: true });
      options.onNavigate?.(state.id, { ...state });
    }
    function sync(snapshot) {
      if (destroyed) return;
      const parsed = parseHash();
      if (!parsed) {
        if (location.hash === "#dna") {
          state = snapshot?.state || normalState(options.startingArtist?.() || options.initialId);
          trail = list(snapshot?.trail);
          render({ restoreScroll: snapshot ? undefined : 0, snapshot });
        }
        return;
      }
      const key = href(parsed.id, parsed);
      const entry = history.state?.musicFocus;
      const saved = snapshot || (
        entry?.state?.id === parsed.id && href(parsed.id, entry.state) === key
          ? entry
          : navigationCache.get(key));
      const sameFocus = state.id === parsed.id;
      state =
        saved?.state?.id === parsed.id
          ? normalState(parsed.id, saved.state)
          : parsed;
      trail = saved ? list(saved.trail) : sameFocus ? trail : [];
      const restoreScroll = snapshot ? undefined : entry?.state?.id === parsed.id
        ? entry.scroll : (sameFocus || history.state?.atlasEntry ? undefined : 0);
      render({ restoreScroll, snapshot });
    }
    function back() {
      if (!trail.length && !history.state?.atlasEntry && !history.state?.pairBack) {
        location.hash = "opportunities";
        return;
      }
      history.back();
    }
    function setDetailsExpanded(open) {
      for (const button of (stageContainer || root).querySelectorAll?.("[data-av-details]") || [])
        button.setAttribute("aria-expanded", String(open));
    }
    function handleDetailsToggle(event) {
      const details = event.target;
      if (details.id !== "av-details" || details.dataset.for !== state.id || !root.contains(details)) return;
      setDetailsExpanded(details.open);
      const entry = history.state?.musicFocus;
      if (entry?.state?.id === state.id && entry.expanded?.recordingDetails !== details.open)
        saveCurrent();
    }
    function handleClick(event) {
      const link = event.target.closest("a");
      if (link?.dataset.viewPair || link?.hash?.startsWith("#together") || link?.classList.contains("ln-link")) {
        if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.button)
          saveCurrent();
        return;
      }
      const anchor = event.target.closest(".av-picker a[href^='#focus='],.ln-track[href^='#focus=']");
      if (anchor?.hash && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.button) {
        const params = new URLSearchParams(anchor.hash.slice(1));
        const id = params.get("focus");
        if (get(id)) {
          event.preventDefault();
          open(id, { bandId: state.bandId, scope: params.get("scope"), version: params.get("version") });
          return;
        }
      }
      const button = event.target.closest("button");
      if (!button || (!root.contains(button) && !stageContainer?.contains(button))) return;
      if (button.dataset.avDetails !== undefined) {
        const details = root.querySelector("#av-details");
        if (details) {
          details.open = true;
          setDetailsExpanded(true);
          details.focus({ preventScroll: true });
          const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
          details.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
        }
      } else if (button.dataset.mfVersions) {
        open(button.dataset.mfVersions, { scope: "all", bandId: state.bandId, role: "all", personId: "", era: "all",
          version:button.closest("[data-track]")?.dataset?.track });
      } else if (button.dataset.mfOpen) {
        const id = button.dataset.mfOpen;
        const target = get(id);
        const bandId = target?.type === "ensemble" ? id : state.bandId;
        const source = get(state.id);
        const isArtistToAlbum =
          source?.type === "person" &&
          ["release", "release_group"].includes(target?.type);
        const sameAlbum =
          ["release", "release_group"].includes(source?.type) &&
          ["release", "release_group"].includes(target?.type) &&
          index.familyOf(source.id) === index.familyOf(target.id);
        const viaMember = button.closest?.("[data-suggestion]")?.dataset.member || "";
        if (isArtistToAlbum && state.role !== "all") {
          const album = index.album(id);
          const filter = { role: state.role, personId: source.id };
          const matches = t => matchesCredit(t, filter);
          // A role can apply to a bonus track, or only to a particular release.
          // Never project a release credit onto the tracks in its program.
          const programs = [album, ...(target.type === "release_group" ? list(album.editions) : [])];
          const program = programs.find(e => list(e.tracks).some(matches));
          if (program) return open(program.id, { bandId, viaMember, ...filter });
          const credited = programs.find(e => {
            const release = index.album(e.id);
            return matches({ performers: list(release.releasePerformers),
              producers: release.releaseProducers, writers: release.releaseWriters });
          });
          open(credited?.id || id, { bandId, viaMember });
          const credits = root.querySelector(".la-credits");
          if (credits && credited) credits.open = true;
          return;
        }
        open(id, {
          bandId,
          viaMember,
          version: button.dataset.mfVersion || button.closest?.("[data-authored-take]")?.dataset.authoredTake,
          ...(sameAlbum && visibleAlbumTracks(index.album(id)).length
            ? {
                personId: state.personId,
                role: state.role,
                scope: state.scope,
                era: state.era,
              }
            : {}),
        });
      } else if (button.dataset.mfMapSide) {
        update({
          [button.dataset.mfMapSide]: Number(button.dataset.mfMapPage),
        });
      } else if (button.dataset.mfLens)
        update({ lens: button.dataset.mfLens, limit: 24, pairId: "" });
      else if (button.dataset.mfScope)
        update({ scope: button.dataset.mfScope });
      else if (button.dataset.mfPair) {
        update({ pairId: button.dataset.mfPair });
        root
          .querySelector(".mf-pair")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (button.dataset.mfCompare) {
        const id = button.dataset.mfCompare;
        update(
          !state.compare || state.compare === "none" || state.compareTo
            ? { compare: id, compareTo: "" }
            : state.compare === id
              ? { compare: "", compareTo: "" }
              : { compareTo: id },
        );
        root
          .querySelector(".mf-comparison")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (button.dataset.mfTrail !== undefined) {
        const step = trail[Number(button.dataset.mfTrail)];
        if (step) {
          trail = trail.slice(0, Number(button.dataset.mfTrail));
          open(step.state.id, {
            ...step.state,
            replace: true,
            scroll: step.scroll,
          });
        }
      } else if (button.dataset.mfEvidence) {
        options.onEvidence?.(JSON.parse(button.dataset.mfEvidence));
      } else {
        switch (button.dataset.mfAction) {
          case "versions": {
            const versions = root.querySelector(".mf-versions");
            versions?.scrollIntoView({ behavior: "smooth", block: "start" });
            versions
              ?.querySelector(".mf-track-title")
              ?.focus({ preventScroll: true });
            break;
          }
          case "career":
          case "authored":
          case "results": {
            const content = root.querySelector("#av-details .mf-recording-body") ||
              root.querySelector(({career:".mf-career", authored:".mf-authored"})[button.dataset.mfAction] || ".mf-content");
            const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
            content?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
            content?.querySelector("h2")?.setAttribute("tabindex", "-1");
            content?.querySelector("h2")?.focus({ preventScroll: true });
            break;
          }
          case "back":
            back();
            break;
          case "clear":
            update({
              audio: "",
              role: "all",
              personId: "",
              query: "",
              era: "all",
              releaseType: defaultReleases(),
            });
            break;
          case "all-tracks":
            update({ role: "all", scope: "all", personId: "", era: "all" });
            break;
          case "clear-person":
            update({ personId: "" });
            break;
          case "clear-compare":
            update({ compare: "none", compareTo: "" });
            break;
          case "clear-pair":
            update({ pairId: "" });
            break;
          case "more":
            update({ limit: (Number(button.dataset.shown) || state.limit) + 24 });
            break;
        }
      }
    }
    function handleChange(event) {
      if (event.target.dataset.mfFilter === "pairId" && event.target.value) {
        update({pairId: event.target.value});
        root.querySelector(".mf-pair")?.scrollIntoView({block:"start",behavior:"smooth"});
      } else if (event.target.dataset.mfFilter)
        update({
          [event.target.dataset.mfFilter]: event.target.value,
          limit: 24,
        });
    }
    function versionChanged(event) {
      if (event.target.dataset.avWork !== state.id) return;
      // Version swaps are one reading position. Back from an artist restores
      // the pair, filters and scroll without stepping through every tap.
      Object.assign(state, event.detail);
      const current = stageContainer.querySelector(".mf-trail [aria-current='page']");
      if (current) current.textContent = trailLabel(state.id, state.version);
      for (const row of stageContainer.querySelectorAll?.(".mf-versions [data-version-row]") || []) {
        if (row.dataset.versionRow !== state.version) continue;
        for (const parent of [".mf-extra-interpretations",".mf-other-cuts"]) {
          const details = row.closest(parent);
          if (details) details.open = true;
        }
      }
      history.replaceState(history.state, "", href(state.id, state));
      saveCurrent();
      options.onNavigate?.(state.id, { ...state });
    }
    stageContainer?.addEventListener("atlas-version", versionChanged);
    stageContainer?.addEventListener("click", handleClick);
    stageContainer?.addEventListener("change", handleChange);
    root.addEventListener("click", handleClick);
    root.addEventListener("change", handleChange);
    root.addEventListener("toggle", handleDetailsToggle, true);
    if (!options.managedNavigation) window.addEventListener("popstate", sync);
    if (initial?.state?.id === state.id && (options.restored || href(state.id, initial.state) === href(state.id, state)))
      state = normalState(state.id, initial.state);
    render({ restoreScroll: options.restored ? undefined : initial?.scroll, snapshot:options.restored });
    saveCurrent();
    return {
      open,
      back,
      sync,
      snapshot: snapshotPage,
      getState: () => ({ ...state }),
      destroy() {
        destroyed = true;
        stageContainer?.removeEventListener("atlas-version", versionChanged);
        stageContainer?.removeEventListener("click", handleClick);
        stageContainer?.removeEventListener("change", handleChange);
        root.removeEventListener("toggle", handleDetailsToggle, true);
        root.innerHTML = "";
        clearStage();
        root.removeEventListener("click", handleClick);
        root.removeEventListener("change", handleChange);
        window.removeEventListener("popstate", sync);
        root.classList.remove("music-focus");
      },
    };
  }
  window.MusicFocus = { mount, href };
})();
