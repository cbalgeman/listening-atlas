/* The listener's last Play gesture chooses the program. Keep IDs, never page nodes. */
(function(root) {
  "use strict";
  const exact = s => s?.match === "track" && !s.editionMatch && s.streamable !== false;
  const reasons = {album:"On this album",together:"Played together",saved:"Listen later",pair:"Other side of this pair",versions:"Another version"};
  function context(trigger) {
    const within = s => trigger?.closest?.(s);
    const ids = (node, selector, attr) => Array.from(node.querySelectorAll(selector), el=>el.dataset[attr]).filter(Boolean);
    if (within("[data-version-listen]")) {
      // A single-performance song page still offers a path through a credit.
      const picker = within(".av-picker");
      const tabs = picker && Array.from(picker.querySelectorAll("[data-av-select]"));
      const solo = tabs && new Set(tabs.map(b => b?.dataset?.avPrimary || b?.dataset?.avSelect || b)).size < 2;
      return {kind:solo ? "connection" : "versions"};
    }
    const shared = within(".tg-results");
    if (shared) return {kind:"together", ids:ids(shared, ".tg-songs [data-music-listen]:is(.la-play,.tg-edition)", "musicListen")};
    const album = within(".mf-tracklist");
    if (album && within(".la-actions") && !within("[data-suggestion]"))
      return {kind:"album", ids:ids(album, ".la-album-row[data-track]", "track")};
    const saved = within("#saved-list");
    if (saved) return {kind:"saved", ids:ids(saved, ".la-play[data-music-listen]", "musicListen")};
    if (within("[data-aj-side]")) {
      const pair = within(".aj-pair, .aj-stage");
      if (pair) {
        const pairIds = ids(pair, "[data-aj-side]", "recording");
        if (pairIds.length === 2) return {kind:"pair", ids:pairIds};
      }
    }
    return {kind:"connection"};
  }
  // Deduplicate across editions even if a different service is preferred later.
  function create(index, engine, player) {
    let program, heard, played;
    function reset() {
      program = null;
      heard = new Set();
      played = new Set();
    }
    reset();
    const keys = id => [
      "listing/" + (index.versionKey?.(id) || id),
      ...player.choices(id).filter(exact).map(s=>s.provider+"/"+s.providerId)
    ];
    const contextFor = id => index.recordingContext?.(index.track(id));
    // Use only the active timeline. Preserve its order, never wrap, and
    // allow an explicitly filtered set of outside performances to stand alone.
    function remainingVersions(id, versions) {
      if (!versions || versions.index < 0 || versions.ids[versions.index] !== id) return [];
      const featured = new Set(versions.ids.filter(key => {
        const c = contextFor(key);
        return c && !c.bootleg && (c.band || c.members.length || c.original || c.reference);
      }));
      const rest = versions.ids.slice(versions.index + 1);
      return featured.size ? rest.filter(key => featured.has(key)) : rest;
    }
    function select(id, origin) {
      if (!id || origin) reset();
      if (!id) return;
      if (origin) {
        program = origin;
        if (origin.ids) {
          const i = origin.ids.indexOf(id);
          program = {kind:origin.kind, anchor:id, ids:i < 0 ? [] : origin.ids.slice(i+1)};
        }
      }
      heard.add(id);
      for (const key of keys(id)) played.add(key);
    }
    function next(id, versions) {
      if (!id || !program || !heard.has(id)) return;
      const available = t => t && !heard.has(t) && !contextFor(t)?.bootleg &&
        exact(player.resolve(t)) && !keys(t).some(k=>played.has(k));
      const kind = program.kind;
      let ids = program.ids;
      if (kind === "versions") ids = remainingVersions(id, versions);
      if (ids) {
        const target = ids.find(available);
        if (!target) return;
        const track = index.track(target);
        const album = index.releaseForRecording?.(track) || track.representativeAlbum;
        const reason = reasons[kind];
        const label = kind === "versions" && album ? album.name + (album.date ? " · "+album.date.slice(0,4) : "") : track.name;
        return {id:target, label, reason, kind};
      }
      // Follow one documented connection at a time. The explicit stop bounds
      // open-ended discovery and avoids cycles when the catalog is exhausted.
      if (heard.size>=12) return;
      const choice = engine.journey(id,{recent:[...heard]}).find(c=>available(c.track.id));
      if (!choice) return;
      const reason = choice.member ? "Via "+index.entity(choice.member).name : choice.label;
      return {id:choice.track.id,label:choice.track.name,reason,kind:"connection"};
    }
    // Snapshot a full-song program without advancing previews or changing the
    // listener's service. Only the caller's exact Apple resolver supplies IDs.
    function appleSequence(id, {mode, versions, resolve}) {
      if (!id || !heard.has(id) || !program || !["continue","follow"].includes(mode)) return [];
      const result = [], seen = new Set(heard), destinations = new Set(played);
      const kind = mode === "follow" ? "connection" : program.kind;
      function append(target, reason) {
        if (!target || (result.length && (seen.has(target) || contextFor(target)?.bootleg))) return false;
        const providerId = resolve(target);
        if (typeof providerId !== "string" || !/^[1-9]\d*$/.test(providerId)) return false;
        const audio = [...keys(target), "apple/"+providerId];
        if (result.length && audio.some(key=>destinations.has(key))) return false;
        const track = index.track(target);
        if (!track) return false;
        seen.add(target);
        for (const key of audio) destinations.add(key);
        result.push({id:target, providerId, label:track.name, reason, kind});
        return true;
      }
      if (!append(id,"Selected recording")) return [];
      if (mode === "continue") {
        let ids = program.ids;
        if (kind === "versions") {
          ids = remainingVersions(id, versions);
        } else if (ids && id !== program.anchor && ids.includes(id)) {
          ids = ids.slice(ids.indexOf(id)+1);
        }
        if (reasons[kind] && ids) for (const target of ids) append(target,reasons[kind]);
        return result;
      }
      while (result.length < 12) {
        const from = result[result.length-1].id;
        // A page can contain only other services. Bound both the search
        // and the walk, including when journey falls back to an old pick.
        let added = false;
        for (let offset=0; offset<4; offset++) {
          const choices = engine.journey(from,{recent:[...seen],offset});
          if (!choices.length) break;
          added = choices.some(c => (c.reason === "version" || c.member) &&
            append(c.track.id,c.explanation || c.label));
          if (added) break;
        }
        if (!added) break;
      }
      return result;
    }
    return {select,next,reset,appleSequence};
  }
  function finished(audio) {
    return audio.ended && !audio.error && !audio.seeking && !audio.loop &&
      Number.isFinite(audio.duration) && audio.duration>0 &&
      Math.abs(audio.duration-audio.currentTime)<0.25;
  }
  root.AtlasQueue = {create,context,finished};
  if (typeof module!=="undefined" && module.exports) module.exports = root.AtlasQueue;
})(typeof window!=="undefined"?window:globalThis);
