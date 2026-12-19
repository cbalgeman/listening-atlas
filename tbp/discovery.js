/* Credit-based listening paths. No provider requests or persistent history. */
(function (root) {
  "use strict";
  const excluded = new Set(["playlist", "compilation", "broadcast", "bootleg"]);
  // Match the reviewed recording exceptions in focus-ui's version comparison.
  const originals = new Set(["primary:vast:recording:9", "recording:apple-1440820524"]);
  const title = name => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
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
      const row = {
        track, album, key: title(track.name),
        audio: source?.providerId && source.provider + "/" + source.providerId,
        exact: album && index.isDiscoverable(album) && !excluded.has(album.releaseType)
          && source?.match === "track" && !source.editionMatch && source.streamable !== false,
        band: track.bands.some(b => b.id === atlas.band),
        players: track.performers.filter(p => members.has(p.id)).map(p => p.id),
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

    function suggest(id, { recent = [], member, offset = 0, comparing = false } = {}) {
      const start = profile(id);
      if (!start) return [];
      const heard = new Set([id, ...recent]);
      const recentRows = recent.map(profile).filter(Boolean);
      const albums = new Set(recentRows.map(row => row.album?.id));
      const audio = new Set([start, ...recentRows].map(row => row.audio).filter(Boolean));
      const available = row => row?.exact && !heard.has(row.track.id)
        && row.album.id !== start.album?.id && !audio.has(row.audio);
      const candidates = [];
      function add(row, reason, label, person, priority) {
        candidates.push({ row, reason, label, member: person, priority,
          tie: hash([id, row.track.id, person, reason].join("|")) });
      }

      // Query each documented seed separately. Starting from the recording
      // would give even its inferred work links a documented seed status.
      const works = new Set();
      for (const work of start.track.works) {
        for (const key of index.compositionIds(work.id)) works.add(key);
        if (work.matchStatus !== "documented") continue;
        for (const version of index.song(work.id).interpretations) {
          const match = version.workMatch;
          if (match?.matchStatus !== "documented") continue;
          const row = profile(version.id);
          if (!available(row)) continue;
          const label = match.originalArtist
            ? originals.has(version.id) ? "Original recording" : "Original artist"
            : match.referencePerformance ? "Reference performance"
            : row.band && !start.band ? "The Bad Plus version" : "Another version";
          add(row, "version", label, undefined, !start.band && row.band ? 0 : match.originalArtist ? 1 : 2);
        }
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
      // Choose one page at a time so More never repeats an earlier selection.
      // Reserve a return to the band, then vary the reasons and the players.
      const used = new Set(), played = new Set();
      for (let page = 0; ; page++) {
        const picks = [], reasons = new Set(), people = new Set(), releases = new Set(), titles = new Set();
        while (picks.length < 3) {
          let best, score = Infinity;
          for (const c of candidates) {
            const row = c.row;
            if (used.has(row.track.id) || played.has(row.audio) || releases.has(row.album.id)
              || (c.reason !== "version" && titles.has(row.key))) continue;
            const rank = (!start.band && !picks.length && row.band ? -200 : 0)
              + (reasons.has(c.reason) ? 100 : 0) + (albums.has(row.album.id) ? 40 : 0)
              + (people.has(c.member) ? 10 : 0) - (member && member === c.member ? 8 : 0)
              + c.priority + c.tie / 4294967296;
            if (rank < score) { best = c; score = rank; }
          }
          if (!best) break;
          const { row, reason, label, member: person } = best;
          used.add(row.track.id);
          if (row.audio) played.add(row.audio);
          releases.add(row.album.id);
          titles.add(row.key);
          reasons.add(reason);
          if (person) people.add(person);
          picks.push({ track: row.track, reason, label, ...(person ? { member: person } : {}) });
        }
        if (!picks.length || page >= offset) return picks;
      }
    }
    return { suggest, starters };
  }

  root.AtlasDiscovery = { create };
  if (typeof module !== "undefined" && module.exports) module.exports = root.AtlasDiscovery;
})(typeof window !== "undefined" ? window : globalThis);
