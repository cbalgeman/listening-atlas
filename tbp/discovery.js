/* Credit-based listening paths. No provider requests or persistent history. */
(function (root) {
  "use strict";
  const excluded = new Set(["playlist", "compilation", "broadcast", "bootleg"]);
  // Match the reviewed recording exceptions in focus-ui's version comparison.
  const originals = new Set(["primary:vast:recording:9", "recording:apple-1440820524"]);
  const title = name => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const playable = source => source?.match === "track" && !source.editionMatch && source.streamable !== false;
  const audioKey = source => source?.providerId && source.provider + "/" + source.providerId;
  function hash(value) {
    let h = 2166136261;
    for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  function create(index, resolver, atlas) {
    const members = new Map(atlas.members.map(m => [m.id, m.name]));
    const profiles = new Map();
    // A placement-only credit (e.g. Kerosene II) can exclude a repeat
    // writer, but cannot establish a composer for every edition.
    const placementWriters = new Map(), memberRecordings = new Set();
    for (const rel of index.relations) {
      if (members.has(rel.subject) && index.entity(rel.object)?.type === "recording")
        memberRecordings.add(rel.object);
      if (rel.predicate !== "has_track" || !rel.detail?.placement_writers?.length) continue;
      if (!placementWriters.has(rel.object)) placementWriters.set(rel.object, new Set());
      for (const person of rel.detail.placement_writers) placementWriters.get(rel.object).add(person);
    }
    function profile(id) {
      if (profiles.has(id)) return profiles.get(id);
      const track = index.track(id);
      if (!track) return null;
      const album = track.representativeAlbum;
      const source = resolver(id);
      const context = index.recordingContext(track);
      const row = {
        track, album, key: title(track.name), listing:index.versionKey?.(id) || id,
        audio: audioKey(source),
        exact: album && !context.bootleg && index.isDiscoverable(album) && !excluded.has(album.releaseType)
          && playable(source),
        band: context.band,
        players: context.members.map(p => p.id),
        composers: track.writers.filter(p => members.has(p.id) && p.roles.includes("composer")).map(p => p.id),
      };
      profiles.set(id, row);
      return row;
    }

    // Delay catalog work until a track is opened. Only member performances
    // can be credit destinations. Other artists enter via documented works.
    let performances;
    function pool() {
      if (!performances) {
        performances = [];
        for (const id of memberRecordings) {
          if (!index.track(id)?.performers.some(p => members.has(p.id))) continue;
          const row = profile(id);
          if (row.exact && row.album.isArtistAlbum && index.billedArtists(row.album.id).length)
            performances.push(row);
        }
      }
      return performances;
    }

    // Choose for the whole roster, independently of the order people visit
    // artist pages. Never trade a stronger writing/billing credit for variety.
    let starts;
    function starters(member) {
      if (!members.has(member)) return [];
      if (starts) return starts.get(member);
      const ids = [...members.keys()].sort();
      starts = new Map(ids.map(id => [id, []]));
      for (const band of [true, false]) {
        const choices = new Map();
        for (const id of ids) {
          const rows = pool().filter(row => row.band === band && row.players.includes(id))
            .map(row => ({
              row,
              score: 2 * Number(row.composers.includes(id)) +
                Number(row.album.primaryArtists.some(p => p.id === id)),
              tie: hash(id + "|" + row.track.id),
            }))
            .sort((a,b) => b.score - a.score || a.tie - b.tie ||
              a.row.track.id.localeCompare(b.row.track.id));
          const albums = new Map();
          for (const {row, score} of rows) {
            if (score !== rows[0].score) break;
            if (!albums.has(row.album.id)) albums.set(row.album.id, row);
          }
          choices.set(id, albums);
        }
        // Reassign an equally good pick if it frees a project for someone
        // with fewer choices. Two sole composer credits can share an album.
        const owner = new Map(), picks = new Map();
        function assign(id, seen) {
          for (const [album, row] of choices.get(id)) {
            if (seen.has(album)) continue;
            seen.add(album);
            if (owner.has(album) && !assign(owner.get(album), seen)) continue;
            owner.set(album, id);
            picks.set(id, row);
            return true;
          }
          return false;
        }
        for (const id of ids) assign(id, new Set());
        for (const id of ids) {
          const row = picks.get(id) || choices.get(id).values().next().value;
          if (row) starts.get(id).push({
            track: row.track, band, composer: row.composers.includes(id),
          });
        }
      }
      return starts.get(member);
    }

    // Query each documented work separately. Seeding with the recording
    // would promote even inferred work links to documented seed status.
    function versions(row) {
      if (row.versions) return row.versions;
      const matches = new Map();
      for (const work of row.track.works) {
        if (work.matchStatus !== "documented") continue;
        for (const version of index.song(work.id).interpretations) {
          if (version.id !== row.track.id && version.workMatch?.matchStatus === "documented")
            matches.set(version.id, version.workMatch);
        }
      }
      return row.versions = matches;
    }
    function versionLabel(start, row, match) {
      return match.originalArtist
        ? originals.has(row.track.id) ? "Original recording" : "Original artist"
        : match.referencePerformance ? "Reference performance"
        : row.band && !start.band ? "The Bad Plus version" : "Another version";
    }
    function candidate(id, row, reason, label, person, priority) {
      return { row, reason, label, member: person, priority,
        tie: hash([id, row.track.id, person, reason].join("|")) };
    }
    function versionPriority(start, row, match) {
      // From a band performance, keep the source comparison prominent.
      // From elsewhere, lead back through the band or a member's project.
      if (!start.band && (row.band || row.players.length)) return 0;
      if (match.originalArtist) return start.band ? 0 : 1;
      if (match.referencePerformance || row.band || row.players.length) return start.band ? 1 : 2;
      // An incidental version should never displace a credited path, even
      // when that path repeats a reason, a recent album and a musician.
      return 170;
    }

    function suggest(id, { recent = [], member, offset = 0, comparing = false } = {}) {
      const start = profile(id);
      if (!start) return [];
      const heard = new Set([id, ...recent].map(key => index.versionKey?.(key) || key));
      const recentRows = recent.map(profile).filter(Boolean);
      const albums = new Set(recentRows.map(row => row.album?.id));
      const audio = new Set([start, ...recentRows].map(row => row.audio).filter(Boolean));
      const available = row => row?.exact && !heard.has(row.listing)
        && row.album.id !== start.album?.id && !audio.has(row.audio);
      const candidates = [];
      function add(row, reason, label, person, priority) {
        candidates.push(candidate(id, row, reason, label, person, priority));
      }

      const works = new Set(start.track.works.flatMap(work => index.compositionIds(work.id)));
      for (const [key, match] of versions(start)) {
        const row = profile(key);
        if (available(row)) add(row, "version", versionLabel(start, row, match),
          undefined, versionPriority(start, row, match));
      }

      const fallback = !start.players.length;
      const links = fallback ? start.composers : start.players;
      if (links.length) for (const row of pool()) {
        if (!available(row) || row.key === start.key || row.track.works.some(w => works.has(w.id))) continue;
        const shared = links.filter(p => row.players.includes(p));
        for (const person of shared) {
          const name = members.get(person);
          if (!row.band) {
            add(row, "performer", fallback ? "This track’s composer plays here · " + name
              : "Follow " + name, person, 5 - Math.min(2, shared.length - 1) * 0.045);
          } else if (!start.band) {
            add(row, "band", fallback ? "This track’s composer with The Bad Plus · " + name
              : name + " with The Bad Plus", person, 2);
          } else if (row.composers.includes(person) && (fallback || (!start.track.writers.some(p => p.id === person) && !placementWriters.get(id)?.has(person)))) {
            add(row, "composer", fallback ? "Also written by " + name : "Written by " + name, person, 5);
          }
        }
      }

      // The comparison already lists every version, so keep the next choices
      // focused on different music. On an original with no other credited
      // links the comparison itself remains the path back into the band.
      if (comparing) {
        for (let i = candidates.length - 1; i >= 0; i--)
          if (candidates[i].reason === "version") candidates.splice(i, 1);
      } else if (!candidates.length && recent.length && !start.band) {
        // Leave an explicit route back from a one-off source artist.
        return suggest(id, { member, offset }).filter(c => c.reason === "version");
      }
      return choose(start, candidates, albums, member, offset);
    }
    function choose(start, candidates, albums, member, offset) {
      // Choose one page at a time so More never repeats an earlier selection.
      // Reserve a return to the band, then vary the reasons and the players.
      const used = new Set(), played = new Set();
      for (let page = 0; ; page++) {
        const picks = [], reasons = new Set(), people = new Set(), releases = new Set(), titles = new Set();
        while (picks.length < 3) {
          let best, oldest = Infinity, score = Infinity;
          for (const c of candidates) {
            const row = c.row;
            if (used.has(row.listing) || played.has(row.audio) || row.audioKeys?.some(k => played.has(k)) || releases.has(row.album.id)
              || (c.reason !== "version" && titles.has(row.key))) continue;
            const heardAt = c.heardAt ?? 0;
            if (heardAt > oldest) continue;
            const rank = (!start.band && !picks.length && row.band ? -200 : 0)
              + (reasons.has(c.reason) ? 100 : 0) + (albums.has(row.album.id) ? 40 : 0)
              + (people.has(c.member) ? 10 : 0) - (member && member === c.member ? 8 : 0)
              + c.priority + c.tie / 4294967296;
            if (heardAt < oldest || rank < score) {
              best = c;
              oldest = heardAt;
              score = rank;
            }
          }
          if (!best) break;
          const { row, reason, label, member: person } = best;
          used.add(row.listing);
          if (row.audio) played.add(row.audio);
          for (const key of row.audioKeys || []) played.add(key);
          releases.add(row.album.id);
          titles.add(row.key);
          reasons.add(reason);
          if (person) people.add(person);
          picks.push({ track: row.track, reason, label, ...(person ? { member: person } : {}) });
        }
        if (!picks.length || page >= offset) return picks;
      }
    }
    // Keep the recording and writing sides of a connection separate. A
    // writer inherited through a tentative work match is not a safe link.
    let evidence;
    const supported = credit => credit.evidence?.some(id => evidence.has(id));
    function describe(row) {
      if (!row || row.people) return row;
      if (!evidence) {
        const accepted = new Set(["source_reported", "agent_source_review", "corroborated"]);
        evidence = new Set((index.archive.evidence || []).filter(e => accepted.has(e.status)).map(e => e.id));
      }
      const t = row.track;
      const targets = new Set([t.id, ...t.works.filter(w => w.matchStatus === "documented").map(w => w.id)]);
      row.compositionCredits = new Set();
      function people(credits, writing) {
        return credits.filter(p => {
          if (p.type !== "person") return false;
          if (!writing) return p.credits.some(c => c.object === t.id && index.documentedPerformance(c));
          const verified = p.credits.filter(c => targets.has(c.object) && supported(c));
          if (verified.some(c => c.predicate === "composer")) row.compositionCredits.add(p.id);
          return row.compositionCredits.has(p.id) || verified.some(c => c.predicate === "writer");
        }).map(p => p.id);
      }
      row.performers = people(t.performers, false);
      row.writers = people(t.writers, true);
      row.people = [...new Set([...row.performers, ...row.writers])];
      const choices = (resolver.choices?.(t.id) || [resolver(t.id)]).filter(playable);
      row.audioKeys = choices.map(audioKey).filter(Boolean);
      row.preview = choices.some(s => s.provider === "apple" && s.previewUrl);
      row.original = t.works.some(w => w.matchStatus === "documented" && (w.originalArtist || w.referencePerformance));
      return row;
    }
    function connection(aId, bId) {
      if (aId === bId) return null;
      const a = describe(profile(aId)), b = describe(profile(bId));
      if (!a || !b) return null;
      const players = a.performers.filter(p => b.performers.includes(p)).map(index.entity);
      const composers = a.people.filter(p => b.people.includes(p) &&
        (a.writers.includes(p) || b.writers.includes(p))).map(index.entity);
      const version = versions(a).has(bId);
      if (!players.length && !composers.length && !version) return null;
      // Keep the documented roles with the connection. A work credit on
      // one side never establishes a performance (or a writer) on the other.
      const writing = composers.map(person => ({
        person, onA:a.writers.includes(person.id), onB:b.writers.includes(person.id)
      }));
      return { players, composers, version, writing };
    }

    // Build only on first use. The inverted index keeps each step local to
    // the credited people and works, even for a listener far from the band.
    let catalog;
    const byPerson = new Map();
    function* neighbors(start) {
      const seen = new Set();
      const matches = versions(start);
      function usable(row) {
        if (!row || seen.has(row) || row === start || row.album.id === start.album?.id
          || row.audioKeys.some(key => start.audioKeys.includes(key))) return false;
        seen.add(row);
        return true;
      }
      for (const id of matches.keys()) {
        const row = catalog.get(id);
        if (usable(row)) yield row;
      }
      for (const person of start.people) {
        for (const row of byPerson.get(person) || []) {
          if (row.key !== start.key && usable(row)) yield row;
        }
      }
    }
    function buildCatalog() {
      if (catalog) return;
      catalog = new Map();
      const rows = [];
      for (const id of resolver.trackIds?.() || index.entities.keys()) {
        if (index.entity(id)?.type !== "recording") continue;
        const row = profile(id);
        if (!row.exact) continue;
        describe(row);
        if (!row.people.length && !row.track.works.length) continue;
        if (!row.original && !index.billedArtists(row.album.id).length) continue;
        rows.push(row);
      }
      // Several editions can resolve to one provider track. Keep the
      // best-documented listing, without transferring credits between them.
      const audio = new Set();
      for (const row of rows.sort((a,b) => b.performers.length - a.performers.length ||
        b.people.length - a.people.length || a.track.id.localeCompare(b.track.id))) {
        if (row.audioKeys.some(key => audio.has(key))) continue;
        for (const key of row.audioKeys) audio.add(key);
        catalog.set(row.track.id, row);
        for (const person of row.people) {
          if (!byPerson.has(person)) byPerson.set(person, []);
          byPerson.get(person).push(row);
        }
      }
      // Relationships are symmetric. A single exit guarantees a way back
      // even when an isolated original is the only other recording.
      for (const row of catalog.values()) {
        row.connected = !neighbors(row).next().done;
      }
    }

    function history(recent) {
      const albums = new Set(), audio = new Map(), listings = new Map();
      // Recent is oldest first. Later occurrences replace the earlier ones,
      // including when two editions point to the same provider recording.
      recent.forEach((id, i) => {
        const row = describe(profile(id));
        if (!row) return;
        albums.add(row.album?.id);
        listings.set(row.listing, i + 1);
        for (const key of row.audioKeys) audio.set(key, i + 1);
      });
      return {
        albums,
        heardAt: row => Math.max(listings.get(row.listing) || 0,
          ...row.audioKeys.map(key => audio.get(key) || 0)),
      };
    }
    // Name one documented role per recording. A person's merged instrument
    // list may also include tentative credits, or qualifiers such as "guest".
    function roles(track, person) {
      const player = track.performers.find(p => p.id === person);
      return index.performanceParts((player?.credits || []).filter(c =>
        c.object === track.id && supported(c) && c.detail?.role_basis !== "review"));
    }
    function credit(row, person) {
      const playing = row.performers.includes(person);
      const parts = playing ? [...new Set(roles(row.track, person))] : [];
      const part = playing ? parts[0] || "performer" : "";
      const writing = row.writers.includes(person) ? (row.compositionCredits.has(person) ? "composer" : "writer") : "";
      // The display credit belongs to this recording, regardless of which
      // role made it a good suggestion or what is playing in the dock.
      return {person:index.entity(person), part, parts, writing,
        role:[part, writing && "writer"].filter(Boolean).join(" · "),
        displayRole:[part, writing].filter(Boolean).join(" · ")};
    }
    function recordingCredits(id) {
      const row = describe(profile(id));
      if (!row) return [];
      return row.people.map(person => credit(row, person));
    }
    // Ranking has one lead per suggestion. The two track rosters can share
    // several players, regardless of which musician led us to the track.
    function sharedPerformers(fromId, toId) {
      const a = describe(profile(fromId)), b = describe(profile(toId));
      if (!a || !b || fromId === toId) return [];
      return a.performers.filter(id => b.performers.includes(id)).map(id => credit(b,id));
    }
    function explain(start, { track, reason, member, label }) {
      if (reason === "version") {
        if (label === "Original artist") return "The same piece by the original artist";
        return (label === "Another version" ? "Another recording" : label) + " of the same piece";
      }
      const name = index.entity(member).name + " · ";
      const a = roles(start.track, member), b = roles(track, member);
      const wrote = start.writers.includes(member);
      const title = "“" + start.track.name + "”";
      // Name the starting piece when the musician changes roles, including
      // where the selection being explored differs from the player.
      const path = (from, to) => {
        const full = name + from + " on " + title + " → " + to;
        return full.length <= 80 ? full : name + from + " here → " + to;
      };
      if (reason === "composer") {
        if (wrote && profile(track.id).writers.includes(member)) return name + "writer on both";
        if (wrote) return path("writer", b[0] || "performer");
        return path(a[0] || "performer", "writer");
      }
      const shared = a.find(role => b.includes(role));
      if (!shared && (a.length || b.length)) return path(a[0] || "performer", b[0] || "performer");
      const playing = shared ? shared + " on both" : "performs on both";
      const full = name + "wrote " + title + " · " + playing;
      return wrote && full.length <= 80 ? full : name + playing;
    }
    function journey(id, { recent = [], member, offset = 0, comparing = false, exclude = [] } = {}) {
      const start = describe(profile(id));
      if (!start) return [];
      buildCatalog();
      const { albums, heardAt } = history(recent);
      const blocked = exclude.length ? history(exclude).heardAt : null;
      const candidates = [];
      for (const row of neighbors(start)) {
        if (!row.connected || row.listing === start.listing || blocked?.(row)) continue;
        const match = versions(start).get(row.track.id);
        if (match) {
          candidates.push(candidate(id, row, "version", versionLabel(start, row, match),
            undefined, versionPriority(start, row, match)));
          continue;
        }
        for (const person of start.people) {
          if (!row.people.includes(person)) continue;
          const name = index.entity(person).name;
          const priority = (members.has(person) ? 0 : 3) + (row.preview ? 0 : 1);
          const playsBoth = start.performers.includes(person) && row.performers.includes(person);
          if (playsBoth) {
            const back = !start.band && row.band;
            candidates.push(candidate(id, row, back ? "band" : "performer",
              back ? name + " with The Bad Plus" : "Follow " + name, person,
              priority + (row.band && start.band ? 5 : 2)));
          }
          const wroteA = start.writers.includes(person), wroteB = row.writers.includes(person);
          if (wroteB || (wroteA && !playsBoth)) {
            const label = wroteA && wroteB ? "Writing credit on both · " + name
              : wroteB ? "Written by " + name : "From writer to performer · " + name;
            candidates.push(candidate(id, row, "composer", label, person, priority + 3));
          }
        }
      }
      // On a comparison screen versions are already in view. Keep a return
      // to the tune available when that is the recording's only connection.
      const options = comparing && candidates.some(c => c.reason !== "version")
        ? candidates.filter(c => c.reason !== "version") : candidates;
      return choose(start, options.map(c => ({ ...c, heardAt:heardAt(c.row) })), albums, member, offset)
        .map(c => ({ ...c, explanation: explain(start, c),
          ...(c.member ? {destinationCredit:credit(describe(profile(c.track.id)), c.member)} : {}) }));
    }

    return { suggest, starters, connection, journey, recordingCredits, sharedPerformers };
  }

  root.AtlasDiscovery = { create };
  if (typeof module !== "undefined" && module.exports) module.exports = root.AtlasDiscovery;
})(typeof window !== "undefined" ? window : globalThis);
