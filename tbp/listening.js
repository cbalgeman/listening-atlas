/* Listening controls shared by albums, comparisons and journeys. */
(function (root) {
  "use strict";
  let index, engine, observer, previousPage, lastSelection, pending;
  const audio = root.MusicPlayback, atlas = root.ListeningAtlas;
  // Content blockers sometimes block a file named analytics.js outright.
  const analytics = root.AtlasAnalytics || { track() {}, trackOnce() { return false; } };
  const savedKey = "listening-atlas.tbp.saved.v1";
  const recent = [], pages = new Map(), starts = new Map();
  let saved = new Set(), temporary = false;
  const el = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const isMember = id => atlas.members.some(member => member.id === id);
  const inBand = t => t.bands.some(b => b.id === atlas.band);
  const exact = t => {
    const source = audio.resolve(t.id);
    return source?.match === "track" && !source.editionMatch && source.streamable !== false;
  };
  const destination = t => inBand(t) ? "band" : t.works.some(w => w.originalArtist) ? "original" : "outside";
  const release = t => index.releaseForRecording?.(t) || t.representativeAlbum;
  const label = t => {
    const a = release(t);
    const source = audio.resolve(t.id);
    const band = a && index.billedArtists(index.familyOf(a.id)).find(p => p.type === "ensemble" && p.name === source?.artist);
    const artist = (band && !t.artists.some(p=>p.type === "ensemble") && band.name)
      || t.artists.map(p => p.name).join(" & ") || (a && index.billing(a.id)) || source?.artist;
    return [artist, a?.name === artist ? "" : a?.name, (a?.date || t.date)?.slice(0, 4)].filter(Boolean).join(" · ");
  };
  const mark = '<svg aria-hidden="true" width="17" height="19" viewBox="0 0 20 22"><path d="M4 2h12v17l-6-4-6 4z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  function saveButton(t) {
    return `<button type="button" class="la-save" data-save="${esc(t.id)}" aria-pressed="${saved.has(t.id)}" aria-label="Listen later · ${esc(t.name)}" title="${saved.has(t.id) ? 'Remove from Listen later' : 'Save for later'}">${mark}</button>`;
  }
  function listen(t, text = "") {
    if (!exact(t)) return "";
    const action = audio.listenAction(t.id);
    return `<button class="la-play" type="button" data-music-listen="${esc(t.id)}" data-version-caption="${esc(label(t))}" title="${action.label}" aria-label="${action.description} ${esc(t.name)} · ${esc(label(t))}" aria-controls="music-player"><span aria-hidden="true">${action.icon}</span>${esc(text)}</button>`;
  }
  function connectionLabel({member, explanation, label, destinationCredit}, omitName = false) {
    if (destinationCredit) {
      const {person, displayRole} = destinationCredit;
      if (omitName) return esc(displayRole);
      return (atlas.voiceDot?.(person.id) || "") + esc(person.name + " · " + displayRole);
    }
    return (member && atlas.voiceDot?.(member) || "") + esc(explanation || label);
  }
  function suggestionCredits(choice, from, omitName) {
    const {member, destinationCredit:lead} = choice;
    const others = engine.sharedPerformers(from.id, choice.track.id)
      .filter(c => c.person.id !== lead?.person.id);
    const linked = (id, text) => `<span${id ? ` data-la-credit="${esc(id)}"` : ""}>${text}</span>`;
    const reason = linked(lead?.person.id || member, connectionLabel(choice, omitName && !others.length));
    const extra = others.map(c => linked(c.person.id, connectionLabel({destinationCredit:c})));
    // Make the usual trio visible in full. Keep large ensembles readable.
    const long = extra.length > 3;
    return `<div class="la-why">${reason}${extra.slice(0,3).join("")}${long
      ? `<details><summary>${extra.length-3} more shared performer${extra.length === 4 ? "" : "s"}</summary>${extra.slice(3).join("")}</details>` : ""}</div>`;
  }
  function pairLink(from, t) {
    if (!from || !root.AtlasSharing) return "";
    const hash = root.AtlasSharing.fragment({pair:[from.id,t.id], id:from.id});
    const caption = [from,t].map(track => track.name + " · " + label(track)).join(" and ");
    return `<a class="la-pair" data-view-pair="${esc(t.id)}" href="${esc(hash)}"
      aria-label="View pair · ${esc(caption)}">View pair <span aria-hidden="true">→</span></a>`;
  }
  function tile(choice, i, savedView = false, from, omitName = false) {
    const {track:t, label:why, reason, member} = choice;
    const song = !savedView && index.songForRecording(t.id);
    const open = savedView ? `data-entity="${esc(t.id)}"`
      : `data-mf-open="${esc(song || t.id)}"${song ? ` data-mf-version="${esc(t.id)}"` : ""}`;
    const data = reason ? `data-suggestion="${reason}" data-position="${i + 1}" data-destination="${destination(t)}" data-member="${esc(member)}"` : "";
    const role = from ? suggestionCredits(choice, from, omitName) : why ? `<span class="la-why">${connectionLabel(choice, omitName)}</span>` : "";
    const sentence = from && root.AtlasLiner?.sentence?.(index,t);
    return `<div class="la-choice" ${data}>
      ${from ? "" : role}
      <div class="la-choice-row">
        <button type="button" class="la-title" ${open}>
          ${artwork(t.id,"la-art")}<span><strong>${esc(t.name)}&nbsp;<span aria-hidden="true">↗</span></strong><small>${esc(label(t))}</small></span>
        </button>${listen(t)}${saveButton(t)}
      </div>${from ? `<div class="la-route">${sentence ? `<p class="ln-sentence">${esc(sentence)}</p>` : ""}${role}${pairLink(from,t)}</div>` : ""}</div>`;
  }
  function status() {
    const count = saved.size;
    const badge = el("#open-saved b");
    badge.hidden = !count;
    badge.textContent = count || "";
    el("#open-saved").setAttribute("aria-label", `Listen later · ${count} saved`);
    all("[data-save]").forEach(button => {
      const active = saved.has(button.dataset.save);
      button.setAttribute("aria-pressed", String(active));
      button.title = active ? "Remove from Listen later" : "Save for later";
    });
  }
  function showSaved() {
    const dialog = el("#saved-dialog");
    el("#saved-description").textContent = saved.size
      ? (temporary ? "Saved for this page only. Browser storage is unavailable." : "Saved in this browser. Tap a filled bookmark to remove a recording.")
      : "Tap a bookmark beside a recording to keep it here.";
    el("#saved-list").innerHTML = [...saved].reverse().map(id => tile({track:index.track(id)}, 0, true)).join("");
    if (!dialog.open) {
      el("#saved-dialog-status").textContent = "";
      dialog.showModal();
    }
  }
  function toggleSave(button) {
    const id = button.dataset.save;
    const t = index.track(id);
    if (!t) return;
    const remove = saved.has(id);
    if (remove) saved.delete(id);
    else {
      saved.add(id);
      analytics.track("saved_track", {origin:origin(button)});
    }
    try { localStorage.setItem(savedKey, JSON.stringify([...saved])); }
    catch { temporary = true; }
    status();
    const inDialog = el("#saved-dialog").open;
    if (inDialog) {
      const i = all("#saved-list [data-save]").indexOf(button);
      showSaved();
      const buttons = all("#saved-list [data-save]");
      (buttons[i] || buttons.at(-1) || el("#saved-dialog .icon-button")).focus();
    }
    el("#saved-status").textContent = "";
    el("#saved-dialog-status").textContent = "";
    const note = el(inDialog ? "#saved-dialog-status" : "#saved-status");
    note.textContent = remove ? "Removed from Listen later" : temporary ? "Saved for this page only" : "Saved to Listen later";
    clearTimeout(toggleSave.timer);
    toggleSave.timer = setTimeout(() => { note.textContent = ""; }, 1800);
  }
  function starters(model, state) {
    if (!isMember(state.id) || state.pairId || state.lens !== "albums" ||
        state.era !== "all" || state.role !== "all" || state.scope === "band" || state.releaseType !== "album") return "";
    if (starts.has(state.id)) return starts.get(state.id);
    const choices = engine.starters(state.id).map(({track, band, composer}) => {
      const credit = (band ? "With The Bad Plus" : "Beyond The Bad Plus") + (composer ? " · Performer & composer" : " · Performer");
      return tile({track, label:credit});
    }).join("");
    const result = choices ? `<section class="la-start"><h2>Start with ${esc(index.entity(state.id).name)}</h2><div class="la-grid">${choices}</div></section>` : "";
    starts.set(state.id, result);
    return result;
  }
  function coverStep(t) {
    const next = root.AtlasLiner?.nextCover?.(index,t,audio.resolve);
    if (!next) return "";
    const {track,title,artist,year,album} = next;
    const song = index.songForRecording(track.id);
    if (!song) return "";
    return `<div class="la-choice la-next-cover"><div class="la-choice-row">
      <button type="button" class="la-title" data-mf-open="${esc(song)}" data-mf-version="${esc(track.id)}">
        ${artwork(track.id,"la-art")}<span><strong>${esc(title)}&nbsp;<span aria-hidden="true">↗</span></strong>
        <small>${esc([artist,year].filter(Boolean).join(" · "))}</small></span>
      </button>${listen(track)}${saveButton(track)}</div>
      <div class="la-route"><span class="la-why">The Bad Plus covered this one too, on ${esc(album)}</span></div></div>`;
  }
  // Keep a fixed candidate pool as the visitor pages through the same set.
  function panel(t, member = "", context = "recording") {
    if (!t) return "";
    const key = t.id + "/" + member + "/" + context;
    if (!pages.has(key)) {
      if (pages.size >= 200) pages.delete(pages.keys().next().value);
      pages.set(key, {recent:root.AtlasJourney?.fresh?.(recent) || recent.slice(-6), member, offset:0, comparing:context !== "recording"});
    }
    const options = pages.get(key);
    const suggest = engine.journey;
    const choices = suggest(t.id, options);
    const next = context === "bridge" || context === "album" ? "" : coverStep(t);
    if (!choices.length && !next) return context === "version" || context === "bridge" ? "" :
      root.AtlasSharing?.button(t.id) || "";
    const more = suggest(t.id, {...options,offset:options.offset + 1}).length > 0;
    const compact = context === "version" && choices[0]?.member && choices.every(c => c.member === choices[0].member)
      && root.AtlasVersions?.compactCredit(index, engine, t)?.person.id === choices[0].member;
    const headline = compact ? "More with " + choices[0].destinationCredit.person.name
      : context === "bridge" ? "Via The Bad Plus on " + (t.representativeAlbum?.name || t.name)
      : "Follow the music";
    return `<section class="la-next" data-recs="${esc(t.id)}" data-member="${esc(member)}" data-context="${context}">
      <div class="la-section"><h2>${esc(headline)}</h2>${more || options.offset ? `<button type="button" class="la-more" data-next-page="${more ? options.offset + 1 : 0}">${more ? "Other picks ↻" : "First picks ↺"}</button>` : ""}</div>
      <div class="la-grid">${choices.map((c,i)=>tile(c,i,false,t,compact)).join("")}${next}</div>
      <div class="as-footer">
      ${context !== "bridge" ? root.AtlasSharing?.button(t.id, choices.map(c => c.track.id)) || "" : ""}
      </div></section>`;
  }
  function remember(id) {
    if (!id || recent.at(-1) === id) return;
    recent.push(id);
    if (recent.length > 6) recent.shift();
  }
  function page(id, view, version) {
    const key = id || view;
    const type = index.entity(id)?.type;
    const recording = type === "recording" ? id : type === "composition" ? version : "";
    if (previousPage?.key !== key || (recording && previousPage.recording !== recording)) {
      const kind = id === atlas.band ? "band" : ["person","ensemble"].includes(type) ? "artist" :
        ["release_group","release"].includes(type) ? "album" :
        ["recording","composition"].includes(type) ? type : view === "opportunities" ? "home" :
        ["catalog","pathways","discover"].includes(view) ? view : "other";
      analytics.track("page_view", {view:kind});
      if (!recording || pending?.to !== recording) pending = null;
      if (recording) {
        remember(recording);
        root.AtlasJourney?.browsed(recording, type === "composition" ? id : undefined);
      }
      previousPage = {key, recording};
    }
    refresh();
  }
  function impression(set) {
    if (set.dataset.seen) return;
    set.dataset.seen = "true";
    if (!analytics.trackOnce("suggestion_seen")) analytics.track("suggestion_seen");
  }
  function refresh() {
    status();
    root.AtlasVersions?.connect?.(el(".av-picker"));
    observer?.disconnect();
    for (const list of all(".la-next")) observer?.observe(list);
    for (const button of all(".la-play")) button.setAttribute("aria-pressed", String(button.dataset.musicListen === audio.currentId?.()));
  }
  function origin(button) {
    if (button?.dataset?.journeyOrigin) return button.dataset.journeyOrigin;
    if (button?.closest("[data-suggestion]")) return "suggestion";
    if (button?.closest("[data-version-listen], .mf-versions, .mf-listening-compare")) return "version";
    if (button?.closest(".la-album-row")) return "album";
    return button?.closest(".mf-center, .mf-recording-details") ? "recording" : "other";
  }
  function selected(id, button, previous, { sameDestination = false } = {}) {
    const t = index.track(id);
    if (!t || !button) return;
    const picker = el(".av-picker");
    if (picker?.dataset?.avCurrent && picker.dataset.avCurrent !== id && button.matches("[data-version-listen]"))
      chooseVersion(picker, id);
    if (button.closest("#music-player") && !button.dataset?.journeyOrigin) return;
    const from = button.matches("[data-version-listen]") ?
      button.closest("[data-composition-id]")?.dataset.compositionId : undefined;
    const different = previous !== id && !sameDestination;
    if (from && from === lastSelection?.from && lastSelection.id === previous && different)
      analytics.track("version_compared",{origin:"version"});
    lastSelection = {id, from};
    const followed = pending?.to === id && pending.from !== id && different;
    const props = {origin:followed ? "suggestion" : origin(button), different};
    if (pending?.to === id) props.reason = pending.reason;
    if (!followed || !analytics.trackOnce("recording_selected", props))
      analytics.track("recording_selected", props);
    pending = null;
    remember(id);
    const group = !button.closest("[data-suggestion]") && button.closest("[data-local-versions], .la-album-row, .mf-map[data-composition-id], .mf-versions");
    const target = group && (group.matches(".la-album-row") ? group.querySelector("details[open] .la-row-paths")
      : group.querySelector(".la-inline") || el("#la-composition"));
    if (target) {
      if (group.matches("[data-local-versions]")) group.closest(".la-reveal").querySelector(".la-row-paths").replaceChildren();
      const versions = from && index.song(from)?.interpretations || [];
      target.innerHTML = group.matches(".la-album-row") ? panel(t, "", "album") : lineup(t) + fromVersion(t, versions);
    }
    refresh();
  }
  function lineup(t) {
    const {confirmed:people, likely, album:onAlbum} = index.performanceTiers?.(t) ||
      {confirmed:t.performers.filter(p => p.type === "person"), likely:[], album:index.albumPersonnel(t)};
    const items = (title, group) => group.length ? `<div><small>${title}</small>${group.map(p => {
      return `<button type="button" data-mf-open="${esc(p.id)}">${atlas.voiceDot?.(p.id) || ""}${esc(p.name)}</button>`;
    }).join("")}</div>` : "";
    return `<div class="la-lineup"><b>${esc(label(t))}</b>${items("On this recording", people)}${items("Written by", t.writers)}${items("Album personnel", [...likely,...onAlbum])}</div>`;
  }
  function fromVersion(t, versions, member) {
    const direct = panel(t, member, "version");
    if (direct) return direct;
    // An outside original can have no shared players. A second, clearly
    // labeled step through the band's interpretation keeps the credits honest.
    const via = versions.find(v => v.id !== t.id && inBand(v) &&
      v.workMatch?.matchStatus === "documented" && v.workMatch.originalArtist !== true);
    const share = root.AtlasSharing?.button(t.id) || "";
    if (!via || !versions.some(v => v.id === t.id && v.workMatch?.matchStatus === "documented")) return share;
    return share + panel(via, member, "bridge");
  }
  function comparison(versions, workId, state = {}, creditNotes, member) {
    if (workId && root.AtlasVersions && versions.length)
      return root.AtlasVersions.render({index, engine, workId, versions, fromVersion, panel, creditNotes, member, href:focusLink,
        selectedId:state.version || audio.currentId?.(), chosenId:state.version || "", previousId:state.priorVersion});
    const t = versions.find(x => x.id === audio.currentId?.()) || versions.find(x => x.workMatch?.originalArtist) || versions[0];
    if (!t) return "";
    return `<div id="la-composition">${lineup(t)}${fromVersion(t, versions, member)}</div>`;
  }
  function chooseVersion(button, version) {
    const picker = button.closest(".av-picker");
    if (!picker || !root.AtlasVersions) return;
    const priorVersion = picker.dataset.avCurrent;
    const chosen = picker.dataset.avChosen;
    const id = root.AtlasVersions.select(button, version, true);
    if (!id || id === chosen) return;
    // Only an explicit browsing action shrinks the dock. Queue steps call with an id.
    if (!version && id !== priorVersion && button.dataset.avSelect) audio.minimize?.(true);
    picker.dispatchEvent(new CustomEvent("atlas-version", {bubbles:true,
      detail:{version:id, priorVersion:id === priorVersion ? "" : priorVersion}}));
    refresh();
    audio.syncComposition();
  }
  function artwork(trackId, variant) {
    const track = index?.track(trackId);
    if (!track) return "";
    const album = release(track);
    return coverTile(root.coverForRecording?.(track, album) || album?.id || track.id,
      variant, variant === "aj-sleeve" || variant === "as-cover");
  }
  function init(graph) {
    index = graph;
    const resolve = Object.assign(id => audio.resolve(id), {choices:audio.choices, trackIds:audio.trackIds});
    engine = root.AtlasDiscovery.create(index, resolve, atlas);
    audio.attachQueue?.(root.AtlasQueue?.create(index, engine, audio));
    root.AtlasJourney?.init(index, engine);
    try {
      const ids = JSON.parse(localStorage.getItem(savedKey) || "[]");
      if (Array.isArray(ids)) saved = new Set(ids.filter(id => typeof id === "string" && index.track(id)));
    } catch { temporary = true; }
    if ("IntersectionObserver" in root) observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting && entry.target.isConnected) {
        impression(entry.target);
        observer.unobserve(entry.target);
      }
    }, {threshold:0.15});
    const savedButton = el("#open-saved");
    savedButton.disabled = false;
    savedButton.addEventListener("click", () => { showSaved(); analytics.track("page_view",{view:"saved"}); });
    document.addEventListener("toggle", event => {
      const box = event.target;
      if (!box.matches?.(".la-reveal")) return;
      const slot = box.querySelector(".la-row-paths");
      if (box.open && !slot.children.length && !box.querySelector(".la-inline > *")) {
        slot.innerHTML = panel(index.track(box.closest("[data-track]").dataset.track), "", box.querySelector(".la-versions") ? "album" : "recording");
      }
      audio.syncComposition();
      refresh();
    }, true);
    document.addEventListener("click", event => {
      const b = event.target.closest("button, a");
      if (!b) return;
      if (b.dataset.avSelect) return chooseVersion(b);
      if (b.closest("#saved-dialog") && (b.dataset.entity || b.dataset.musicListen)) el("#saved-dialog").close();
      if (b.dataset.save) return toggleSave(b);
      const set = b.closest(".la-next");
      if (b.dataset.nextPage != null && set) {
        const {recs,member,context} = set.dataset;
        const opts = pages.get(recs + "/" + member + "/" + context);
        if (opts) opts.offset = Number(b.dataset.nextPage);
        const parent = set.parentNode;
        set.outerHTML = panel(index.track(recs), member, context);
        refresh();
        parent.querySelector(".la-more")?.focus({preventScroll:true});
        return;
      }
      const choice = b.closest("[data-suggestion]");
      if (set && choice) {
        impression(set);
        const {suggestion:reason, position, destination} = choice.dataset;
        const musician = atlas.members.find(m => m.id === choice.dataset.member)?.key;
        analytics.track("suggestion_followed", {reason, position:Number(position), destination, musician});
        pending = b.hasAttribute("data-view-pair") ? null :
          {from:set.dataset.recs, to:b.dataset.musicListen || b.dataset.mfVersion || b.dataset.mfOpen || b.dataset.ajNext || b.dataset.ajPlayNext, reason};
      } else if (b.matches("a[href], [data-mf-open], [data-mf-versions], [data-entity]")) pending = null;
      if (b.matches("a[href]")) {
        const host = b.hostname;
        const service = /(^|\.)apple\.com$/.test(host) ? "apple" : /(^|\.)spotify\.com$/.test(host) ? "spotify" : /(^|\.)bandcamp\.com$/.test(host) ? "bandcamp" : "";
        if (service && b.closest("#music-player, [data-music-control], .music-support")) analytics.track("service_opened",{service});
      }
    }, true);
    status();
  }
  function suggestionRow(track, label) { return tile({track, label}); }
  root.AtlasListening = {init, saveButton, listen, starters, suggestionRow, panel, selected, page, refresh, comparison, label, destination, artwork, connectionLabel, pairLink};
})(window);
