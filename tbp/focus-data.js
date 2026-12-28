/* Read-only Musical DNA projections. No name-based identity or membership inference. */
(function (root) {
  "use strict";
  function createFocusIndex(archive) {
    const entities = new Map((archive.entities || []).map((e) => {
      // An album's first issue and a particular CD or digital release are
      // different dates. A reviewed year applies to the family alone.
      const first = e.type === "release_group" && e.attributes?.original_release_year;
      const dated = /^\d{4}$/.test(first) && !e.date?.startsWith(first)
        ? { ...e, date: first } : e;
      return [e.id, e.attributes?.display_name_en ? { ...dated, name: e.attributes.display_name_en } : dated];
    }));
    const sourceEvidence = new Map(
      (archive.evidence || []).map((e) => [e.id, e]),
    );
    const blockedStatuses = new Set(["rejected", "candidate", "unresolved", "suspected", "pending", "unknown", "disputed", "conflicting"]);
    const decisions = r => [r.detail?.identity_status, r.detail?.match_status, r.detail?.status,
      ...(r.evidence || []).map(id => sourceEvidence.get(id)?.status)];
    const identityKey = r => JSON.stringify([r.predicate, ...(r.predicate === "same_composition_as"
      ? [r.subject, r.object].sort() : [r.subject, r.object])]);
    const identityRelation = r => ["same_composition_as", "performance_of"].includes(r.predicate);
    // Fresh Sound FSNT-107 credits The Bad Plus. MusicBrainz also lists
    // Ethan Iverson Trio on this CD. Keep the source assertion
    // in the archive, out of the explorer's release and career projections.
    const assertions = (archive.relations || []).filter(r => !(
      r.predicate === "primary_artist" &&
      r.object === "mb:ddd76ffa-c710-4e77-9ec7-f31761da14b0" &&
      r.subject === "mb:8527ff1e-8452-4836-a252-2cbf42a3803d"
    ));
    const performerRoles = new Set([
      "performer",
      "vocal",
      "instrument",
      "conductor",
      "performing_orchestra",
      "orchestra",
    ]);
    // Reviews are research leads. Putting these rows into the relationship
    // graph gives a player an instrument, a career entry and a filter match.
    const reviewRows = new Map();
    const rejectedPairs = new Set(assertions.filter(r => identityRelation(r) && decisions(r).some(s => ["rejected", "disputed", "conflicting"].includes(s))).map(identityKey));
    const eligible = assertions.filter(r => !identityRelation(r) || (
      !rejectedPairs.has(identityKey(r)) && !decisions(r).some(s => blockedStatuses.has(s))));
    const outgoing = new Map(),
      incoming = new Map();
    const add = (map, key, value) => {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(value);
    };
    // Narrow the family name only when another performance credit supports it.
    // The archive retains the exact source wording for provenance and export.
    const drummers = new Set(eligible.filter(r => performerRoles.has(r.predicate) &&
      r.detail?.role_basis !== "review" && r.detail?.instrument?.split(", ")
        .some(i => i === "drums" || i === "drums (drum set)")).map(r => r.subject));
    const relations = [];
    for (const credit of eligible) {
      let r = credit;
      if (performerRoles.has(r.predicate) && drummers.has(r.subject) &&
          r.detail?.instrument?.includes("membranophone")) {
        const instrument = r.detail.instrument.split(", ")
          .map(i => i === "membranophone" ? "drums" : i).join(", ");
        r = {...r, detail:{...r.detail, instrument}};
      }
      if (performerRoles.has(r.predicate) && r.detail?.role_basis === "review") {
        add(reviewRows, r.object, r);
        continue;
      }
      relations.push(r);
      add(outgoing, r.subject, r);
      add(incoming, r.object, r);
    }
    const get = (id) => entities.get(id) || null;
    const out = (id, p) =>
      (outgoing.get(id) || []).filter((r) => !p || r.predicate === p);
    const inc = (id, p) =>
      (incoming.get(id) || []).filter((r) => !p || r.predicate === p);
    const unique = (values) => [...new Set(values.filter(Boolean))];
    const cards = (ids) => unique(ids).map(get).filter(Boolean);
    const alpha = (a, b) =>
      (a.name || "").localeCompare(b.name || "") || a.id.localeCompare(b.id);
    const evidence = (rows) => unique(rows.flatMap((r) => r.evidence || []));
    const writerRoles = new Set(["composer", "writer", "lyricist"]);
    const producerRoles = new Set(["producer", "executive_producer"]);
    const artistRoles = new Set([
      "primary_artist",
      "featured_artist",
      "credited_guest",
      "artist",
    ]);
    const isArtist = (id) => ["person", "ensemble"].includes(get(id)?.type);
    // Third-party playlist observations are never musical pivots.
    const documentedStatuses = new Set([
      "source_reported",
      "corroborated",
      "agent_source_review",
    ]);
    const sourced = (r) =>
      (r.evidence || []).some((id) =>
        documentedStatuses.has(sourceEvidence.get(id)?.status),
      );
    const relationMatchStatus = (r) => {
      const declared = r.detail?.identity_status || r.detail?.match_status || r.detail?.status;
      if (["probable", "inferred"].includes(declared)) return "inferred";
      const statuses = (r.evidence || []).map(id => sourceEvidence.get(id)?.status);
      if (statuses.some(status => documentedStatuses.has(status) || status === "identifier_supported")) return "documented";
      return statuses.includes("inferred") ? "inferred" : "unknown";
    };
    const matchRank = { documented: 0, unknown: 1, inferred: 2 };
    const weakerMatch = (a, b) => matchRank[a] >= matchRank[b] ? a : b;
    function usableWorkEdge(r) {
      const statuses = (r.evidence || []).map(id => sourceEvidence.get(id)?.status);
      return statuses.some(s => documentedStatuses.has(s) || s === "inferred" || s === "identifier_supported");
    }
    // Source-scoped work identities stay intact. Only explicit edges connect them;
    // the strongest available path wins, even when a weaker cycle was visited first.
    function compositionGroup(seeds) {
      const paths = new Map();
      const queue = seeds.map(id => ({ id, status: "documented", evidence: [], relations: [] }));
      while (queue.length) {
        const path = queue.shift();
        if (get(path.id)?.type !== "composition") continue;
        const previous = paths.get(path.id);
        if (previous && matchRank[previous.status] <= matchRank[path.status]) continue;
        paths.set(path.id, path);
        for (const r of [...out(path.id, "same_composition_as"), ...inc(path.id, "same_composition_as")]) {
          if (!usableWorkEdge(r)) continue;
          const next = r.subject === path.id ? r.object : r.subject;
          if (get(next)?.type !== "composition") continue;
          queue.push({ id: next, status: weakerMatch(path.status, relationMatchStatus(r)),
            evidence: unique([...path.evidence, ...(r.evidence || [])]), relations: [...path.relations, r] });
        }
      }
      return paths;
    }
    const subjectIds = new Set(archive.subjects || []);
    const curatorIds = new Set([
      ...subjectIds,
      ...relations
        .filter(
          (r) =>
            r.predicate === "member_of" &&
            subjectIds.has(r.object) &&
            get(r.object)?.type === "ensemble" &&
            sourced(r),
        )
        .map((r) => r.subject),
    ]);
    function playlistRelease(e) {
      if (!e) return false;
      const members = ["release", "release_group"].includes(e.type)
        ? cards(releaseIds(e.id))
        : [e];
      return members.some(
        (item) =>
          item.type === "playlist" ||
          item.attributes?.is_playlist === true ||
          String(item.attributes?.primary_type || "").toLowerCase() ===
            "playlist" ||
          (item.attributes?.secondary_types || []).some(
            (type) => type.toLowerCase() === "playlist",
          ),
      );
    }
    function allowed(e) {
      if (!e) return false;
      if (!playlistRelease(e)) return true;
      const members = ["release", "release_group"].includes(e.type)
        ? cards(releaseIds(e.id))
        : [e];
      return (
        !members.some((item) => item.attributes?.artist_curated === false) &&
        members.some(
          (item) =>
            out(item.id, "curated_by").some(
              (r) =>
                isArtist(r.object) && curatorIds.has(r.object) && sourced(r),
            ) ||
            inc(item.id).some(
              (r) =>
                ["curator", "curates"].includes(r.predicate) &&
                isArtist(r.subject) &&
                curatorIds.has(r.subject) &&
                sourced(r),
            ),
        )
      );
    }
    // A family is an explicit, unambiguous release identity. A shared title,
    // a pending match or two competing assignments cannot join releases.
    const families = new Map();
    for (const e of entities.values()) {
      if (e.type !== "release") continue;
      const ids = unique(out(e.id, "edition_of")
        .filter(r => get(r.object)?.type === "release_group" &&
          !decisions(r).some(value => blockedStatuses.has(value)))
        .map(r => r.object));
      if (ids.length === 1) families.set(e.id, ids[0]);
    }
    const familyOf = id => families.get(id) || id;
    const familyIds = unique(
      [...entities.values()]
        .filter((e) => ["release", "release_group"].includes(e.type))
        .map((e) => familyOf(e.id)),
    );
    const editionIds = new Map();
    for (const e of entities.values())
      if (e.type === "release") add(editionIds, familyOf(e.id), e.id);
    const releaseIds = (id) =>
      unique([id, ...(editionIds.get(familyOf(id)) || []), familyOf(id)]);
    // Disambiguate same-title entries on the same album without declaring
    // different catalog identifiers to be the same performance.
    const titleKey = value => String(value || "").normalize("NFKC").toLocaleLowerCase().trim().replace(/\s+/g, " ");
    const titleSlots = new Map();
    const slotKey = (family, recording) => JSON.stringify([family, titleKey(get(recording)?.name)]);
    for (const r of relations) {
      if (r.predicate === "has_track" && get(r.object)?.type === "recording" && allowed(get(r.subject)))
        add(titleSlots, slotKey(familyOf(r.subject), r.object), r);
    }
    // Editorial links can describe a cut, never transfer credits or players.
    // Require a single documented parent and shared placement. An alternate
    // performance is labelled but always gets its own place on the timeline.
    const variants = new Map(), bases = new Map();
    for (const edge of relations) {
      if (edge.predicate !== "version_of") continue;
      const {subject, object} = edge, role = edge.detail?.version_role;
      if (!["radio_edit","alternate"].includes(role) || !sourced(edge) ||
          decisions(edge).some(s => blockedStatuses.has(s)) ||
          out(subject,"version_of").length !== 1 || out(object,"version_of").length ||
          get(subject)?.type !== "recording" || get(object)?.type !== "recording") continue;
      const families = new Set(inc(object,"has_track").map(r => familyOf(r.subject)));
      const shared = inc(subject,"has_track").map(r => familyOf(r.subject)).filter(id => families.has(id));
      for (const family of shared) {
        variants.set(family + "/" + subject, {parent:object, role});
        bases.set(family + "/" + object, role);
      }
    }
    function editionHint(family, id, placement) {
      if (!family) return "";
      const key = family.id + "/" + id;
      const role = variants.get(key)?.role;
      if (role === "radio_edit") return "Radio edit";
      if (role === "alternate") return "Alternate version";
      if (bases.get(key) === "radio_edit") return "Album version";
      const slots = titleSlots.get(slotKey(family.id, id)) || [];
      // A recording can move between discs across issues. A position belongs
      // to that issue only, and document order has no musical significance.
      const own = slots.filter(r => r.object === id);
      const slot = placement || own[0];
      if (!slot) return "";
      if (!placement && own.some(r => r.detail?.disc !== slot.detail?.disc ||
          r.detail?.position !== slot.detail?.position ||
          String(get(r.subject)?.attributes?.media_formats) !==
          String(get(slot.subject)?.attributes?.media_formats))) {
        return bases.has(key) ? "Album version" : "";
      }
      const {disc, position} = slot.detail || {};
      if (bases.get(key) === "alternate") return position ? "Track " + position : "Album version";
      if (!slots.some(r => r.object !== id)) return "";
      const edition = get(slot.subject);
      const attrs = edition.attributes || {};
      const format = (attrs.media_formats || []).join(" / ").replace("Digital Media", "Digital");
      const multi = out(slot.subject,"has_track").some(r => r.detail?.disc > 1);
      const medium = format || (edition.date ? edition.date.slice(0, 4) + " edition" : "Album listing");
      const same = slots.some(r => r.object !== id && r.detail?.position === position &&
        (r.detail?.disc || 1) === (disc || 1) &&
        String(get(r.subject)?.attributes?.media_formats) === String(attrs.media_formats));
      const region = same && (placement || own.every(r => get(r.subject)?.attributes?.country === attrs.country));
      return [medium, region && attrs.country, multi && disc && "Disc " + disc, position && "Track " + position].filter(Boolean).join(" · ");
    }
    function variantLabel(item) {
      const t = track(item.id);
      if (!t?.editionHint) return "";
      if (!["Radio edit","Album version","Alternate version"].includes(t.editionHint)) return t.editionHint;
      const ms = t.lengthMs, sec = ms && Math.round(ms / 1000);
      return t.editionHint + (sec ? " · " + Math.floor(sec/60) + ":" + String(sec%60).padStart(2,"0") : "");
    }
    // Presentation only. Keep exact links and group only stable numbered slots
    // across different issues, never two slots within an issue.
    function versionKey(id) {
      const t = track(id), family = t?.representativeAlbum;
      if (!family) return id;
      const variant = variants.get(family.id + "/" + id);
      if (variant?.role === "radio_edit" && track(variant.parent)?.representativeAlbum?.id === family.id)
        return versionKey(variant.parent);
      if (variant || bases.get(family.id + "/" + id) === "alternate") return id;
      const slots = titleSlots.get(slotKey(family.id, id)) || [];
      if (!slots.some(r => r.object !== id)) return id;
      const own = slots.filter(r => r.object === id);
      const {disc = 1, position} = own[0]?.detail || {};
      if (position && own.every(r => (r.detail?.disc || 1) === disc && r.detail?.position === position)) {
        const peers = slots.filter(r => (r.detail?.disc || 1) === disc && r.detail?.position === position);
        if (unique(peers.map(r => r.subject)).length === peers.length)
          return JSON.stringify([family.id, titleKey(t.name), disc, position]);
      }
      return id;
    }
    function versionGroups(results) {
      const rows = new Map();
      for (const item of results)
        add(rows, get(item.id)?.type === "recording" ? versionKey(item.id) : item.id, item);
      // Rank only the supplied subset. Filtering out a parent must never
      // reinsert it. Preserve source order for equally supported listings.
      const rank = item => {
        const t = track(item.id);
        return t.editionHint === "Radio edit" ? -1 : t.editionHint === "Album version" ? 3 :
          t.performers.some(p => p.type === "person") ? 2 : t.releases.length ? 1 : 0;
      };
      return [...rows.values()].map(group => group.length < 2 ? group : group.sort((a,b) => rank(b)-rank(a)));
    }
    // Use the configured subjects rather than inferring a lineup from a
    // title, release roster or another track in the same box set.
    const atlas = root.ListeningAtlas;
    const bandId = atlas?.band || [...subjectIds].find(key => get(key)?.type === "ensemble");
    const memberIds = new Set(atlas?.members?.map(m => m.id) ||
      [...subjectIds].filter(key => get(key)?.type === "person"));
    const unofficial = release => release?.attributes?.status === "Bootleg";
    function recordingContext(value) {
      const t = value?.works ? value : track(value?.id || value);
      const works = t?.workMatches || (t?.workMatch ? [t.workMatch] : t?.works || []);
      const members = (t?.performers || []).filter(p => memberIds.has(p.id) &&
        p.credits.some(c => c.object === t.id && documentedPerformance(c)));
      const band = Boolean(bandId && t?.bands?.some(b => b.id === bandId));
      const original = works.some(w => w.originalArtist && w.matchStatus === "documented");
      const reference = works.some(w => w.referencePerformance && w.matchStatus === "documented");
      const bootleg = Boolean(t?.releases?.length && t.releases.every(unofficial));
      return {band, members, original, reference, bootleg};
    }
    // Keep each exact edition reachable and every filter intact. An official
    // cut wins within a group. Stable order within a tier preserves chronology.
    const priority = c => c.bootleg ? 3 : c.band || c.members.length ? 0 :
      c.original || c.reference ? 1 : 2;
    function discoveryGroups(versions) {
      const connected = [], original = [], other = [];
      const ranks = new Map(versions.map(t => [t.id, priority(recordingContext(t))]));
      for (const group of versionGroups(versions)) {
        group.sort((a,b) => Number(ranks.get(a.id) === 3) - Number(ranks.get(b.id) === 3));
        const tier = Math.min(...group.map(t => ranks.get(t.id)));
        (tier === 0 ? connected : tier === 1 ? original : other).push(group);
      }
      other.sort(([a],[b]) => ranks.get(a.id) - ranks.get(b.id));
      return {connected, original, other};
    }
    // Other artists' standalone works still have a first-class listening
    // path, even if no band performance or reference exists in this view.
    function discoverySections(versions) {
      const {connected, original, other} = discoveryGroups(versions);
      if (connected.length || original.length)
        return {main: [...connected,...original], more:other};
      return {main:other.filter(([t]) => !recordingContext(t).bootleg),
        more:other.filter(([t]) => recordingContext(t).bootleg)};
    }
    function extraLabel(groups) {
      return groups.length && groups.every(group => group.every(t => recordingContext(t).bootleg))
        ? "Bootleg recordings" : "Other interpretations";
    }
    // One count per primary button. Edition and archive disclosures are
    // separate dimensions, even when a filter leaves only unofficial issues.
    function versionSummary(versions) {
      const sections = discoverySections(versions);
      const main = sections.main.length ? sections.main : sections.more;
      const more = sections.main.length ? sections.more : [];
      const n = main.length, m = more.length;
      const plural = (count, noun) => `${count} ${noun}${count === 1 ? "" : "s"}`;
      const extra = main.flatMap(g => g.slice(1));
      const edits = extra.filter(t => t.editionHint === "Radio edit").length;
      const editions = extra.length - edits;
      const label = extraLabel(more);
      const detail = [
        edits && plural(edits,"radio edit"),
        editions && (n === 1 && !edits ? plural(editions+1,"edition") : plural(editions,"other edition")),
        m && plural(m,label === "Bootleg recordings" ? "bootleg" : "other interpretation")
      ].filter(Boolean).join(" · ");
      const first = plural(n,"recording");
      const description = first + (detail ? (edits ? " + " : " · ") + detail : "");
      const link = !n ? "" : !detail && n > 1 ? `All versions · ${n}` :
        [plural(n,"version"),detail].filter(Boolean).join(" · ");
      return {main, more, label, detail, description, link};
    }
    const groupListings = versionGroups;
    const releaseTypes = [
      { value: "album", label: "Albums" },
      { value: "live_album", label: "Live albums" },
      { value: "ep", label: "EPs" },
      { value: "single", label: "Singles" },
      { value: "compilation", label: "Compilations / various artists" },
      { value: "playlist", label: "Playlists" },
      { value: "bootleg", label: "Bootleg recordings" },
      { value: "broadcast", label: "Broadcasts" },
      { value: "unknown", label: "Unclassified releases" },
      { value: "all", label: "All release types" },
    ];
    const releaseLabels = {
      album: "Album",
      live_album: "Live album",
      ep: "EP",
      single: "Single",
      compilation: "Compilation / various artists",
      playlist: "Playlist",
      bootleg: "Bootleg recording",
      broadcast: "Broadcast",
      unknown: "Release type unknown",
    };
    const releaseEntity = (value) =>
      typeof value === "string" ? get(value) : value?.entity || value;
    function releaseType(value) {
      const e = releaseEntity(value);
      if (!e) return "unknown";
      if (playlistRelease(e)) return "playlist";
      if (!["release", "release_group"].includes(e.type)) return "unknown";
      const family = get(familyOf(e.id)) || e;
      const members = cards(releaseIds(e.id));
      // Type is source metadata, never guessed from a title, medium or track count.
      const typeSources = [family, e, ...members];
      const primary = unique(
        typeSources.map((r) => r.attributes?.primary_type),
      ).map((t) => t.toLowerCase());
      if (!primary.length) {
        const formats = typeSources.flatMap((r) =>
          (r.evidence || [])
            .map((key) => sourceEvidence.get(key))
            .filter((source) => source?.status && source.status !== "inferred")
            .map((source) => source.original_value?.format),
        );
        if (formats.includes("Digital Album")) primary.push("album");
      }
      const secondary = unique(
        typeSources.flatMap((r) => r.attributes?.secondary_types || []),
      ).map((t) => t.toLowerCase());
      const billing = members.flatMap((r) => inc(r.id, "primary_artist"));
      const various = billing.some((r) => {
        const artist = get(r.subject);
        return (
          artist?.attributes?.various_artists === true ||
          /^various artists$/i.test(artist?.name || "") ||
          /^various artists$/i.test(r.detail?.credited_as || "")
        );
      });
      const editions =
        e.type === "release"
          ? [e]
          : members.filter((r) => r.type === "release");
      if (
        editions.length &&
        editions.every((r) => r.attributes?.status === "Bootleg")
      )
        return "bootleg";
      // Unofficial status applies even to a compilation or a boxed set.
      if (secondary.includes("compilation") || various) return "compilation";
      if (primary.includes("broadcast")) return "broadcast";
      if (primary.length !== 1) return "unknown";
      if (primary[0] === "single") return "single";
      if (primary[0] === "ep") return "ep";
      if (primary[0] === "album" && billing.some((r) => isArtist(r.subject)))
        return secondary.includes("live") ? "live_album" : "album";
      return "unknown";
    }
    const releaseLabel = (value) => releaseLabels[releaseType(value)];
    const isArtistAlbum = (value) =>
      ["album", "live_album"].includes(releaseType(value));
    const releaseMatches = (value, type = "album") =>
      type === "all" ||
      (type === "album" ? isArtistAlbum(value) : releaseType(value) === type);
    const variousArtist = artist => artist?.attributes?.various_artists === true ||
      /^various artists$/i.test(artist?.name || "");
    function releaseCurators(id) {
      return cards(releaseIds(id).flatMap(rid => [
        ...out(rid, "curated_by").filter(sourced).map(r => r.object),
        ...inc(rid).filter(r => ["curator", "curates"].includes(r.predicate) && sourced(r)).map(r => r.subject),
      ])).filter(artist => isArtist(artist.id));
    }
    const albumCardCache = new Map(),
      trackCache = new Map(),
      albumCache = new Map();
    function primaryBilling(ids) {
      const rows = ids.flatMap(r => inc(r, "primary_artist"));
      const label = rows.filter(r => (r.detail?.role_basis === "label_billing" || r.detail?.label_billing) && sourced(r));
      return cards((label.length ? label : rows).map(r => r.subject));
    }
    function billedArtists(id) {
      if (!["release", "release_group"].includes(get(id)?.type)) return [];
      if (get(id).type === "release") {
        const exact = primaryBilling([id]);
        if (exact.length) return exact;
      }
      return albumCard(id)?.primaryArtists || [];
    }
    const billing = id => billedArtists(id).map(a => a.name).join(" & ");
    const official = e => !e.attributes?.status || e.attributes.status === "Official";
    function albumChronology(release, members) {
      const date = release.date || members.filter(official)
        .map(e => e.date).filter(Boolean).sort()[0];
      if (date) return { date, dateBasis: "release" };
      // Some publisher listings document only the session. Use its year for
      // browsing, without manufacturing a release date or a track credit.
      const years = unique(members.map(e => {
        const raw = e.attributes?.recording_date || e.attributes?.session_date;
        const span = String(raw || "").split("/");
        if (span.every(d => /^\d{4}(-\d\d){0,2}$/.test(d) && d.slice(0, 4) === span[0].slice(0, 4)))
          return span[0].slice(0, 4);
      }));
      return years.length === 1 ? { date: years[0], dateBasis: "session" }
        : { date: null, dateBasis: "unknown" };
    }
    function albumCard(id) {
      id = familyOf(id);
      if (albumCardCache.has(id)) return albumCardCache.get(id);
      const e = get(id);
      if (!e) return null;
      const all = releaseIds(id);
      const chronology = albumChronology(e, cards(all));
      const artists = cards(
        all.flatMap((rid) =>
          inc(rid)
            .filter((r) => artistRoles.has(r.predicate))
            .map((r) => r.subject),
        ),
      );
      const primaryArtists = primaryBilling(all);
      const curators = releaseCurators(id);
      const compilationKind = releaseType(e) !== "compilation" ? null
        : primaryArtists.some(variousArtist) ? "various_artists"
        : primaryArtists.some(artist => isArtist(artist.id)) || curators.length ? "artist_compilation"
        : "compilation";
      const result = {
        ...e,
        entity: e,
        ...chronology,
        artists,
        primaryArtists,
        curators,
        compilationKind,
        bands: artists.filter((a) => a.type === "ensemble"),
        releaseType: releaseType(e),
        releaseLabel: releaseLabel(e),
        isArtistAlbum: isArtistAlbum(e),
        editionCount: (editionIds.get(id) || []).length,
      };
      albumCardCache.set(id, result);
      return result;
    }
    function groupedCredits(rows, links = []) {
      const groups = new Map();
      for (const r of rows) {
        if (!isArtist(r.subject)) continue;
        if (!groups.has(r.subject)) groups.set(r.subject, []);
        groups.get(r.subject).push(r);
      }
      return [...groups]
        .map(([id, credits]) => ({
          ...get(id),
          entity: get(id),
          roles: unique(credits.map((r) => r.predicate)),
          instruments: unique(credits.map((r) => r.detail?.instrument)),
          workIds: unique(
            credits
              .filter((r) => get(r.object)?.type === "composition")
              .map((r) => r.object),
          ),
          credits,
          evidence: evidence([...credits, ...links]),
        }))
        .sort(alpha);
    }
    function track(id) {
      if (trackCache.has(id)) return trackCache.get(id);
      const e = get(id);
      if (!e || e.type !== "recording") return null;
      const workLinks = out(id, "performance_of");
      const works = cards(workLinks.map((r) => r.object)).map((work) => {
        const matchEvidence = evidence(
          workLinks.filter((r) => r.object === work.id),
        );
        const matchStatus = workLinks.filter(r => r.object === work.id)
          .map(relationMatchStatus).sort((a, b) => matchRank[a] - matchRank[b])[0] || "unknown";
        const originalArtist = workLinks.some(r => r.object === work.id &&
          r.detail?.version_role === "original_artist" && sourced(r));
        const referencePerformance = workLinks.some(r => r.object === work.id &&
          r.detail?.version_role === "reference_performance" && sourced(r));
        return { ...work, matchStatus, matchEvidence, originalArtist, referencePerformance };
      });
      const direct = inc(id);
      const performerRows = direct.filter((r) =>
        performerRoles.has(r.predicate),
      );
      const producerRows = direct.filter((r) => producerRoles.has(r.predicate));
      const writerRows = [
        ...direct.filter((r) => writerRoles.has(r.predicate)),
        ...works.flatMap((w) =>
          inc(w.id).filter((r) => writerRoles.has(r.predicate)),
        ),
      ];
      const placements = inc(id, "has_track");
      const appearances = out(id, "appears_on").filter(sourced);
      const releases = cards([...placements.map(r => r.subject), ...appearances.map(r => r.object)]).filter(allowed);
      const albums = unique(releases.map(r => familyOf(r.id)))
        .filter((id) => allowed(get(id)))
        .map(albumCard)
        .filter(Boolean);
      const artists = cards(
        direct
          .filter((r) => artistRoles.has(r.predicate))
          .map((r) => r.subject),
      );
      // Exact release billing is separately visible; family billing never identifies a track's band.
      const bands = cards([
        ...artists.filter((a) => a.type === "ensemble").map((a) => a.id),
        ...inc(id, "project_recording")
          .map((r) => r.subject)
          .filter((b) => get(b)?.type === "ensemble"),
      ]);
      // A placement is an appearance of this recording, not a new performance.
      // Prefer the artist's own album without depending on assertion order or title.
      const recordingArtists = new Set([...artists, ...bands].map(artist => artist.id));
      const artistRelease = release => [...release.primaryArtists, ...release.curators]
        .some(artist => recordingArtists.has(artist.id));
      const releaseRank = release => {
        const own = artistRelease(release);
        if (release.isArtistAlbum) return own ? 0 : 3;
        if (["ep", "single"].includes(release.releaseType)) return own ? 1 : 4;
        if (release.releaseType === "compilation") return own ? 2 : 7;
        return release.releaseType === "bootleg" ? 9 :
          ["playlist", "broadcast"].includes(release.releaseType) ? 8 : 6;
      };
      albums.sort((a, b) => releaseRank(a) - releaseRank(b) ||
        (a.date || "9999").localeCompare(b.date || "9999") || alpha(a, b));
      const compilationAppearances = albums.filter(release =>
        release.releaseType === "compilation" && !artistRelease(release));
      const artistReleases = albums.filter(artistRelease);
      const representativeAlbum = albums[0] || null;
      const representativeIds = new Set(representativeAlbum ? releaseIds(representativeAlbum.id) : []);
      const durations = placements.filter(r => representativeIds.has(r.subject))
        .map(r => r.detail?.length_ms).filter(ms => Number.isFinite(ms) && ms > 0);
      const lengthMs = durations.length && Math.max(...durations) - Math.min(...durations) < 1000
        ? durations[0] : null;
      const representativeAlbumEvidence = unique([
        ...cards([...representativeIds]).flatMap(release => release.evidence || []),
        ...evidence([...placements.filter(r => representativeIds.has(r.subject)),
          ...appearances.filter(r => representativeIds.has(r.object)),
          ...[...representativeIds].flatMap(rid => inc(rid, "primary_artist")),
          ...direct.filter(r => artistRoles.has(r.predicate)),
          ...inc(id, "project_recording"),
          ...[...representativeIds].flatMap(rid => [...out(rid, "curated_by"),
            ...inc(rid).filter(r => ["curator", "curates"].includes(r.predicate))]).filter(sourced)]),
      ]);
      const releaseBands = cards(
        releases.flatMap((release) =>
          inc(release.id)
            .filter(
              (r) =>
                r.predicate === "primary_artist" &&
                get(r.subject)?.type === "ensemble",
            )
            .map((r) => r.subject),
        ),
      );
      const releaseArtists = cards(
        releases.flatMap((release) =>
          inc(release.id, "primary_artist").map((r) => r.subject),
        ),
      );
      const attrs = e.attributes || {};
      const dated = [
        ...performerRows,
        ...workLinks,
        ...direct.filter((r) => r.predicate === "recording"),
      ].filter((r) => /^\d{4}/.test(r.detail?.begin || ""));
      const sessionDates = unique([
        attrs.session_date,
        attrs.recording_date,
        ...dated.map((r) => r.detail.begin),
      ]).sort();
      // Prefer a documented official issue when there is one. A promo may
      // still be the only dated appearance of a particular recording.
      const issued = releases.filter(r => official(r) && r.date);
      const placementDates = (issued.length ? issued : releases)
        .map((release) => release.date)
        .filter(Boolean)
        .sort();
      const releaseDates = unique(
        placementDates.length ? placementDates : [e.date],
      ).sort();
      const dateValue = sessionDates[0] || releaseDates[0] || null;
      // Keep album-level windows separate from the date of this take.
      const sessionSources = [representativeAlbum, ...releases.filter(r => representativeIds.has(r.id))]
        .filter(r => r?.attributes?.album_session || r?.attributes?.recording_date);
      const sessions = unique(sessionSources.flatMap(r => [r.attributes.album_session, r.attributes.recording_date]))
        .filter(s => /^\d{4}(-\d\d){0,2}(\/\d{4}(-\d\d){0,2})?$/.test(s));
      const albumSession = !sessionDates.length && sessions.length === 1 ? sessions[0] : null;
      const edition = editionHint(representativeAlbum, id);
      const result = {
        ...e,
        entity: e,
        performers: groupedCredits(performerRows),
        producers: groupedCredits(producerRows),
        writers: groupedCredits(writerRows, workLinks),
        works,
        albums,
        representativeAlbum,
        editionHint: edition,
        // Retain edits and alternate takes in listening views. Reserve
        // physical details for the actual edition comparison.
        listeningHint: ["Radio edit","Album version","Alternate version"].includes(edition) ? edition : "",
        lengthMs,
        representativeAlbumEvidence,
        representativeAlbumBasis: representativeAlbum
          ? artistRelease(representativeAlbum) ? "artist_release" : "available_release" : null,
        artistReleases,
        compilationAppearances,
        releases,
        artists,
        bands,
        releaseBands,
        releaseArtists,
        date: dateValue,
        albumSession,
        albumSessionEvidence: albumSession ? unique(sessionSources.flatMap(r => r.evidence || [])) : [],
        dateEnd: sessionDates.length
          ? unique(dated.map((r) => r.detail?.end))
              .sort()
              .at(-1) || sessionDates.at(-1)
          : null,
        dateBasis: sessionDates.length
          ? "session"
          : releaseDates.length
            ? "release"
            : "unknown",
        sessionDates,
        releaseDate: releaseDates[0] || null,
        dateEvidence: sessionDates.length
          ? unique([...evidence(dated), ...(attrs.session_date || attrs.recording_date ? e.evidence || [] : [])])
          : unique([
              ...(placementDates.length ? [] : e.evidence || []),
              ...releases.flatMap((release) => release.evidence || []),
              ...evidence([...placements, ...appearances]),
            ]),
        personnelKnown: performerRows.length > 0,
        personnelComplete: attrs.personnel_complete === true,
        credits: direct.filter((r) => isArtist(r.subject)),
        evidence: unique([
          ...(e.evidence || []),
          ...evidence([
            ...performerRows,
            ...producerRows,
            ...writerRows,
            ...workLinks,
          ]),
        ]),
      };
      trackCache.set(id, result);
      return result;
    }
    const orderTracks = (a, b) =>
      (a.disc ?? 999) - (b.disc ?? 999) ||
      (a.position ?? 999) - (b.position ?? 999) ||
      alpha(a, b);
    function editionTracks(id) {
      return out(id, "has_track")
        .map((r) => {
          const t = track(r.object);
          return (
            t && {
              ...t,
              editionHint: editionHint(get(familyOf(id)),t.id,r),
              disc: r.detail?.disc ?? null,
              position: r.detail?.position ?? null,
              lengthMs: r.detail?.length_ms ?? null,
              trackTitle: r.detail?.title || t.name,
              writers: r.detail?.placement_writers?.length
                ? groupedCredits(r.detail.placement_writers.map(subject => ({
                    subject, object: id, predicate: r.detail.placement_writer_role || "writer", evidence: r.evidence, detail: {},
                  }))) : t.writers,
              trackEvidence: r.evidence || [],
              trackRelation: r,
            }
          );
        })
        .filter(Boolean)
        .sort(orderTracks);
    }
    // Album-level credits are useful context, never a shared-track assertion.
    // Use the displayed release, including edition-specific credits only when
    // that edition contains the recording.
    function albumPlayerRows(t, preferred) {
      if (!t || t.personnelComplete) return [];
      const release = preferred?.releasePerformers ? preferred
        : album((typeof preferred === "string" ? preferred : preferred?.id) || releaseForRecording(t)?.id);
      if (!release || ["playlist","compilation","broadcast","bootleg"].includes(release.releaseType)) return [];
      const family = familyOf(release.id);
      const placements = new Set(t.releases.filter(r => familyOf(r.id) === family).map(r => r.id));
      if (!placements.size || (release.selectedEditionId && !placements.has(release.selectedEditionId))) return [];
      return release.releasePerformers
        .filter(p => p.type === "person")
        .flatMap(p => p.credits.filter(c => !c.detail?.disc &&
          (c.object === family || (c.object === release.representativeEditionId && placements.has(c.object)))));
    }
    function albumPersonnel(t, preferred) {
      const known = new Set(t?.performers?.map(p => p.id));
      return groupedCredits(albumPlayerRows(t, preferred).filter(c => !known.has(c.subject)));
    }
    // Listener-only projection. Neither reviews nor instrument clues create
    // performer edges, collaborations, or instruments on a confirmed credit.
    function performanceTiers(t, preferred) {
      const result = { confirmed: [], likely: [], album: [] };
      if (!t || get(t.id)?.type !== "recording") return result;
      const direct = inc(t.id).filter(c => performed(c) && get(c.subject)?.type === "person");
      const supported = documentedPerformance;
      const players = rows => groupedCredits(rows).map(p => ({ ...p, instruments: performanceParts(p.credits) }));
      const confirmed = direct.filter(supported);
      result.confirmed = players(confirmed);
      const roster = players(albumPlayerRows(t, preferred).filter(supported));
      const notes = archive.trackInstrumentNotes?.[t.id] || [];
      for (const person of roster) {
        if (result.confirmed.some(p => p.id === person.id)) continue;
        const reviews = (reviewRows.get(t.id) || []).filter(c => c.subject === person.id &&
          c.evidence?.some(id => sourceEvidence.get(id)?.status === "review_reported") &&
          !decisions(c).some(s => blockedStatuses.has(s) || s === "probable" || s === "inferred"));
        const parts = performanceParts(reviews).filter(i => person.instruments.includes(i));
        if (parts.length) {
          result.likely.push({ ...person, instruments: parts, evidence: unique([...person.evidence, ...evidence(reviews)]),
            reason: "A review names this player on the track, and the album credits match." });
          continue;
        }
        // A passage can suggest a player only for the cited recording and
        // edition, while the album still has just one player for that part.
        const note = notes.find(n => n.person === person.id &&
          person.credits.some(c => c.object === n.release && performanceParts([c]).includes(n.instrument)) &&
          !roster.some(other => other.id !== person.id && other.instruments.includes(n.instrument)));
        const refs = note && evidence(confirmed).filter(id => sourceEvidence.get(id)?.url === note.url);
        if (refs?.length) {
          result.likely.push({ ...person, instruments: [note.instrument], reason: note.reason,
            evidence: unique([...person.evidence, ...refs]) });
        } else result.album.push(person);
      }
      // A track byline names artists, not instruments. Display it only for
      // the exact edition and roster checked against the source.
      const billing = archive.trackBillingNotes?.[t.id];
      if (billing) {
        const selected = typeof preferred === "string" ? preferred : preferred?.selectedEditionId || preferred?.id;
        const people = new Set([...result.confirmed, ...result.likely, ...result.album].map(p => p.id));
        if ((!selected || selected === billing.release) && t.releases.some(r => r.id === billing.release) &&
            billing.people.length === people.size && billing.people.every(id => people.has(id) &&
              roster.some(p => p.id === id && p.credits.some(c => c.object === billing.release)))) {
          result.billing = billing;
        }
      }
      return result;
    }
    function album(id) {
      const requestedId = id;
      if (!allowed(get(id))) return null;
      id = familyOf(id);
      if (albumCache.has(requestedId)) return albumCache.get(requestedId);
      const familyCard = albumCard(id);
      if (!familyCard) return null;
      const selectedEdition =
        get(requestedId)?.type === "release" ? get(requestedId) : null;
      const card = selectedEdition
        ? {
            ...familyCard,
            ...selectedEdition,
            entity: selectedEdition,
            familyId: id,
            ...albumChronology(selectedEdition, [selectedEdition]),
          }
        : { ...familyCard, familyId: id };
      const editions = cards(editionIds.get(id) || [])
        .filter(allowed)
        .map((e) => ({ ...e, entity: e, tracks: editionTracks(e.id) }))
        .sort(
          (a, b) =>
            (a.date || "9999").localeCompare(b.date || "9999") ||
            a.tracks.length - b.tracks.length ||
            alpha(a, b),
        );
      const ownTracks = editionTracks(selectedEdition ? requestedId : id);
      // Keep a single edition's running order and recording identities intact.
      // A verified credit sheet identifies the standard program. Otherwise use
      // the most frequent running order. Compare credits only within that pool.
      const available = editions.filter(e => e.tracks.length);
      if (!selectedEdition && ownTracks.length) available.unshift({ ...card, tracks: ownTracks });
      const programs = new Map();
      for (const ed of available) {
        const key = JSON.stringify(ed.tracks.map(t => [t.disc, t.position, titleKey(t.trackTitle)]));
        if (!programs.has(key)) programs.set(key, []);
        programs.get(key).push(ed);
      }
      const verified = available.filter(ed => ed.attributes?.matches_credit_sheet_program);
      const program = verified.length ? verified : [...programs.values()].sort((a, b) => b.length - a.length)[0] || [];
      const creditScore = ed => ed.tracks.reduce((sum, t) =>
        sum + Number(t.performers.some(p => p.type === "person")) + Number(t.writers.length > 0)
        + Number(t.producers.length > 0) / (ed.tracks.length + 1), 0);
      const representative = program.sort((a, b) => creditScore(b) - creditScore(a))[0];
      const tracks = selectedEdition ? ownTracks : representative?.tracks || [];
      const ordered = selectedEdition ? tracks : [...tracks, ...ownTracks, ...editions.flatMap(e => e.tracks)];
      const indexed = new Map(ordered.map(t => [t.id, t]));
      const targets = selectedEdition ? [requestedId] : releaseIds(id);
      const unpositioned = unique(targets.flatMap(rid => inc(rid, "appears_on").filter(sourced).map(r => r.subject)))
        .filter(tid => !indexed.has(tid)).map(track).filter(Boolean).sort(alpha);
      const allTracks = [...indexed.values(), ...unpositioned];
      const primary = selectedEdition
        ? primaryBilling([requestedId]) : card.primaryArtists;
      const selectedArtists = primary.length ? primary : selectedEdition
        ? cards(
            inc(requestedId)
              .filter((r) => artistRoles.has(r.predicate))
              .map((r) => r.subject),
          )
        : card.artists;
      const creditTargets = unique([id, selectedEdition?.id || representative?.id]);
      const result = {
        ...card,
        releasePerformers: groupedCredits(creditTargets
          .flatMap(rid => inc(rid).filter(r => performerRoles.has(r.predicate)))),
        releaseWriters: groupedCredits(creditTargets
          .flatMap(rid => inc(rid).filter(r => writerRoles.has(r.predicate)))),
        releaseProducers: groupedCredits(creditTargets
          .flatMap(rid => inc(rid).filter(r => producerRoles.has(r.predicate)))),
        releaseType: releaseType(selectedEdition || card.entity),
        releaseLabel: releaseLabel(selectedEdition || card.entity),
        isArtistAlbum: isArtistAlbum(selectedEdition || card.entity),
        artists: selectedArtists,
        primaryArtists: primary,
        bands: selectedArtists.filter((a) => a.type === "ensemble"),
        editions,
        tracks,
        unpositioned,
        allTracks,
        selectedEditionId: selectedEdition?.id || null,
        bestEditionId: representative?.id || null,
        representativeEditionId:
          selectedEdition?.id || representative?.id || null,
        performers: groupedCredits(
          (selectedEdition ? tracks : allTracks).flatMap((t) =>
            t.performers.flatMap((p) => p.credits),
          ),
        ),
        writers: groupedCredits(
          (selectedEdition ? tracks : allTracks).flatMap((t) =>
            t.writers.flatMap((p) => p.credits),
          ),
        ),
        producers: groupedCredits(
          (selectedEdition ? tracks : allTracks).flatMap((t) =>
            t.producers.flatMap((p) => p.credits),
          ),
        ),
        unknownPersonnelCount: allTracks.filter((t) => !t.personnelKnown)
          .length,
      };
      albumCache.set(requestedId, result);
      return result;
    }
    // A family link is useful only if its selected program contains this ID.
    // A same-year bonus track can have the same title as a different take.
    function releaseForRecording(recording, family) {
      const t = track(typeof recording === "string" ? recording : recording?.id);
      const fid = familyOf((typeof family === "string" ? family : family?.id) || t?.representativeAlbum?.id);
      const card = t?.albums.find(a => a.id === fid);
      if (!card) return null;
      const program = album(fid);
      const placements = t.releases.filter(r => familyOf(r.id) === fid);
      const later = card.date && placements.every(r => r.date && r.date.slice(0,4) > card.date.slice(0,4));
      if (!later && program.tracks.some(row => row.id === t.id)) return card;
      const edition = program.editions.find(e => e.tracks.some(row => row.id === t.id));
      // Sourced appearances without track numbers are listed separately.
      return edition?.entity || (program.unpositioned.some(row => row.id === t.id) ? card : placements[0]);
    }
    const inBand = (t, bandId) =>
      !bandId || bandId === "all" || t.bands.some((b) => b.id === bandId);
    const dateOrder = (a, b) =>
      (a.date || "9999").localeCompare(b.date || "9999") || alpha(a, b);
    const contextualCache = new Map();
    const titledRecordings = new Map();
    for (const e of entities.values()) if (e.type === "recording") add(titledRecordings, titleKey(e.name), e);
    function recordingArtistContext(id) {
      const direct = inc(id).filter(r => sourced(r) &&
        (artistRoles.has(r.predicate) || r.predicate === "project_recording"));
      const placements = inc(id, "has_track").filter(sourced);
      const appearances = out(id, "appears_on").filter(sourced);
      const releaseCredits = [...placements.map(r => r.subject), ...appearances.map(r => r.object)]
        .flatMap(rid => inc(rid, "primary_artist").filter(sourced));
      const rows = [...direct, ...releaseCredits].filter(r => isArtist(r.subject));
      return { artists: new Set(rows.map(r => r.subject)), evidence: evidence([...rows, ...placements, ...appearances]) };
    }
    function possibleComposition(id) {
      if (contextualCache.has(id)) return contextualCache.get(id);
      const e = get(id), own = recordingArtistContext(id), groups = new Map();
      if (own.artists.size) for (const candidate of titledRecordings.get(titleKey(e?.name)) || []) {
        const links = out(candidate.id, "performance_of").filter(sourced)
          .filter(r => get(r.object)?.type === "composition");
        if (!links.length) continue;
        const other = recordingArtistContext(candidate.id);
        if (![...own.artists].some(artist => other.artists.has(artist))) continue;
        for (const link of links) {
          const ids = [...compositionGroup([link.object]).keys()].sort();
          const key = ids.join("|"), previous = groups.get(key);
          groups.set(key, { id: ids[0], ids,
            evidence: unique([...(previous?.evidence || []), ...own.evidence, ...other.evidence, ...evidence(links)]) });
        }
      }
      const result = groups.size === 1 ? [...groups.values()][0] : null;
      contextualCache.set(id, result);
      return result;
    }
    function alternateEditionRecording(id, versions) {
      const placements = inc(id, "has_track");
      return versions.find(version => inc(version.id, "has_track").some(known => placements.some(candidate =>
        familyOf(candidate.subject) === familyOf(known.subject) &&
        candidate.detail?.position != null && candidate.detail.position === known.detail?.position &&
        (candidate.detail.disc || 1) === (known.detail.disc || 1) &&
        candidate.detail.length_ms > 0 && candidate.detail.length_ms === known.detail?.length_ms)));
    }
    // Only a single linked composition with this exact take can open a
    // recording in the picker. Never use a title match to choose a work.
    const songRoutes = new Map();
    function songForRecording(id) {
      if (songRoutes.has(id)) return songRoutes.get(id);
      const t = track(id);
      const work = t?.works.length === 1 && t.works[0];
      const route = work && song(work.id)?.interpretations.some(item => item.id === id)
        ? work.id : null;
      if (t) songRoutes.set(id,route);
      return route;
    }
    const displayKey = name => name.normalize("NFKC").toLowerCase()
      .replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/[^\p{L}\p{N}]/gu, "");
    function songTitle(id, version) {
      const title = get(id)?.name || "";
      const t = version && track(version);
      return t && recordingContext(t).band && displayKey(t.name) !== displayKey(title) &&
        song(id)?.interpretations.some(item => item.id === version) ? t.name : title;
    }
    function song(id, options = {}) {
      const e = get(id);
      if (!e || !["composition", "recording"].includes(e.type)) return null;
      let seedWorkIds =
        e.type === "recording"
          ? out(id, "performance_of").map((r) => r.object)
          : [id];
      const possible = e.type === "recording" && !seedWorkIds.length ? possibleComposition(id) : null;
      if (possible) seedWorkIds = [possible.id];
      const group = compositionGroup(seedWorkIds);
      const workIds = [...group.keys()];
      const allInterpretations = unique(
        workIds
          .flatMap((w) => inc(w, "performance_of").map((r) => r.subject))
          .concat(e.type === "recording" && out(id, "performance_of").length ? [id] : []),
      )
        .map(track)
        .filter(Boolean)
        .map((t) => {
          const matches = t.works.filter(work => group.has(work.id)).map(work => {
            const path = group.get(work.id);
            return { ...work, directMatchStatus: work.matchStatus,
              matchStatus: weakerMatch(work.matchStatus, path.status),
              identityStatus: path.status, identityEvidence: path.evidence,
              identityRelations: path.relations,
              matchEvidence: unique([...work.matchEvidence, ...path.evidence]) };
          }).sort((a, b) => matchRank[a.matchStatus] - matchRank[b.matchStatus]);
          return { ...t, workMatch: matches[0], workMatches: matches };
        })
        .sort((a,b) => {
          // Keep two movements of a suite in program order within the same issue.
          const common = a.releases.find(r => b.releases.some(s => s.id === r.id));
          if (common && a.date === b.date) {
            const pos = id => inc(id, "has_track").find(r => r.subject === common.id)?.detail;
            const left=pos(a.id), right=pos(b.id);
            if (left?.position && right?.position)
              return (left.disc || 1) - (right.disc || 1) || left.position - right.position;
          }
          return dateOrder(a,b);
        });
      const interpretations = allInterpretations.filter(t => inBand(t, options.bandId));
      const compilationAppearances = interpretations.flatMap(recording => recording.compilationAppearances
        .map(release => {
          const placements = inc(recording.id, "has_track").filter(r => familyOf(r.subject) === release.id);
          const appearances = out(recording.id, "appears_on").filter(r => sourced(r) && familyOf(r.object) === release.id);
          return { recording, release, placements, appearances,
            evidence: unique([...(release.evidence || []), ...evidence([...placements, ...appearances])]) };
        }));
      const titles = new Set([...cards(workIds), ...allInterpretations].map(item => titleKey(item.name)));
      const relatedRecordings = [...new Map([...titles].flatMap(title => titledRecordings.get(title) || [])
        .map(item => [item.id, item])).values()].filter(item => !out(item.id, "performance_of").length)
        .map(item => ({ item, candidate: possibleComposition(item.id) }))
        .filter(({ candidate }) => candidate && candidate.ids.some(workId => group.has(workId)))
        .map(({ item, candidate }) => ({ ...track(item.id), contextEvidence: candidate.evidence,
          possibleCompositionId: candidate.id, alternativeEditionOf: alternateEditionRecording(item.id, allInterpretations)?.id || null }))
        .sort(dateOrder);
      const personnel = cards(
        interpretations.flatMap((t) => t.performers.map((p) => p.id)),
      );
      const sharedPersonnel =
        interpretations.length > 1
          ? personnel.filter((p) =>
              interpretations.every((t) =>
                t.performers.some((a) => a.id === p.id),
              ),
            )
          : [];
      const changedPersonnel =
        interpretations.length > 1
          ? personnel.filter((p) => !sharedPersonnel.some((s) => s.id === p.id))
          : [];
      return {
        ...e,
        entity: e,
        works: cards(workIds),
        identityLinks: [...new Set([...group.values()].flatMap(path => path.relations))],
        allInterpretations,
        includesEditionListings: groupListings(allInterpretations).length < allInterpretations.length,
        totalVersionCount: allInterpretations.length,
        hiddenVersionCount: allInterpretations.length - interpretations.length,
        relatedRecordings,
        compilationAppearances,
        possibleCompositionId: possible?.id || null,
        writers: groupedCredits(
          workIds.flatMap((w) =>
            inc(w).filter((r) => writerRoles.has(r.predicate)),
          ),
        ),
        interpretations,
        sharedPersonnel,
        changedPersonnel,
        comparisonComplete:
          interpretations.length > 1 &&
          interpretations.every((t) => t.personnelComplete),
        unknownPersonnelCount: interpretations.filter((t) => !t.personnelKnown)
          .length,
      };
    }
    const musicalCredit = (r) => performerRoles.has(r.predicate) ||
      writerRoles.has(r.predicate) || producerRoles.has(r.predicate) ||
      artistRoles.has(r.predicate);
    // Join exact credited targets only: sibling editions never establish a collaboration.
    function sharedReleaseCredits(ids, options = {}, accepts = musicalCredit) {
      return unique(out(ids[0]).filter(r => accepts(r) &&
        ["release", "release_group"].includes(get(r.object)?.type)).map(r => r.object))
        .filter(rid => allowed(get(rid)) &&
          (!options.bandId || options.bandId === "all" ||
            inc(rid, "primary_artist").some(r => r.subject === options.bandId)))
        .map(rid => {
          const rows = inc(rid).filter(r => ids.includes(r.subject) && accepts(r));
          if (!ids.every(pid => rows.some(r => r.subject === pid))) return null;
          const release = get(rid);
          return { ...release, entity: release, ...albumChronology(release, [release]),
            credits: rows, evidence: evidence(rows), releaseLabel: releaseLabel(release) };
        }).filter(Boolean).sort(dateOrder);
    }
    // Group only after intersecting credits and applying filters on exact targets.
    // An edition's credit or release date must never transfer to its siblings.
    function groupSharedReleases(targets, keep = () => true) {
      const groups = new Map();
      const seen = new Set();
      // Refilter the precise credit sources even when passed a grouped model.
      for (const item of targets) for (const target of item.creditTargets || [item]) {
        if (seen.has(target.id) || !keep(target)) continue;
        seen.add(target.id);
        add(groups, familyOf(target.id), target);
      }
      return [...groups].map(([id, creditTargets]) => {
        creditTargets.sort(dateOrder);
        return {
          ...albumCard(id), creditTargets,
          credits: creditTargets.flatMap(target => target.credits),
          evidence: evidence(creditTargets),
        };
      }).sort((a, b) => dateOrder(a.creditTargets[0], b.creditTargets[0]));
    }
    function productionConnections(artistId, options = {}) {
      const result = [];
      for (const production of out(artistId).filter(r => producerRoles.has(r.predicate))) {
        const target = get(production.object);
        if (!target) continue;
        if (isArtist(target.id)) {
          if (!options.bandId || options.bandId === "all")
            result.push({ artist: target, target, production, scope: "artist_relation",
              credits: [production], evidence: evidence([production]) });
          continue;
        }
        if (!["recording", "release", "release_group"].includes(target.type) || !allowed(target)) continue;
        if (options.bandId && options.bandId !== "all" &&
          (target.type === "recording" ? !inBand(track(target.id), options.bandId) :
            !inc(target.id, "primary_artist").some(r => r.subject === options.bandId))) continue;
        const artists = groupedCredits(inc(target.id).filter(r =>
          r.subject !== artistId && (performerRoles.has(r.predicate) || artistRoles.has(r.predicate)) &&
          (!production.detail?.disc || r.predicate === "primary_artist" || r.detail?.disc === production.detail.disc)));
        for (const artist of artists) result.push({ artist, target: target.type === "recording" ? track(target.id) : target,
          production, scope: target.type === "recording" ? "recording" : "release",
          credits: [production, ...artist.credits], evidence: evidence([production, ...artist.credits]) });
      }
      return result;
    }
    function producersFor(artistId, options) {
      // Reverse the same scoped production edges used by pair(). The producer
      // never becomes a performer or gains the other musician’s role.
      const ids = new Set(inc(artistId).filter(r => producerRoles.has(r.predicate)).map(r => r.subject));
      for (const credit of out(artistId)) {
        if (!performerRoles.has(credit.predicate) && !artistRoles.has(credit.predicate)) continue;
        for (const producer of inc(credit.object)) {
          if (producerRoles.has(producer.predicate)) ids.add(producer.subject);
        }
      }
      ids.delete(artistId);
      return [...ids].filter(isArtist).flatMap(id => productionConnections(id, options)
        .filter(c => c.artist.id === artistId)
        .map(c => ({...c, artist:get(id), incoming:true})));
    }
    // Intersect the exact recording IDs before grouping releases. Two
    // musicians on different tracks (or different editions) are not a match.
    const performed = r => performerRoles.has(r.predicate);
    // Shared credits and listener-facing observations require a direct source.
    // A candidate with an evidence URL still isn't a verified identity.
    const documented = r => sourced(r) && !decisions(r).some(s =>
      blockedStatuses.has(s) || s === "probable" || s === "inferred");
    const documentedPerformance = r => performed(r) && r.detail?.role_basis !== "review" && documented(r);
    function documentedAlbumArtist(release, person) {
      const family = familyOf(release.id);
      const issue = release.selectedEditionId || release.representativeEditionId;
      return [family, issue].some(target => target && inc(target, "primary_artist")
        .some(c => c.subject === person && documented(c) && c.detail?.role_basis !== "review"));
    }
    // Describe only the surviving credit rows. A person's aggregate instrument
    // list may also contain a tentative credit or a different edition.
    function performanceParts(credits) {
      return unique(credits.flatMap(c => {
        const parts = (c.detail?.instrument || "").split(", ")
          .filter(i => i && !["additional", "guest", "solo", "other instruments"].includes(i))
          .map(i => i === "membranophone" ? "percussion" :
            i === "drums (drum set)" || i === "drum set" ? "drums" : i);
        if (parts.length) return parts;
        return c.predicate === "conductor" ? ["conductor"] : c.predicate === "vocal" ? ["vocals"] : [];
      }));
    }
    // In a catalog with provenance, a review alone can inform the track
    // notes but cannot establish a collaboration. Legacy graphs without
    // an evidence table can only supply their original raw performer edges.
    const sharedPerformance = Array.isArray(archive.evidence) ? documentedPerformance : performed;
    function performedTogether(ids, options, accepts = sharedPerformance) {
      const sets = ids.map(id => new Set(out(id).filter(r => accepts(r) &&
        get(r.object)?.type === "recording").map(r => r.object))).sort((a,b) => a.size-b.size);
      return [...sets[0]].filter(id => sets.every(set => set.has(id))).map(track)
        .filter(t => inBand(t,options.bandId)).sort(dateOrder);
    }
    function playedTogether(selection) {
      const ids = unique(selection);
      if (ids.length < 2 || ids.some(id => get(id)?.type !== "person"))
        return {recordings:[], releaseOnly:[]};
      const recordings = performedTogether(ids, {}, documentedPerformance);
      const linked = new Set(recordings.map(t => t.representativeAlbum?.id));
      const releaseOnly = groupSharedReleases(sharedReleaseCredits(ids,{},documentedPerformance))
        .filter(a => !linked.has(a.id));
      return {recordings, releaseOnly};
    }
    function pair(a, b, options = {}) {
      const recordings = performedTogether([a,b],options);
      const sharedMemberships = out(a, "member_of").filter((r) =>
        out(b, "member_of").some((s) => s.object === r.object),
      );
      const sharedReleases = groupSharedReleases(sharedReleaseCredits([a,b], options));
      const productionCredits = [...productionConnections(a, options).filter(r => r.artist.id === b),
        ...productionConnections(b, options).filter(r => r.artist.id === a)];
      return {
        people: cards([a, b]),
        sharedReleases,
        productionCredits,
        recordings,
        timeline: recordings,
        albums: unique(
          recordings.flatMap((t) => t.albums.map((a) => a.id)),
        ).map(albumCard),
        projects: cards(sharedMemberships.map((r) => r.object)),
        sharedCount: recordings.length,
        evidence: unique([
          ...evidence(sharedMemberships),
          ...sharedReleases.flatMap(r => r.evidence),
          ...productionCredits.flatMap(r => r.evidence),
          ...recordings.flatMap((t) => t.evidence),
        ]),
      };
    }
    function focus(id, options = {}) {
      const e = get(id);
      if (!allowed(e)) return null;
      if (["release", "release_group"].includes(e.type))
        return { ...album(id), kind: "album" };
      if (e.type === "composition")
        return { ...song(id, options), kind: "song" };
      if (e.type === "recording") return { ...track(id), kind: "recording" };
      const direct = out(id);
      const credits = direct.filter(
        (r) =>
          isArtist(r.subject) &&
          get(r.object) &&
          !["member_of", "plays"].includes(r.predicate),
      );
      const composedWorks = cards(
        direct
          .filter(
            (r) =>
              writerRoles.has(r.predicate) &&
              get(r.object)?.type === "composition",
          )
          .map((r) => r.object),
      );
      const performed = new Set(
        direct
          .filter(
            (r) =>
              performerRoles.has(r.predicate) &&
              get(r.object)?.type === "recording",
          )
          .map((r) => r.object),
      );
      const composed = new Set([
        ...direct
          .filter(
            (r) =>
              writerRoles.has(r.predicate) &&
              get(r.object)?.type === "recording",
          )
          .map((r) => r.object),
        ...composedWorks.flatMap((w) =>
          inc(w.id, "performance_of").map((r) => r.subject),
        ),
      ]);
      const produced = new Set(
        direct
          .filter(
            (r) =>
              producerRoles.has(r.predicate) &&
              get(r.object)?.type === "recording",
          )
          .map((r) => r.object),
      );
      const credited = new Set(
        direct
          .filter(
            (r) =>
              artistRoles.has(r.predicate) &&
              get(r.object)?.type === "recording",
          )
          .map((r) => r.object),
      );
      const directAlbums = direct
        .filter(
          (r) =>
            ["release", "release_group"].includes(get(r.object)?.type) &&
            r.predicate !== "member_of",
        )
        .map((r) => familyOf(r.object));
      if (e.type === "ensemble")
        for (const relation of direct.filter(
          (r) =>
            artistRoles.has(r.predicate) && get(r.object)?.type === "release",
        ))
          for (const t of editionTracks(relation.object)) credited.add(t.id);
      const performances = [...performed]
        .map(track)
        .filter((t) => t && inBand(t, options.bandId))
        .sort(dateOrder);
      const writings = [...composed]
        .map(track)
        .filter((t) => t && inBand(t, options.bandId))
        .sort(dateOrder);
      const compositions = writings.filter((t) =>
        t.writers.some((p) => p.id === id && p.roles.includes("composer")),
      );
      const productions = [...produced]
        .map(track)
        .filter((t) => t && inBand(t, options.bandId))
        .sort(dateOrder);
      const recordings = unique([
        ...performed,
        ...composed,
        ...produced,
        ...credited,
      ])
        .map(track)
        .filter((t) => t && inBand(t, options.bandId))
        .sort(dateOrder);
      const albumIds = unique([
        ...directAlbums,
        ...recordings.flatMap((t) => t.albums.map((a) => a.id)),
      ]);
      const albums = albumIds
        .filter((id) => allowed(get(id)))
        .map((aid) => {
          const a = album(aid);
          if (
            !a ||
            (options.bandId &&
              !a.bands.some((b) => b.id === options.bandId) &&
              !a.allTracks.some((t) => inBand(t, options.bandId)))
          )
            return null;
          const ts = a.allTracks.filter((t) => inBand(t, options.bandId));
          const performedCount = ts.filter((t) => performed.has(t.id)).length,
            composedCount = ts.filter((t) =>
              t.writers.some(
                (p) => p.id === id && p.roles.includes("composer"),
              ),
            ).length;
          const writtenCount = ts.filter((t) => composed.has(t.id)).length;
          const producedCount = ts.filter((t) => produced.has(t.id)).length;
          const roles = unique([
            performedCount ? "performer" : null,
            ...ts.flatMap((t) =>
              t.producers.filter((p) => p.id === id).flatMap((p) => p.roles),
            ),
            ...ts.flatMap((t) =>
              t.writers.filter((p) => p.id === id).flatMap((p) => p.roles),
            ),
            ...direct
              .filter((r) => familyOf(r.object) === aid)
              .map((r) => r.predicate),
          ]);
          return {
            ...a,
            performedCount,
            composedCount,
            writtenCount,
            producedCount,
            recordingCount: ts.length,
            roles,
          };
        })
        .filter(Boolean)
        .sort(dateOrder);
      const projectRows =
        e.type === "person"
          ? direct.filter((r) => r.predicate === "member_of")
          : inc(id, "member_of");
      const projects = projectRows
        .map((r) => {
          const p = get(e.type === "person" ? r.object : r.subject);
          return (
            p && {
              ...p,
              roles: [e.type === "person" ? "member" : "member"],
              instruments: unique([r.detail?.instrument]),
              membership: r,
              evidence: r.evidence || [],
              sharedCount:
                e.type === "person"
                  ? recordings.filter((t) => t.bands.some((b) => b.id === p.id))
                      .length
                  : null,
            }
          );
        })
        .filter(Boolean)
        .sort(alpha);
      // Use the same credit test on both sides as on the shared timeline.
      const partners = new Map();
      for (const t of performances) {
        const players = t.performers.filter(p => p.credits.some(sharedPerformance));
        if (!players.some(p => p.id === id)) continue;
        for (const p of players)
          if (p.id !== id && get(p.id)?.type === "person") add(partners,p.id,t);
      }
      const collaboratorIds = [...partners.keys()];
      const collaborators = collaboratorIds
        .map((pid) => {
          const shared = partners.get(pid);
          return {
            ...get(pid),
            roles: ["performed together"],
            sharedCount: shared.length,
            recordings: shared,
            albums: unique(
              shared.flatMap((t) => t.albums.map((a) => a.id)),
            ).map(albumCard),
            evidence: unique(shared.flatMap((t) => t.evidence)),
          };
        })
        .sort((a, b) => b.sharedCount - a.sharedCount || alpha(a, b));
      // Ensembles expose actual track personnel, while membership stays independently sourced.
      const ensemblePerformances = recordings.filter(
        (t) => performed.has(t.id) || credited.has(t.id),
      );
      if (e.type === "ensemble")
        for (const p of cards(
          ensemblePerformances.flatMap((t) => t.performers.map((p) => p.id)),
        ).filter((p) => p.type === "person")) {
          const shared = ensemblePerformances.filter((t) =>
            t.performers.some((a) => a.id === p.id),
          );
          collaborators.push({
            ...p,
            roles: ["performer"],
            sharedCount: shared.length,
            recordings: shared,
            albums: unique(
              shared.flatMap((t) => t.albums.map((a) => a.id)),
            ).map(albumCard),
          });
        }
      if (e.type === "person") {
        const releasePeers = cards(unique(direct.filter(r => musicalCredit(r) &&
          ["release", "release_group"].includes(get(r.object)?.type))
          .flatMap(r => inc(r.object).filter(musicalCredit).map(r => r.subject))))
          .filter(p => p.id !== id && p.type === "person");
        for (const peer of releasePeers) {
          const sharedReleases = groupSharedReleases(sharedReleaseCredits([id,peer.id], options));
          if (!sharedReleases.length) continue;
          const row = collaborators.find(c => c.id === peer.id);
          if (row) row.sharedReleases = sharedReleases;
          else collaborators.push({ ...peer, recordings: [], sharedCount: 0, albums: [],
            sharedReleases, roles: ["shared release credits"], evidence: unique(sharedReleases.flatMap(r => r.evidence)) });
        }
      }
      const songs = cards(
        unique([
          ...composedWorks.map((w) => w.id),
          ...recordings.flatMap((t) => t.works.map((w) => w.id)),
        ]),
      )
        .map((w) => ({
          ...w,
          interpretationCount: inc(w.id, "performance_of").length,
          roles: unique(
            inc(w.id)
              .filter((r) => r.subject === id && writerRoles.has(r.predicate))
              .map((r) => r.predicate),
          ),
        }))
        .sort(alpha);
      const scopeIds = new Set([
        id,
        ...recordings.map((t) => t.id),
        ...albums.flatMap((a) => releaseIds(a.id)),
        ...songs.map((w) => w.id),
      ]);
      const findings = (archive.findings || []).filter(
        (f) => f.artist === id || scopeIds.has(f.asset),
      );
      return {
        ...e,
        entity: e,
        kind: e.type,
        projects,
        members: e.type === "ensemble" ? projects : [],
        albums,
        songs,
        collaborators,
        performances,
        compositions,
        writings,
        productions,
        productionConnections: [...productionConnections(id, options), ...producersFor(id, options)],
        recordings,
        credits,
        findings,
        bands: cards(
          unique([
            ...projects.filter((p) => p.type === "ensemble").map((p) => p.id),
            ...recordings.flatMap((t) => t.bands.map((b) => b.id)),
          ]),
        ),
        roles: unique(credits.map((r) => r.predicate)),
      };
    }
    // This is deliberately separate from titleKey. Flexible typed searches
    // must never merge works or turn title similarity into a credit.
    const fold = text => String(text || "").normalize("NFKD").toLowerCase()
      .replace(/\p{M}/gu, "").replace(/['’‘]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    // A composer's writing date cannot be inferred from a recording.
    // Include only explicitly identified originals and references in the
    // work's date search, keeping the year attached to its recorded source.
    const sourceTracks = new Map();
    function datedSource(id) {
      if (!sourceTracks.has(id)) {
        const tracks = [...compositionGroup([id]).keys()].flatMap(work => inc(work,"performance_of")
          .filter(r => ["original_artist","reference_performance"].includes(r.detail?.version_role)
            && sourced(r) && relationMatchStatus(r) === "documented")
          .map(r => ({track:track(r.subject),original:r.detail.version_role === "original_artist"})))
          .filter(t => t.track?.date)
          .sort((a,b) => Number(b.original)-Number(a.original) || dateOrder(a.track,b.track));
        sourceTracks.set(id,tracks[0] || null);
      }
      return sourceTracks.get(id);
    }
    const lookup = new Map();
    function searchFields(e) {
      if (lookup.has(e.id)) return lookup.get(e.id);
      const release = ["release_group", "release"].includes(e.type);
      const aliases = (release ? cards(releaseIds(e.id)) : [e]).flatMap(item =>
        Array.isArray(item.attributes?.aliases) ? item.attributes.aliases.filter(a => typeof a === "string").map(fold) : []);
      const title = fold(e.name);
      const names = new Set();
      const addCredits = id => {
        for (const r of inc(id)) {
          if (artistRoles.has(r.predicate) || performerRoles.has(r.predicate) ||
              writerRoles.has(r.predicate) || producerRoles.has(r.predicate))
            names.add(get(r.subject)?.name);
        }
      };
      if (release) for (const artist of billedArtists(e.id)) names.add(artist.name);
      if (e.type === "recording" || e.type === "composition") addCredits(e.id);
      if (e.type === "recording") {
        for (const r of out(e.id, "performance_of")) addCredits(r.object);
        for (const r of inc(e.id, "has_track")) names.add(get(r.subject)?.name);
      }
      const documented = e.type === "recording" && out(e.id,"performance_of").some(r => relationMatchStatus(r) === "documented");
      // The year filter and free-text search share a date set. A recording
      // inherits only its own placements, never the dates of sibling editions.
      const recording = e.type === "recording" ? track(e.id) : null;
      const source = e.type === "composition" && datedSource(e.id)?.track;
      const dates = source ? [e.date,source.date,source.releaseDate] : recording ? [
          recording.date, ...recording.sessionDates, recording.dateEnd,
          ...recording.releases.filter(official).map(r => r.date),
          !recording.releases.some(r => r.date) ? recording.releaseDate : null,
        ] :
        release && e.id === familyOf(e.id) ? [
          albumCard(e.id)?.date, e.attributes?.original_release_year,
          ...cards(releaseIds(e.id)).filter(official).map(r => r.date),
        ] : [e.date];
      const years = unique(dates.map(date => /^\d{4}/.exec(date)?.[0]));
      const fields = { title, aliases, documented, years, text: fold([title, ...aliases, e.description, ...dates, ...names].join(" ")) };
      lookup.set(e.id, fields);
      return fields;
    }
    // Keep catalog search exhaustive. The quick finder uses the same ranks,
    // with archive-only issues left to an explicit catalog lookup.
    const searchRanks = new Map();
    function searchPriority(e) {
      if (searchRanks.has(e.id)) return searchRanks.get(e.id);
      let value = {person: 6, ensemble: 6, composition: 5, release_group: 4, release: 4}[e.type] || 0;
      if (e.type === "recording") {
        const c = recordingContext(e.id);
        value = 3 - priority(c) + Number(searchFields(e).documented) / 4;
      } else if (e.type === "composition" && !inc(e.id, "performance_of").length &&
        ![...compositionGroup([e.id]).keys()].some(key => inc(key,"performance_of").length)) value = -1;
      searchRanks.set(e.id, value);
      return value;
    }
    function searchMatchRank(e, q, words) {
      const {title, aliases} = searchFields(e);
      const priority = searchPriority(e);
      if (title === q) return 50 + priority;
      if (aliases.includes(q)) return 40 + priority;
      if (e.type === "composition" && priority < 0) return priority;
      return (title.startsWith(q) ? 30 : title.includes(q) ? 20 :
        words.some(w => title.includes(w)) ? 10 : 0) + priority;
    }
    function searchRanker(query) {
      const q = fold(query), words = q.split(" ");
      return (a,b) => searchMatchRank(b,q,words) - searchMatchRank(a,q,words);
    }
    function search(query = "", options = {}) {
      const q = fold(query);
      // A symbol-only title (e.g. ★) would otherwise match the entire catalog.
      const literal = !q && String(query || "").trim();
      const words = q.split(" ");
      const seenCompositions = new Set();
      const byMatch = searchRanker(query);
      const types = options.types || [
        "person",
        "ensemble",
        "release_group",
        "release",
        "composition",
        "recording",
        "playlist",
      ];
      return [...entities.values()]
        .filter(
          (e) =>
            allowed(e) &&
            types.includes(e.type) &&
            !(e.type === "release" && familyOf(e.id) !== e.id) &&
            (literal ? e.name.includes(literal) : !q || words.every(w => searchFields(e).text.includes(w))),
        )
        .sort(
          (a, b) =>
            (q && byMatch(a,b)) || alpha(a, b),
        ).filter(e => {
          if (e.type !== "composition") return true;
          const key = [...compositionGroup([e.id]).keys()].sort().join("|");
          if (seenCompositions.has(key)) return false;
          seenCompositions.add(key);
          return true;
        });
    }
    return {
      archive,
      entity: get,
      entities,
      relations,
      search,
      matchesYear: (value, year) => {
        const entity = get(typeof value === "string" ? value : value?.id);
        return !!entity && searchFields(entity).years.includes(String(year));
      },
      matchesQuery: (e, query, extra) => {
        const text = searchFields(e).text + " " + fold(extra);
        return fold(query).split(" ").every(w => text.includes(w));
      },
      focus,
      album,
      albumCard,
      releaseForRecording,
      track,
      song,
      songForRecording,
      songTitle,
      compositionIds: id => [...compositionGroup([id]).keys()].sort(),
      pair,
      documented,
      documentedPerformance,
      documentedAlbumArtist,
      performanceParts,
      playedTogether,
      groupSharedReleases,
      groupListings, versionGroups, versionKey, variantLabel,
      recordingContext, discoveryGroups, discoverySections, versionSummary, extraLabel, datedSource, searchRanker,
      familyOf,
      albumPersonnel,
      performanceTiers,
      billing,
      billedArtists,
      memberCredit: (person, band) => {
        const rows = out(person, "member_of").filter(r => r.object === band);
        return rows.find(r => r.detail?.membership_kind === "official") || rows[0];
      },
      releaseType,
      releaseLabel,
      isArtistAlbum,
      releaseMatches,
      releaseTypes,
      isDiscoverable: (value) => allowed(releaseEntity(value)),
      albums: familyIds.filter((id) => allowed(get(id))).map(albumCard),
      artists: [...entities.values()]
        .filter((e) => ["person", "ensemble"].includes(e.type))
        .sort(alpha),
    };
  }
  root.createFocusIndex = createFocusIndex;
  if (typeof module !== "undefined" && module.exports)
    module.exports = { createFocusIndex };
})(typeof window !== "undefined" ? window : globalThis);
