/* Artist views keep each credit attached to its named artist and recording. */
(function (root) {
  "use strict";
  const list = (value) => (Array.isArray(value) ? value : []);
  const entity = (value) => value?.entity || value;
  const id = (value) => entity(value)?.id;
  const name = (value) => entity(value)?.name || "Untitled";
  const unique = (values) => [
    ...new Map(
      list(values)
        .filter(id)
        .map((value) => [id(value), value]),
    ).values(),
  ];
  const alpha = (a, b) =>
    name(a).localeCompare(name(b)) ||
    String(id(a)).localeCompare(String(id(b)));
  const chronological = (a, b) =>
    (a.date || "9999").localeCompare(b.date || "9999") || alpha(a, b);
  const performerRoles = new Set([
    "performer",
    "instrument",
    "vocal",
    "conductor",
    "performing_orchestra",
    "orchestra",
  ]);
  const writerRoles = new Set(["composer", "writer", "lyricist"]);
  const outwardArrow = '<span class="mf-inline-arrow" aria-hidden="true">↗</span>';
  const producerRole = (role) => /(^|_)producer$|^production$/.test(role || "");
  const roleMatches = (credit, role) =>
    role === "all" ||
    (role === "performer"
      ? performerRoles.has(credit)
      : role === "writer"
        ? writerRoles.has(credit)
        : role === "producer"
          ? producerRole(credit)
          : credit === role);
  function period(item, state, helpers = {}) {
    if (helpers.matchesPeriod) return helpers.matchesPeriod(item);
    const y = Number(/^\d{4}/.exec(item?.date || "")?.[0]);
    return (
      !state.era ||
      state.era === "all" ||
      (state.era === "undated"
        ? !y
        : state.era === "before2000"
          ? y > 0 && y < 2000
          : state.era === "2000s"
            ? y >= 2000 && y < 2010
            : state.era === "2010s"
              ? y >= 2010 && y < 2020
              : state.era === "2020s"
                ? y >= 2020 && y < 2030
                : true)
    );
  }
  function creditRoles(track, artistId) {
    return [
      ...new Set([
        ...list(track.performers)
          .filter((p) => id(p) === artistId)
          .flatMap((p) => (list(p.roles).length ? p.roles : ["performer"])),
        ...list(track.writers)
          .filter((p) => id(p) === artistId)
          .flatMap((p) => (list(p.roles).length ? p.roles : ["writer"])),
        ...list(track.producers)
          .filter((p) => id(p) === artistId)
          .flatMap((p) => (list(p.roles).length ? p.roles : ["producer"])),
        ...list(track.credits)
          .filter((r) => r.subject === artistId)
          .map((r) => r.predicate),
      ]),
    ];
  }
  function selection({ state, model, index, helpers = {} }) {
    const artistId = id(model) || state.id;
    const ownCredits = list(model.credits);
    const tracks = unique([
      ...list(model.recordings),
      ...list(model.performances),
      ...list(model.writings),
      ...ownCredits.map((r) => index.track(r.object)).filter(Boolean),
    ]);
    const inScope = (track) =>
      state.scope !== "band" ||
      !state.bandId ||
      list(track.bands).some((b) => id(b) === state.bandId);
    const relatedTracks = tracks.filter(inScope);
    const relatedIds = new Set(relatedTracks.map(id));
    const matches = (track, personId = artistId) =>
      (state.role === "all" ||
        creditRoles(track, personId).some((role) =>
          roleMatches(role, state.role),
        )) &&
      (!state.personId ||
        state.personId === personId ||
        creditRoles(track, state.personId).length > 0);
    const creditedTracks = relatedTracks.filter((track) => matches(track));
    const playableOnly = state.lens === "songs" && state.audio === "playable";
    const visibleTracks = creditedTracks
      .filter(track => !playableOnly || helpers.hasExactPlayback?.(track))
      .filter((track) => period(track, state, helpers))
      .sort(chronological);
    const works = unique(list(model.songs)).filter((work) => {
      const interpretations = list(index.song(id(work))?.interpretations);
      // Recordings are the navigable row; retain unrecorded authored works too.
      if (playableOnly || interpretations.length || (state.scope === "band" && state.bandId))
        return false;
      const roles = list(work.roles);
      if (
        !roles.length ||
        (state.role !== "all" &&
          !roles.some((role) => roleMatches(role, state.role)))
      )
        return false;
      return (
        (!state.personId || state.personId === artistId) &&
        period(work, state, helpers)
      );
    });
    const albums = unique(list(model.albums))
      .filter(
        (album) =>
          state.lens !== "albums" ||
          index.releaseMatches(album, state.releaseType || "album"),
      )
      .map((album) => {
        const matching = unique(
          list(album.allTracks).length ? album.allTracks : album.tracks,
        ).filter(
          (track) =>
            inScope(track) &&
            matches(track) &&
            relatedIds.has(id(track)),
        );
        const direct = ownCredits.filter(
          (r) => index.familyOf(r.object) === id(album),
        );
        const hasDirect = direct.some((r) =>
          roleMatches(r.predicate, state.role),
        );
        if (!matching.length && !hasDirect) return null;
        if (state.personId && state.personId !== artistId && !matching.length)
          return null;
        return {
          ...album,
          matchingTracks: matching,
          focusedRoles: [
            ...new Set([
              ...matching.flatMap((t) => creditRoles(t, artistId)),
              ...direct.map((r) => r.predicate),
            ]),
          ],
        };
      })
      .filter((album) => album && period(album, state, helpers))
      .sort(chronological);
    const byId = new Map();
    for (const project of list(model.projects)) {
      const key = id(project);
      if (!key) continue;
      if (!byId.has(key))
        byId.set(key, { ...project, memberships: [], recordings: [] });
      const row = byId.get(key);
      if (project.membership) row.memberships.push(project.membership);
    }
    if (entity(model)?.type === "person") {
      for (const track of visibleTracks)
        for (const band of list(track.bands)) {
          if (!byId.has(id(band)))
            byId.set(id(band), { ...band, memberships: [], recordings: [] });
          byId.get(id(band)).recordings.push(track);
        }
    } else {
      for (const row of byId.values())
        row.recordings = visibleTracks.filter((t) =>
          list(t.performers).some((p) => id(p) === id(row)),
        );
    }
    const membershipPeriod = (r) => {
      if (!state.era || state.era === "all") return true;
      const begin = Number(/^\d{4}/.exec(r.detail?.begin || "")?.[0]);
      const end = Number(/^\d{4}/.exec(r.detail?.end || "")?.[0]);
      if (state.era === "undated") return !begin && !end;
      if (!begin && !end) return false;
      const [from, to] =
        state.era === "before2000"
          ? [0, 1999]
          : state.era === "2000s"
            ? [2000, 2009]
            : state.era === "2010s"
              ? [2010, 2019]
              : [2020, 2029];
      // An unknown start proves only the end year, never every earlier decade.
      return (begin || end) <= to && (end || Infinity) >= from;
    };
    const projects = [...byId.values()]
      .filter((row) => {
        row.recordings = unique(row.recordings);
        const assertions = row.memberships;
        row.memberships = assertions.filter(r => {
          if (!membershipPeriod(r)) return false;
          if (!state.era || state.era === "all" || r.detail?.begin) return true;
          const end = String(r.detail?.end || "").slice(0, 4);
          // A more precise assertion for this member and group takes priority.
          return !assertions.some(other => other.detail?.begin &&
            (!end || String(other.detail.end || "").slice(0, 4) === end));
        });
        return (
          row.recordings.length ||
          (state.role === "all" &&
            !state.personId &&
            row.memberships.length &&
            (state.scope !== "band" ||
              !state.bandId ||
              id(row) === state.bandId ||
              entity(model)?.type === "ensemble"))
        );
      })
      .sort(alpha);
    const visibleIds = new Set(visibleTracks.map(id));
    const collaboratorRows = unique([
      ...list(model.productionConnections).map(connection => connection.artist),
      ...list(model.collaborators),
    ]);
    const collaborators = collaboratorRows.map((person) => {
      if (state.personId && ![artistId, id(person)].includes(state.personId)) return null;
      const recordings = unique(list(person.recordings)).filter(track => visibleIds.has(id(track)));
      const sharedReleases = index.groupSharedReleases(list(person.sharedReleases), release =>
        period(release, state, helpers) &&
        list(release.credits).some(r => r.subject === artistId && roleMatches(r.predicate, state.role)) &&
        (state.scope !== "band" || !state.bandId || index.relations.some(r =>
          r.object === id(release) && r.subject === state.bandId && r.predicate === "primary_artist")));
      const productionCredits = list(model.productionConnections).filter(connection =>
        id(connection.artist) === id(person) && (state.role === "all" || (connection.incoming
          ? list(connection.credits).some(r => r.subject === artistId && roleMatches(r.predicate, state.role))
          : state.role === "producer")) &&
        period(connection.target, state, helpers) &&
        (state.scope !== "band" || !state.bandId ||
          (connection.scope === "recording" ? inScope(connection.target) :
            connection.scope === "release" && index.relations.some(r =>
              r.object === id(connection.target) && r.subject === state.bandId && r.predicate === "primary_artist"))));
      return { ...person, recordings, sharedReleases, productionCredits,
        sharedCount: recordings.length, sharedReleaseCount: sharedReleases.length,
        albums: unique([...recordings.flatMap(t => list(t.albums).filter(a => !list(t.compilationAppearances).some(c => id(c) === id(a)))), ...sharedReleases]) };
    }).filter(person => person && (person.recordings.length || person.sharedReleases.length || person.productionCredits.length))
      .sort((a, b) => b.sharedCount - a.sharedCount || b.sharedReleaseCount - a.sharedReleaseCount || alpha(a, b));
    return {
      artistId,
      tracks: visibleTracks,
      albums,
      songs: [...visibleTracks, ...works].sort(chronological),
      projects,
      collaborators,
    };
  }
  function items(options) {
    const selected = selection(options);
    return selected[options.state.lens] || [];
  }
  // Only label the curated studio catalog as studio recordings. A generic
  // Album tag elsewhere in the archive does not establish that distinction.
  function bandAlbumSummary(rows) {
    const studio = new Set(list(root.ListeningAtlas?.studio).map(a => a.id));
    const recorded = rows.filter(a => studio.has(id(a))).length;
    const live = rows.filter(a => a.releaseType === "live_album").length;
    if (!recorded || recorded + live !== rows.length) return "";
    return [`${recorded} studio album${recorded === 1 ? "" : "s"}`,
      live && `${live} live album${live === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
  }
  function albumRole(album) {
    const roles = list(album.focusedRoles);
    const labels = [];
    if (roles.some(r => performerRoles.has(r))) labels.push("Performer");
    if (roles.some(r => writerRoles.has(r))) labels.push("Songwriting");
    if (roles.some(producerRole)) labels.push("Production");
    if (roles.includes("arranger")) labels.push("Arranging");
    if (roles.includes("liner_notes")) labels.push("Liner notes");
    return labels.join(" · ") || (roles.includes("primary_artist") ? "Billed artist" : "");
  }
  // A song can put a writer in somebody else's discography. Name a documented
  // song from the displayed edition, without attributing the performance.
  function writingExample(album, artistId) {
    if (!album.focusedRoles.length || !album.focusedRoles.every(r => writerRoles.has(r)))
      return "";
    const program = new Set(list(album.tracks).map(id));
    for (const track of album.matchingTracks) {
      if (!program.has(id(track))) continue;
      const roles = creditRoles(track, artistId);
      if (!roles.some(r => writerRoles.has(r))) continue;
      const verb = roles.includes("writer") || (roles.includes("composer") && roles.includes("lyricist"))
        ? "Wrote" : roles.includes("composer") ? "Composed" : "Wrote lyrics for";
      const title = list(track.works).length === 1 ? name(track.works[0]) : name(track);
      return `${verb} “${title}”`;
    }
    return "";
  }
  // A billing, a membership or another artist's interpretation cannot establish
  // a performance. Check the actual selected tracks and direct release credits.
  function performanceAlbums(model, albums, index) {
    const targets = list(model.credits).filter(index.documentedPerformance).map(r => r.object);
    const recordings = new Set(targets);
    const releases = new Set(targets.map(index.familyOf));
    return albums.filter(album => releases.has(id(album)) ||
      album.matchingTracks.some(track => recordings.has(id(track))));
  }

  const sharedRecordCache = new WeakMap();
  const sessionStart = value => /^\d{4}(?:-\d\d){0,2}(?=\/|$)/.exec(value || "")?.[0];
  function releaseSession(release) {
    const attrs = release?.attributes;
    return sessionStart(attrs?.recording_date || attrs?.session_date || attrs?.album_session);
  }
  function sharedRecordDate(recording, release) {
    const session = sessionStart(recording?.sessionDates?.[0]) ||
      sessionStart(recording?.albumSession) || releaseSession(release);
    const date = session || sessionStart(release?.date || recording?.releaseDate);
    return {date, released: !session && release?.dateBasis !== "session"};
  }
  // Only claim one record predates another when their documented dates agree.
  // A year or month alone leaves the rest of that period open.
  function predates(date, limit) {
    const latest = date.length === 4 ? date + "-12-31" : date.length === 7 ? date + "-31" : date;
    const earliest = limit.length === 4 ? limit + "-01-01" : limit.length === 7 ? limit + "-01" : limit;
    return latest < earliest;
  }
  function recordsTogether(artistId, index) {
    const atlas = root.ListeningAtlas;
    const members = list(atlas?.members);
    if (!members.some(member => member.id === artistId)) return [];
    if (!sharedRecordCache.has(index)) sharedRecordCache.set(index, new Map());
    const pairs = sharedRecordCache.get(index);
    const bandAlbum = album => index.billedArtists(album.id).some(artist => artist.id === atlas.band);
    const byDate = (a, b) => a.date.localeCompare(b.date) || Number(a.released) - Number(b.released) || alpha(a.album, b.album);

    function earliestOutside(pair) {
      const { recordings, releaseOnly } = index.playedTogether(pair);
      const bandDates = [];
      const candidates = [];
      const add = (album, target, recording) => {
        const when = sharedRecordDate(recording, target || album);
        if (when.date) candidates.push({album, target, recording, ...when});
      };
      for (const track of recordings) {
        const album = track.representativeAlbum;
        if (track.bands.some(band => band.id === atlas.band)) {
          bandDates.push(sharedRecordDate(track, album).date);
        } else if (album && !bandAlbum(album)) {
          add(album, null, track);
        }
      }
      for (const album of releaseOnly) {
        for (const target of album.creditTargets) {
          if (!bandAlbum(target)) add(album, target);
        }
      }
      return candidates.filter(row => bandDates.every(date => date && predates(row.date, date))).sort(byDate)[0];
    }

    return members.filter(member => member.id !== artistId).flatMap(member => {
      const pair = [artistId, member.id].sort();
      const key = pair.join("|");
      if (!pairs.has(key)) pairs.set(key, earliestOutside(pair));
      const row = pairs.get(key);
      return row ? [{ ...row, member }] : [];
    }).sort(byDate);
  }

  function outsideRecords(state, index, {escape, pivot, sleeve, expanded}) {
    if (state.pairId || state.lens !== "albums" || state.era !== "all" || state.role !== "all" ||
        state.scope === "band" || state.releaseType !== "album") return "";
    const atlas = root.ListeningAtlas;
    const rows = recordsTogether(state.id, index);
    if (!rows.length) return "";
    function row({ album, target, recording, date, released, member }) {
      const destination = recording ? index.releaseForRecording(recording, album) || album : target;
      const billing = index.billing(id(destination)) || index.billing(id(album));
      return pivot(destination, `<span class="mf-outside-year"><time datetime="${escape(date)}">${escape(date.slice(0, 4))}</time>${released ? "<small>released</small>" : ""}</span>
        ${sleeve(album)}<span class="mf-outside-record"><strong>${escape(name(album))}&nbsp;${outwardArrow}</strong>${billing ? `<small>${escape(billing)}</small>` : ""}</span>
        <span class="mf-outside-person">${atlas.voiceDot(member.id)}<span>${escape(member.name)}</span></span>`, "mf-outside-row");
    }
    const more = rows.slice(1).map(row).join("");
    return `<section class="mf-outside" aria-label="Records together outside the band"><h2>Records together outside the band</h2>
      ${row(rows[0])}${more ? `<div class="mf-outside-wide">${more}</div><details class="mf-outside-more" data-for="${escape(state.id)}"${expanded ? " open" : ""}>
        <summary>More records together</summary>${more}</details>` : ""}</section>`;
  }

  // Scope each connection to the selected cut. Billing can identify an
  // album artist, but it cannot supply an instrument or a performance.
  function memberConnections(track, album, artistId, index, atlas) {
    const roster = list(atlas?.members);
    const billed = list(album.primaryArtists);
    if (!roster.length || billed.some(p => id(p) === atlas.band)) return [];
    const members = new Set(roster.map(id));
    members.delete(artistId);
    const found = new Map();
    function add(person, scope) {
      const key = id(person);
      if (!members.has(key) || found.has(key)) return;
      const credits = list(person.credits).filter(c => c.subject === key &&
        (scope !== "track" || c.object === id(track)) && index.documentedPerformance(c) &&
        c.detail?.role_basis !== "review");
      if (!credits.length) return;
      const parts = index.performanceParts(credits);
      const instrument = parts.filter(p => p !== "percussion" || !parts.includes("drums")).join(", ");
      const role = scope === "track" ? instrument || "performer" :
        instrument ? instrument + " on album" : "album personnel";
      found.set(key, {person, scope, role});
    }
    for (const person of list(track.performers)) add(person, "track");
    // Check the actual issue for edition-only tracks. albumPersonnel excludes
    // compilations, complete track rosters and unrelated editions or discs.
    const issue = index.releaseForRecording(track, album);
    const release = issue && (id(issue) === id(album) ? album : index.album(id(issue)));
    if (release) {
      const tiers = index.performanceTiers?.(track, release);
      for (const person of tiers?.likely || []) add(person, "likely");
      for (const person of tiers?.album || index.albumPersonnel(track, release)) add(person, "album");
      for (const person of billed) {
        const key = id(person);
        if (members.has(key) && !found.has(key) && index.documentedAlbumArtist(release, key))
          found.set(key, {person, scope:"billing", role:"album artist"});
      }
    }
    return [...found.values()];
  }

  // Group only named, sourced works. A direct recording credit without a
  // matching work stays on that recording, even if a title looks familiar.
  function authoredPanel(model, selected, state, index, helpers) {
    if (!["all", "writer", "composer"].includes(state.role)) return "";
    const { escape, pivot, sleeve, priorFocus } = helpers;
    const { artistId } = selected;
    const atlas = root.ListeningAtlas;
    const members = new Set(list(atlas?.members).map(id));
    const groups = new Map();
    const origin = priorFocus && index.familyOf(priorFocus);
    const add = (track, album, work, billing, rank) => {
      const key = work ? index.compositionIds(id(work))[0] : id(track);
      const score = origin && [id(work), id(track), id(album)].includes(origin) ? rank - 4 : rank;
      const existing = groups.get(key);
      if (!existing || score < existing.score)
        groups.set(key, { track, album, work, billing, score });
    };
    for (const album of selected.albums) {
      const billed = list(album.primaryArtists).length ? album.primaryArtists : list(album.artists);
      const billing = index.billing(id(album)) || "Release artist not documented";
      const rank = billed.some(a => id(a) === atlas?.band) ? 0
        : billed.some(a => id(a) === artistId) ? 3
        : billed.some(a => members.has(id(a))) ? 1 : 2;
      for (const track of album.matchingTracks) {
        const writer = list(track.writers).find(p => id(p) === artistId);
        const targets = new Set(list(writer?.credits).filter(r => index.documented(r) &&
          roleMatches(r.predicate, state.role)).map(r => r.object));
        if (!targets.size) continue;
        const works = list(track.works).filter(w => targets.has(id(w)) && w.matchStatus === "documented");
        if (works.length) {
          for (const work of works) add(track, album, work, billing, rank);
        } else if (targets.has(id(track))) add(track, album, null, billing, rank);
      }
    }
    const rows = [...groups.values()].sort((a,b) => a.score - b.score);
    if (!rows.length) return "";
    function entry({ track, album, work, billing }, compact) {
      const title = escape(name(work || track));
      const links = memberConnections(track, album, artistId, index, atlas);
      const solo = album.primaryArtists?.length === 1 && links.some(l => id(l.person) === id(album.primaryArtists[0]));
      const bandCover = !members.has(artistId) && billing === "The Bad Plus" &&
        [...list(album.primaryArtists), ...list(album.artists)].some(a => id(a) === atlas?.band);
      const byline = solo ? "" : bandCover ? "Recorded by The Bad Plus" : escape(billing);
      const take = compact
        ? pivot(work || track, `<strong>${title}&nbsp;${outwardArrow}</strong><small>${[byline,escape(name(album))].filter(Boolean).join(" · ")}</small>`, "mf-authored-row")
        : pivot(track, `${sleeve(album)}<span><strong>${title}&nbsp;${outwardArrow}</strong>
          ${byline && `<span>${byline}</span>`}<small>${escape(name(album))}</small></span>`, "mf-authored-take");
      const players = links.map(({person,scope,role}) => {
        const label = escape(name(person));
        const part = escape(role[0].toUpperCase() + role.slice(1));
        return pivot(person, `${atlas.voiceDot(id(person))}<span><b>${label}&nbsp;${outwardArrow}</b> · ${part}</span>`,
          "mf-authored-member", `data-member-credit="${scope}" aria-label="${label} · ${part} · ${title}"`);
      }).join("");
      const context = `data-authored-album="${escape(id(album))}" data-authored-take="${escape(id(track))}"`;
      if (compact) return `<article class="mf-authored-more" ${context}>${take}${players}</article>`;
      const versions = work ? index.song(id(work)).interpretations : [];
      const original = versions.find(t => t.workMatches.some(w => w.originalArtist && w.matchStatus === "documented"));
      const link = (target, label) => pivot(target, `${label}&nbsp;${outwardArrow}`, "mf-authored-work",
        `aria-label="${label} · ${title}"`);
      const actions = work ? `
        ${original && id(original) !== id(track) ? link(original, "Original artist") : ""}
        ${link(work, versions.length > 1 ? "All versions" : "Composition")}` : "";
      const footer = players || actions ? `<div>${players}${actions}</div>`
        : '<small>Writing credit on this recording</small>';
      return `<article class="mf-authored-card" ${context}>${take}${footer}</article>`;
    }
    const further = rows.slice(3).map(row => entry(row, true)).join("");
    const heading = "Songs by " + escape(name(model));
    return `<section class="mf-authored" aria-label="${heading}"><h2>${heading}</h2>
      <div class="mf-authored-grid">${rows.slice(0,3).map(row => entry(row, false)).join("")}</div>
      ${further ? `<details><summary>More writing credits (${rows.length - 3})</summary><div class="mf-authored-grid">${further}</div></details>` : ""}</section>`;
  }

  // Keep the full filtered selection in memory. Only the selected sleeve and
  // personnel are mounted, independent of the paginated shelves and player.
  function career(albums, artistId, index, helpers, roleName) {
    const { escape, pivot, sleeve, year } = helpers;
    const years = new Map();
    const periodOf = album => year(album.date) || "Undated";
    albums.forEach((album, i) => {
      const key = periodOf(album);
      if (!years.has(key)) years.set(key, i);
    });
    const atlas = root.ListeningAtlas;
    const member = atlas?.members?.find(member => member.id === artistId);
    const color = member?.color;
    const heading = member ? "Career timeline" : "Performances in the Atlas";
    const dots = [...years].map(([key, i]) =>
      `<button type="button" data-career-year="${key}" aria-pressed="${i === 0}"><i></i>${key}</button>`
    ).join("");
    function detail(album) {
      const date = year(album.date);
      const when = !date ? "Undated" : album.dateBasis === "session" ? "Recorded " + date : "Released " + date;
      const billing = index.billing?.(id(album)) || "";
      const format = index.releaseMatches(album, "album") ? "album" : "release";
      const role = roleName(album.focusedRoles);
      const people = unique([...list(album.performers), ...list(album.releasePerformers)])
        .filter(person => entity(person).type === "person")
        .sort((a,b) => Number(id(b) === artistId) - Number(id(a) === artistId) || alpha(a,b));
      const musician = person => {
        const label = (atlas?.voiceDot?.(id(person)) || "") + escape(name(person));
        return id(person) === artistId ? `<strong>${label}</strong>` : pivot(person, label, "mf-career-person");
      };
      const credits = people.slice(0, 6).map(musician).join("");
      const more = people.length > 6 ? `<details><summary>${people.length - 6} more</summary>${people.slice(6).map(musician).join("")}</details>` : "";
      return `${pivot(album, `${sleeve(album)}<span>
        <small>${escape([when, role].filter(Boolean).join(" · "))}</small>
        <strong>${escape(name(album))}&nbsp;${outwardArrow}</strong>${escape(billing && (format === "album" ? "Album by " : "By ") + billing)}</span>`, "mf-career-release")}
        <div class="mf-career-players">${credits ? `<small>Performers on this ${format}</small>${credits}${more}` : "<small>Individual performers not documented</small>"}</div>`;
    }
    helpers.mountCareer((panel, restored) => {
      const rail = panel.querySelector(".mf-career-years");
      const item = panel.querySelector(".mf-career-item");
      const counter = panel.querySelector("output");
      let current = 0;
      function show(i) {
        current = i;
        const album = albums[i];
        panel.dataset.career = id(album);
        counter.textContent = `${i + 1} / ${albums.length}`;
        const key = periodOf(album);
        for (const button of rail.children) {
          const active = button.dataset.careerYear === key;
          button.setAttribute("aria-pressed", String(active));
          if (active) {
            const x = button.offsetLeft - rail.scrollLeft;
            if (x < 0 || x + button.offsetWidth > rail.clientWidth)
              rail.scrollLeft += x - (rail.clientWidth - button.offsetWidth) / 2;
          }
        }
        item.innerHTML = detail(album);
      }
      panel.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (button?.dataset.careerYear) show(years.get(button.dataset.careerYear));
        if (button?.dataset.careerStep)
          show((current + Number(button.dataset.careerStep) + albums.length) % albums.length);
      });
      show(Math.max(0, albums.findIndex(album => id(album) === restored)));
    });
    return `<section class="mf-career" aria-label="${heading}"${color ? ` style="--career-color:${color}"` : ""}>
      <header><h2>${heading}</h2>${albums.length > 1 ? `
        <button type="button" data-career-step="-1" aria-label="Previous release">←</button>
        <output></output><button type="button" data-career-step="1" aria-label="Next release">→</button>` : "<output hidden></output>"}</header>
      <p class="mf-career-scope">${member ? "Documented performances in the Atlas, including guest appearances." : "This partial discography includes guest appearances. Writing credits alone are listed separately."}</p>
      <div class="mf-career-years" role="group" aria-label="Browse by year"${years.size < 2 ? " hidden" : ""}>${dots}</div>
      <div class="mf-career-item" aria-live="polite"></div>
    </section>`;
  }
  // Choose the first useful tab only on an unfiltered arrival. Some
  // people have no releases at all, just a track, band or work connection.
  function entryLens(model, index) {
    if (entity(model)?.type !== "person" || list(model.albums).length) return "albums";
    const state = {id:id(model), role:"all", lens:"songs"};
    const rows = selection({state,model,index});
    return ["songs","projects","collaborators"].find(key => rows[key]?.length) || "albums";
  }

  function render({ state, model, index, helpers }) {
    const {
      pivot,
      card,
      filters,
      pairPanel,
      sectionHeading,
      empty,
      escape,
      year,
    } = helpers;
    if (state.lens === "albums" && !state.pairId && !list(model.albums).length &&
        entity(model)?.type === "person" && state.role === "all" && state.scope !== "band" &&
        (!state.era || state.era === "all") && !state.personId) {
      const links = list(model.credits).filter(r => index.documented(r) &&
        index.entity(r.object)?.type === "composition");
      if (links.length) {
        const labels = {named_after_artist:"Named after", dedication:"Dedication", commissioned:"Commission",
          premiere:"Premiere", orchestrator:"Orchestration", librettist:"Libretto", translator:"Translation", arranger:"Arrangement"};
        return sectionHeading("Related works", "The Atlas documents these connections without a performance credit.", links.length) +
          links.map(r => `<p>${escape(labels[r.predicate] || r.predicate.replaceAll("_"," "))} · ${pivot(index.entity(r.object))}</p>`).join("");
      }
    }
    const selected = selection({ state, model, index, helpers });
    // Filter recordings first. Pagination must not split a single track's
    // edition listings, and each listing still owns its credits and links.
    const all = state.lens === "songs" ? index.groupListings(selected.songs) : selected[state.lens] || [];
    const limit = Number(state.limit) || 24;
    let shown = all.slice(0, limit);
    const roleName = (roles) => {
      const words = [];
      if (roles.some((r) => performerRoles.has(r))) words.push("Performs");
      if (roles.includes("writer") || (roles.includes("composer") && roles.includes("lyricist")))
        words.push("Writes");
      else if (roles.includes("composer")) words.push("Composes");
      else if (roles.includes("lyricist")) words.push("Writes lyrics");
      if (roles.some(producerRole)) words.push("Produces");
      if (roles.includes("arranger")) words.push("Arranger");
      if (roles.includes("liner_notes")) words.push("Liner notes");
      if (roles.includes("misc")) words.push("Other credit · role unspecified");
      if (!words.length && roles.length) words.push("Credited artist");
      return words.join(" · ");
    };
    const links = (values) =>
      unique(values)
        .map((value) => pivot(value))
        .join(" · ");
    const releaseLinks = (values, recording) =>
      unique(values)
        .map(
          (value) =>
            `${pivot(recording && index.releaseForRecording(recording, value) || value)} <span class="mf-quiet">${escape(index.releaseLabel(value))}</span>${index.billing?.(id(value)) ? ` <span class="mf-quiet">· ${escape(index.billing(id(value)))}</span>` : ""}`,
        )
        .join(" · ");
    const bands = (track) =>
      list(track.bands).length
        ? links(track.bands)
        : `<span class="mf-quiet">Band not documented</span>${list(track.releaseArtists || track.releaseBands).length ? ` <span class="mf-quiet">· release billed to</span> ${links(track.releaseArtists || track.releaseBands)}` : ""}`;
    const timeline = (recordings) => {
      const dated = recordings
        .map((r) => year(r.date))
        .filter(Boolean)
        .sort();
      const dates = dated.length
        ? dated[0] === dated.at(-1)
          ? dated[0]
          : `${dated[0]}–${dated.at(-1)}`
        : "Undated";
      const sessions = recordings.filter(
        (r) => r.dateBasis === "session",
      ).length;
      const releases = recordings.filter(
        (r) => r.dateBasis === "release",
      ).length;
      return `${dates}${sessions && releases ? " · session / release dates" : sessions ? " · session dates" : releases ? " · release dates" : ""}${dated.length && dated.length !== recordings.length ? " · some undated" : ""}`;
    };
    function songRow(song, edition = false) {
      const hint = edition ? song.editionHint : song.listeningHint;
      if (entity(song)?.type !== "recording")
        return `<article class="mf-artist-song-row"><span class="mf-artist-song-year">${escape(year(song.date) || "—")}<small>WORK</small></span><div>${pivot(song, `<strong>${escape(name(song))}</strong><span aria-hidden="true">↗</span>`, "mf-track-title")}<div class="mf-track-meta">No recording linked</div></div><span class="mf-artist-role">${escape(roleName(list(song.roles)))}</span></article>`;
      const roles = creditRoles(song, selected.artistId);
      const credit = roleName(roles);
      const listen = helpers.exactPlayback?.(song) || "";
      return `<article class="mf-artist-song-row"><span class="mf-artist-song-year">${escape(year(song.date) || "—")}<small>${song.dateBasis === "session" ? "SESSION" : song.dateBasis === "release" ? "RELEASE" : "UNDATED"}</small></span><div>${pivot(song, `<strong>${escape(name(song))}</strong><span aria-hidden="true">↗</span>`, "mf-track-title")}${listen}<div class="mf-artist-song-context">${hint ? escape(hint) + " · " : ""}${bands(song)}<span aria-hidden="true"> / </span>${list(song.albums).length ? releaseLinks(song.albums, song) : '<span class="mf-quiet">Release not documented</span>'}</div>${list(song.works).length ? `<div class="mf-track-meta"><span>Composition</span> ${links(song.works)}</div>` : '<div class="mf-track-meta">Composition not linked</div>'}${helpers.versionsLink?.(song) || ""}</div><span class="mf-artist-role">${escape(credit || "Credited artist")}</span></article>`;
    }
    function listingRows([first, ...rest]) {
      return songRow(first) + (rest.length
        ? `<details class="mf-editions"><summary>${rest.length} more edition listing${rest.length === 1 ? "" : "s"} for ${escape(name(first))}</summary>${rest.map(t => songRow(t,true)).join("")}</details>` : "");
    }
    function listingCount(groups) {
      const works = groups.filter(([song]) => entity(song).type !== "recording").length;
      const tracks = groups.length - works;
      const listings = groups.reduce((n, group) => n + group.length, 0) - works;
      const noun = tracks === listings ? "recording" : "track";
      return [tracks && `${tracks} ${noun}${tracks === 1 ? "" : "s"}`,
        listings > tracks && `${listings} listings`, works && `${works} work${works === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
    }
    function songs() {
      if (state.groupBy === "song")
        return `<div class="mf-artist-groups">${shown.map(listingRows).join("")}</div>`;
      const key = state.groupBy === "album" ? "albums" : "bands";
      const groups = new Map();
      // Multiple associations stay on one row instead of duplicating a recording.
      for (const listings of shown) {
        const song = listings[0];
        const directBands = unique(list(song[key]));
        const releaseBilling = key === "bands" && !directBands.length;
        const values = (
          releaseBilling ? unique(list(song.releaseArtists)) : directBands
        ).sort(alpha);
        const groupId =
          (releaseBilling ? "billing:" : "") +
          (values.map(id).join("|") || "unknown");
        if (!groups.has(groupId))
          groups.set(groupId, { values, releaseBilling, songs: [] });
        groups.get(groupId).songs.push(listings);
      }
      return `<div class="mf-artist-groups">${[...groups.values()].map((group) => `<section class="mf-artist-group"><h3>${group.values.length ? (key === "albums" ? releaseLinks(group.values) : `${group.releaseBilling ? "Release billed to " : ""}${links(group.values)}`) : key === "bands" ? "Band not documented" : "Release not documented"}<small>${listingCount(group.songs)}</small></h3>${group.songs.map(listingRows).join("")}</section>`).join("")}</div>`;
    }
    function albumCaption(album) {
      // The card opens one track list. Count that program, not alternate
      // recordings from other editions. Still allow release-only credits.
      const program = new Set(list(album.tracks).map(id));
      const count = (role) =>
        album.matchingTracks.filter((track) =>
          program.has(id(track)) && creditRoles(track, selected.artistId).some((credit) =>
            roleMatches(credit, role),
          ),
        ).length;
      const clauses = [
        album.dateBasis === "session" ? `Recorded ${year(album.date)}` : year(album.date) || "Date unknown",
        album.releaseLabel || index.releaseLabel(album),
      ];
      const writing = writingExample(album, selected.artistId);
      if (writing && count("writer") === 1)
        return [...clauses, writing].filter(Boolean).join(" · ");
      const roles =
        state.role === "all"
          ? ["performer", "composer", "writer", "producer"]
          : [state.role];
      const verbs = {
        performer: "Performed",
        composer: "Composed",
        writer: "Wrote",
        producer: "Produced",
      };
      for (const role of roles) {
        const n = count(role);
        // All-writing includes composers; avoid repeating the same count in the overview.
        if (
          role === "writer" &&
          state.role === "all" &&
          n === count("composer")
        )
          continue;
        if (n) clauses.push(`${verbs[role] || role} ${n}`);
      }
      if (clauses.length < 3) clauses.push(roleName(album.focusedRoles));
      return clauses.filter(Boolean).join(" · ");
    }
    function albums() {
      const grid = (rows) =>
        `<div class="mf-album-grid">${rows.map((album) => `<article>${card(album, albumCaption(album))}<div class="mf-artist-associations">${links(album.primaryArtists || album.artists) || "Artist not documented"}</div></article>`).join("")}</div>`;
      if (state.groupBy === "album" || state.groupBy === "song")
        return grid(shown);
      // Build complete billing groups before pagination. A co-billed album
      // belongs with the selected band and keeps both names on its card.
      const groups = new Map();
      const bandId = state.bandId || root.ListeningAtlas?.band;
      for (const album of all) {
        const billed = unique(
          list(album.primaryArtists).length
            ? album.primaryArtists
            : album.artists,
        ).sort(alpha);
        const band = billed.find(person => id(person) === bandId);
        const values = band ? [band] : billed;
        const key = values.map(id).join("|") || "unknown";
        if (!groups.has(key)) groups.set(key, { values, albums: [] });
        groups.get(key).albums.push(album);
      }
      const rank = group => group.values.some(v => id(v) === bandId) ? 0
        : group.values.some(v => id(v) === selected.artistId) ? 1 : 2;
      shown = [];
      const sections = [];
      for (const group of [...groups.values()].sort((a,b) => rank(a) - rank(b))) {
        if (shown.length >= limit) break;
        shown.push(...group.albums);
        sections.push(`<section class="mf-artist-group"><h3>${group.values.length ? links(group.values) : "Band not documented"}<small>${bandAlbumSummary(group.albums) || group.albums.length + (group.albums.length === 1 ? " release" : " releases")}</small></h3>${grid(group.albums)}</section>`);
      }
      return `<div class="mf-artist-groups">${sections.join("")}</div>`;
    }
    let body = "";
    if (state.lens === "albums") body = albums();
    else if (state.lens === "songs") body = songs();
    else if (state.lens === "collaborators")
      body = `<div class="mf-collaborator-grid">${shown.map(person => {
        const counts = [person.sharedCount ? `${person.sharedCount} shared recording${person.sharedCount === 1 ? "" : "s"}` : "",
          person.sharedReleaseCount ? `${person.sharedReleaseCount} shared release credit${person.sharedReleaseCount === 1 ? "" : "s"}` : ""].filter(Boolean);
        const production = list(person.productionCredits);
        const productionGroups = new Map();
        for (const entry of production) {
          const key = entry.scope === "release" ? index.familyOf(entry.target.id) : entry.target.id;
          if (!productionGroups.has(key)) productionGroups.set(key, []);
          productionGroups.get(key).push(entry);
        }
        const productionRow = ([targetId, rows]) => {
          const labels = [...new Set(rows.map(c => {
            const role = [c.production.predicate.replaceAll("_", " "), c.production.detail?.disc && c.production.detail.scope].filter(Boolean).join(" · ");
            return escape(name(c.incoming ? person : model) + " · " + role);
          }))];
          if (rows[0].scope === "artist_relation") {
            const to = name(rows[0].incoming ? model : person);
            return `<p>Documentary artist relation: ${labels.join(" · ")} → ${escape(to)}</p>`;
          }
          const kind = rows[0].scope === "recording" ? "recording" : "release";
          const target = kind === "release" ? index.albumCard(targetId) : rows[0].target;
          return `<p>${pivot(target)} <span class="mf-quiet">(${kind} credit)</span> · ${labels.join(" · ")}</p>`;
        };
        const releaseLinks = values => values.map(value => {
          const when = value.dateBasis === "session" ? "Recorded " + year(value.date) : year(value.date);
          const context = [index.billing?.(id(value)), when, value.releaseLabel].filter(Boolean).join(" · ");
          return `${pivot(value)} <span class="mf-quiet">${escape(context)}</span>${person.sharedReleases.some(release => id(release) === id(value)) ? ' <span class="mf-quiet">(shared release credit)</span>' : ""}`;
        }).join(" · ");
        if (production.length) counts.push(production.every(c => c.incoming) ? "Producer" : "Production connection");
        const paired = entity(model)?.type === "person" && entity(person)?.type === "person";
        const identity = `<span class="mf-avatar" aria-hidden="true">${escape(name(person).split(" ").map(part => part[0]).slice(0, 2).join(""))}</span><span><strong>${escape(name(person))}</strong><small>${escape(counts.join(" · "))}</small></span><span aria-hidden="true">→</span>`;
        return `<article class="mf-collaborator">${paired ? `<button type="button" class="mf-collaborator-name" data-mf-pair="${escape(id(person))}" aria-label="Shared music with ${escape(name(person))}">${identity}</button>` : pivot(person, identity, "mf-collaborator-name")}
          ${person.recordings.length ? `<p class="mf-artist-timeline">Recorded together · ${escape(timeline(person.recordings))}</p>` : ""}
          ${person.sharedReleases.length ? `<p class="mf-note">Shared credits on the same release; track co-performance is not established by these credits.</p>` : ""}
          <div class="mf-track-meta">${releaseLinks(person.albums.slice(0, 3))}${person.albums.length > 3 ? `<details><summary>${person.albums.length - 3} more releases</summary>${releaseLinks(person.albums.slice(3))}</details>` : ""}</div>
          ${production.length ? `<details class="mf-production-connections"><summary>${productionGroups.size} production connection${productionGroups.size === 1 ? "" : "s"}</summary>${[...productionGroups].map(productionRow).join("")}<p class="mf-note">${production.some(c => c.scope === "artist_relation") ? "Artist relations document the named connection; they do not identify a recording or release. " : ""}Production credits do not establish a shared performance.</p></details>` : ""}
          ${paired ? `<div class="la-pair-actions"><button type="button" class="mf-pair-button" data-mf-pair="${escape(id(person))}">Shared music →</button>${pivot(person, "Artist page ↗")}</div>` : ""}</article>`;
      }).join("")}</div>`;
    else if (state.lens === "projects")
      body = `<div class="mf-project-grid">${shown
        .map((project) => {
          const member = entity(model)?.type === "ensemble";
          const spans = [
            ...new Set(
              project.memberships
                .map((r) => {
                  const begin = year(r.detail?.begin);
                  const end = year(r.detail?.end);
                  return begin && end
                    ? `${begin}–${end}`
                    : begin
                      ? `from ${begin} · end unknown`
                      : end
                        ? `until ${end} · start unknown`
                        : "";
                })
                .filter(Boolean),
            ),
          ];
          const membership = project.memberships.length
            ? `Documented member${spans.length ? " · " + spans.join(", ") : " · dates unknown"}`
            : "Recording connection";
          return pivot(
            project,
            `<span class="mf-project-glyph" aria-hidden="true">${member ? root.ListeningAtlas?.voiceDot?.(id(project)) || "" : "✳"}</span><span class="mf-kicker">${member ? "MUSICIAN" : "BAND / PROJECT"}</span><strong>${escape(name(project))}</strong><small>${escape(membership)}</small>${project.recordings.length ? `<small>${project.recordings.length} recording${project.recordings.length === 1 ? "" : "s"} · ${escape(timeline(project.recordings))}</small>` : ""}<span class="mf-project-arrow" aria-hidden="true">↗</span>`,
            "mf-project-card",
          );
        })
        .join("")}</div>`;
    const groupControl = ["albums", "songs"].includes(state.lens)
      ? `<label>Group by <select data-mf-filter="groupBy" aria-label="Group artist ${state.lens}"><option value="band"${state.groupBy === "band" || !state.groupBy ? " selected" : ""}>${state.lens === "songs" ? "Band or artist" : "Billed artist"}</option><option value="album"${state.groupBy === "album" ? " selected" : ""}>${state.lens === "songs" ? "Album" : "Year"}</option>${state.lens === "songs" ? `<option value="song"${state.groupBy === "song" ? " selected" : ""}>Recording</option>` : ""}</select></label>`
      : "";
    const pairControl = state.lens === "collaborators" && entity(model)?.type === "person" && all.length
      ? `<label>Shared music with <select data-mf-filter="pairId" aria-label="Shared music with"><option value="">Choose a collaborator</option>${all.filter(p => entity(p)?.type === "person").sort(alpha).map(p => `<option value="${escape(id(p))}"${state.pairId === id(p) ? " selected" : ""}>${escape(name(p))}</option>`).join("")}</select></label>` : "";
    const audioControl = state.lens === "songs"
      ? `<label>Listening <select data-mf-filter="audio" aria-label="Filter recordings by listening availability"><option value="">All recordings</option><option value="playable"${state.audio === "playable" ? " selected" : ""}>With a track player</option></select></label>` : "";
    const releaseHeading =
      index.releaseTypes.find(
        (type) => type.value === (state.releaseType || "album"),
      )?.label || "Albums";
    const titles = {
      albums: releaseHeading,
      songs: "Songs & recordings",
      projects:
        entity(model)?.type === "ensemble" ? "Members" : "Bands & projects",
      collaborators: "Collaborators",
    };
    const descriptions = {
      albums:
        (state.releaseType || "album") === "album"
          ? "Albums and official live releases. Billed artist is the name on the release, which may be a person or a group."
          : "Follow these releases into their tracks and credits. Types reflect archived source metadata.",
      songs: `${state.lens === "songs" && all.length ? listingCount(all) + ". " : ""}Documented credits for ${name(model)}. Open a recording or composition to follow its connections.`,
      projects:
        entity(model)?.type === "ensemble"
          ? "Documented membership and recording credits are shown separately."
          : "Documented membership and bands linked to this artist’s recordings.",
      collaborators:
        "Choose a musician to see their shared albums and tracks. Artist page opens their full catalog.",
    };
    const noResults = {
      albums: [
        `No ${releaseHeading.toLowerCase()} match these credits`,
        "Choose another release type, role or period to explore this artist’s releases.",
      ],
      songs: [
        "No songs match these credits",
        "Choose another role or period. Membership alone does not establish a recording credit.",
      ],
      projects: [
        "No projects match this view",
        "Choose all roles to include documented membership, or widen the period.",
      ],
      collaborators: [
        "No documented connections match this view",
        "Choose another role or period. Membership alone does not establish shared recording or release credits.",
      ],
    };
    const [emptyTitle, emptyText] = noResults[state.lens] || noResults.albums;
    let highlights = "";
    if (state.lens === "albums" && entity(model)?.type === "person" &&
      !state.pairId && all.length && helpers.mountCareer) {
      const member = root.ListeningAtlas?.members?.some(m => m.id === selected.artistId);
      const played = ["all", "performer"].includes(state.role) ? performanceAlbums(model, all, index) : [];
      const timeline = played.length ? career(played, selected.artistId, index, helpers, roleName) : "";
      const written = authoredPanel(model, selected, state, index, helpers);
      highlights = member ? timeline + written : written + timeline;
      if (highlights) {
        titles.albums = releaseHeading + " · All matching credits";
        descriptions.albums = "Browse releases by billed artist. Writing and production credits can appear without a performance.";
      }
    }
    return `${filters(true, groupControl + audioControl + pairControl)}${pairPanel()}${highlights}${sectionHeading(titles[state.lens], descriptions[state.lens], all.length)}${shown.length ? body : empty(emptyTitle, emptyText)}${all.length > shown.length ? `<button type="button" class="mf-load-more" data-mf-action="more" data-shown="${shown.length}">Show more ${escape(state.lens === "albums" ? releaseHeading.toLowerCase() : state.lens)} <span>${all.length - shown.length} remaining</span></button>` : ""}`;
  }
  root.MusicFocusArtist = { render, items, selection, entryLens, bandAlbumSummary, albumRole, recordsTogether, outsideRecords };
  if (typeof module !== "undefined" && module.exports)
    module.exports = root.MusicFocusArtist;
})(typeof window !== "undefined" ? window : globalThis);
