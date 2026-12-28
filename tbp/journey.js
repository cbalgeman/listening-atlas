/* The deck is a view onto the current catalog. Only recording IDs and the
   order of a selected pair survive a reload. The music player stays mounted. */
(function (root) {
  "use strict";
  const player = root.MusicPlayback, listening = root.AtlasListening;
  const members = new Map(root.ListeningAtlas.members.map(p => [p.id, p]));
  const storeKey = "listening-atlas.tbp.set.v1", limit = 50;
  const query = selector => document.querySelector(selector);
  const tone = person => members.get(person?.id)?.color || "#eee4c9";
  const dot = person => root.ListeningAtlas.voiceDot?.(person.id) || "";
  const personLink = person => `<a data-aj-ink="${esc(person.id)}" href="${esc(focusLink(person.id))}">${dot(person)}${esc(person.name)}</a>`;
  let index, engine, deck, pickHistory, offset = 0, set = [], temporary = false;
  let sharing, shared;
  const opened = () => document.body.classList.contains("aj-open");
  const fresh = (visitIds = []) => [...set.map(item => item.id), ...visitIds.slice(-6)];
  const exact = id => {
    if (typeof id !== "string" || index.entity(id)?.type !== "recording") return false;
    const s = player.resolve(id);
    return s?.match === "track" && !s.editionMatch && s.streamable !== false;
  };
  function item(id, pair = [id]) {
    return {id, pair};
  }
  function snapshot() {
    return deck && {...deck, recent:pickHistory, offset, hash:location.hash};
  }
  function route(hash, saved) {
    shared = sharing?.parse(hash);
    // A comparison can lead to another comparison. Preserve its visible page
    // independently from Recent or a change to the currently playing song.
    const snapshot = hash.startsWith("#discover") && (saved || root.history?.state?.atlasPair);
    if (snapshot?.hash === hash && !shared?.unavailable && snapshot.pair?.includes(snapshot.id) &&
        (snapshot.pair.length === 1 || snapshot.pair.length === 2 && engine.connection(...snapshot.pair))) {
      deck = item(snapshot.id,snapshot.pair);
      pickHistory = snapshot.recent;
      offset = snapshot.offset;
      return;
    }
    if (!shared) return;
    pickHistory = null;
    offset = 0;
    // Reading someone else's link must neither start a player nor add a listen.
    deck = shared.unavailable ? null : shared;
  }
  function restore(saved) {
    if (!Array.isArray(saved)) return [];
    return saved.slice(-limit).filter(entry => typeof entry?.id === "string" &&
      index.entity(entry.id)?.type === "recording").map(({id, pair, work}) => {
      if (typeof work === "string" && index.entity(work)?.type === "composition" &&
          index.song(work).interpretations.some(t => t.id === id)) return {...item(id), work};
      if (Array.isArray(pair) && pair.length === 2 && pair.includes(id) &&
          pair.every(exact) && engine.connection(...pair)) return item(id, pair);
      return item(id);
    });
  }
  function badge() {
    const count = query("#open-set b");
    count.hidden = !set.length;
    count.textContent = String(set.length);
    query("#open-set").setAttribute("aria-label", "Recent" + (set.length ? " · " + set.length + " selections" : ""));
  }
  function save() {
    try {
      if (!set.length) localStorage.removeItem(storeKey);
      else localStorage.setItem(storeKey, JSON.stringify(set));
    } catch { temporary = true; }
    badge();
  }
  function browsed(id, work) {
    if (index.entity(id)?.type !== "recording") return;
    const last = set.at(-1);
    if (last?.id === id) {
      if (work && last.work !== work) { last.work = work; save(); }
      return;
    }
    set.push({...item(id), work});
    if (set.length > limit) set.shift();
    save();
  }
  function info(t) {
    const album = index.releaseForRecording?.(t) || t.representativeAlbum;
    const year = (album?.date || t.date || "").slice(0, 4);
    const label = listening.label(t);
    const artist = label.split(" · ")[0];
    return {album, year, label, artist};
  }
  function start(id) {
    const other = engine.journey(id, {recent:fresh()})[0]?.track;
    return other ? item(id, [id, other.id]) : item(id);
  }
  function selected(id, trigger, previous, {sameDestination} = {}) {
    if (!exact(id)) return sync();
    const inside = trigger?.dataset.journeyOrigin;
    if (!inside || deck?.id !== id) {
      // Preserve an actual comparison made outside this view, too.
      const linked = !sameDestination && exact(previous) && engine.connection(previous, id);
      deck = linked ? item(id, [previous, id]) : item(id);
    }
    offset = 0;
    pickHistory = null;
    if (set.at(-1)?.id === id || (sameDestination && set.at(-1)?.id === previous)) set.pop();
    set.push(deck);
    if (set.length > limit) set.shift();
    save();
    if (opened() && !inside) show();
  }
  function show() {
    offset = 0;
    if (opened()) {
      if (shared) {
        const hash = deck.pair.length > 1 ? root.AtlasSharing.fragment(deck) : "#discover";
        history.replaceState(history.state, "", hash);
        shared = sharing.parse(hash);
      }
      refresh();
    }
    else location.hash = "discover";
  }
  function play(next, trigger, origin) {
    if (!next || !exact(next.id)) return;
    const previous = deck;
    const startPlayback = () => {
      deck = next;
      trigger.dataset.journeyOrigin = origin;
      trigger.dataset.versionCaption = listening.label(index.track(next.id));
      player.open(next.id, trigger);
      if (player.currentId() !== next.id) {
        deck = previous;
        return false;
      }
      if (origin === "discovery" && previous && next.id !== previous.id &&
          engine.connection(previous.id, next.id)?.version)
        root.AtlasAnalytics?.track("version_compared", {origin});
      player.minimize(false);
      return true;
    };
    if (root.AtlasNavigation && opened() && previous?.pair.length === 2 && next.pair.length === 2 &&
        next.pair.some(id => !previous.pair.includes(id))) {
      const hash = root.AtlasSharing?.fragment(next);
      if (hash && hash !== location.hash) {
        root.AtlasNavigation.open(hash, "← Previous pair", startPlayback);
        return;
      }
    }
    if (startPlayback()) show();
  }
  function follow(id) {
    const navigation = root.AtlasNavigation;
    const back = !opened() && navigation ? `← Back to ${navigation.title()}` : "";
    pickHistory = null;
    if (!exact(id)) {
      if (index.track(id)) {
        if (navigation) navigation.open(focusLink(id), back);
        else location.hash = focusLink(id);
      }
      return;
    }
    if (deck?.id !== id || deck.pair.length < 2) deck = start(id);
    if (set.at(-1)?.id === id) {
      set[set.length - 1] = deck;
      save();
    }
    const expand = () => { if (player.currentId() === id) player.minimize(false); };
    if (!opened() && navigation) navigation.open("#discover", back, expand);
    else {
      expand();
      show();
    }
  }
  function strands(people) {
    const colors = people.length ? people.map(tone) : ["#eee4c9"];
    const lines = colors.map((color, i) => {
      const d = (i - (colors.length - 1) / 2) * Math.min(22, 68 / colors.length);
      return `<g data-aj-strand="${esc(people[i]?.id)}"><path d="M0 60 C40 ${60+d*2} 74 ${60-d*1.8} 100 60 S153 ${60+d*1.5} 200 60" fill="none" stroke="${color}" stroke-width="2" pathLength="1"/></g>`;
    });
    return `<svg class="aj-strands" viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">${lines.join("")}</svg>`;
  }
  function side(t, i, sameTitle, person) {
    const {year, album, artist, label} = info(t);
    const credit = person && engine.recordingCredits(t.id).find(c => c.person.id === person.id);
    const active = t.id === deck.id;
    const action = exact(t) ? player.listenAction(t.id) : null;
    return `<div class="aj-side">
      <button type="button" data-aj-side="${i}" data-recording="${esc(t.id)}" aria-label="${action?.description || "Explore"} ${esc(t.name)} · ${esc(label)}" aria-pressed="${active}"${action ? ' aria-controls="music-player"' : ""}>
        ${listening.artwork(t.id, "aj-sleeve")}
        <span class="aj-indicator"></span>
        <strong>${esc(sameTitle && album ? album.name : t.name)}</strong>
        ${year || !sameTitle || album?.name !== artist ? `<small>${esc([artist,year].filter(Boolean).join(" · "))}</small>` : ""}
        ${!sameTitle && album && album.name !== artist ? `<small>${esc(album.name)}</small>` : ""}
        ${credit ? `<span class="aj-part">${dot(person)}${esc(credit.displayRole)}</span>` : ""}
      </button>
      <div class="aj-links"><a href="${esc(focusLink(t.id))}" aria-label="See credits for ${esc(t.name)} · ${esc(label)}">Credits ↗</a>${listening.saveButton(t)}</div>
    </div>`;
  }
  function stage() {
    const tracks = deck.pair.map(index.track);
    const link = tracks.length === 2 ? engine.connection(...deck.pair) : null;
    const sameTitle = link?.version && tracks[0].name.toLowerCase() === tracks[1].name.toLowerCase();
    const years = tracks.map(t => Number(info(t).year));
    const gap = years.every(Boolean) && Math.abs(years[0] - years[1]);
    const players = link?.players || [];
    const writing = link?.version ? [] : (link?.writing || []).filter(w => !players.some(p => p.id === w.person.id));
    const shared = [...players, ...writing.map(w => w.person)];
    const names = players.map(personLink).join(" ");
    const title = link?.version ? tracks[0].name : players.length ? "Playing on both" :
      writing.length ? "Connected through writing" : "Start here";
    const roleChange = !link?.version && players.length === 1 && link.writing.length === 1 &&
      !writing.length && sharing ? sharing.describe(...deck.pair,link).slice(players[0].name.length) : "";
    const caption = (players.length ? (link.version ? "On both &nbsp;" : "") + names + esc(roleChange) :
      link?.version ? "Two recordings of the same composition" : "") +
      writing.map(({person,onA,onB}) => {
        const roles = onA && onB ? "writer on both" : `wrote ${esc(tracks[onA ? 0 : 1].name)} and played on ${esc(tracks[onA ? 1 : 0].name)}`;
        return `<div>${personLink(person)} · ${roles}</div>`;
      }).join("");
    const back = backLink();
    return `<section class="aj-stage" aria-label="Connected records">
      ${back}
      <div class="aj-meta" aria-live="polite" aria-atomic="true">
        <div class="aj-kicker">${link?.version ? "One tune" : link ? "Two records" : "One record"}${gap ? " &nbsp; / &nbsp; " + gap + (gap === 1 ? " year apart" : " years apart") : ""}</div>
        <h1 tabindex="-1">${esc(title)}</h1>
        ${caption ? `<div class="aj-caption">${caption}</div>` : ""}
      </div>
      <div class="aj-pair${link ? "" : " aj-solo"}">${link ? strands(shared) : ""}${tracks.map((track,i) => side(track,i,sameTitle,shared.length===1 && shared[0])).join("")}</div>
    </section>`;
  }
  function backLink() {
    const back = root.history?.state?.pairBack;
    return back ? `<button class="aj-back" data-aj-back type="button">${esc(back)}</button>` : "";
  }
  function option(c, i, from) {
    const t = c.track, {label} = info(t), action = player.listenAction(t.id);
    return `<div class="aj-row" data-suggestion="${esc(c.reason)}" data-position="${i+1}" data-member="${esc(c.member)}" data-destination="${listening.destination(t)}">
      <button type="button" class="aj-option" data-aj-next="${esc(t.id)}">
      ${listening.artwork(t.id, "aj-art")}
      <span class="aj-copy"><strong>${esc(t.name)}</strong><span>${esc(label)}</span>
      <small>${listening.connectionLabel(c)}</small></span>
      <span aria-hidden="true">↗</span></button>
      <button type="button" class="la-play" data-aj-play-next="${esc(t.id)}" aria-controls="music-player" title="${action.label}" aria-label="${action.description} ${esc(t.name)} · ${esc(label)}"><span aria-hidden="true">${action.icon}</span></button>
      ${listening.pairLink(from,t)}
    </div>`;
  }
  function credits(id, options) {
    const people = engine.recordingCredits(id);
    if (!people.length) return "";
    // Keep the people behind the visible recommendations in view, even for a big band.
    const relevant = new Set(options.map(c => c.member));
    const ordered = people.sort((a,b) => Number(relevant.has(b.person.id)) - Number(relevant.has(a.person.id)));
    const rows = ordered.slice(0, 4).map(({person,role}) =>
      `<a href="${esc(focusLink(person.id))}">${dot(person)}<b>${esc(person.name)}</b> <span>${esc(role)}</span></a>`
    ).join("");
    return `<div class="aj-credits" role="group" aria-label="On this recording">${rows}${people.length > 4 ?
      `<a href="${esc(focusLink(id))}">All credits ↗</a>` : ""}</div>`;
  }
  function picks() {
    // Opening a suggestion adds it to Recent. Keep this page stable for Back.
    const id = deck.id, recent = pickHistory ??= fresh();
    const exclude = deck.pair;
    const options = engine.journey(id, {recent, offset, exclude});
    const more = options.length && engine.journey(id, {recent, offset:offset+1, exclude}).length;
    return `<section class="aj-picks la-next" data-recs="${esc(id)}" aria-label="Next connections">
      <div class="aj-heading"><h2>Follow the music</h2>
      ${more || offset ? `<button type="button" data-aj-more="${more ? offset+1 : 0}">${more ? "Other picks" : "First picks"} ↻</button>` : ""}</div>
      <p>From <b>${esc(index.track(id).name)}</b> · ${esc(info(index.track(id)).label)}</p>
      ${credits(id, options)}
      ${options.length ? options.map((c,i) => option(c,i,index.track(id))).join("") :
        `<p>${deck.pair.length > 1 ? "Try the other record to keep exploring." : "Open Credits to explore the artists and albums behind this recording."}</p>`}
      <div class="aj-actions">${root.AtlasSharing?.button(deck.pair[0], deck.pair.slice(1), deck.id) || ""}
        <button type="button" data-aj-set>Recent ↗</button></div>
    </section>`;
  }
  function render() {
    if (shared?.unavailable) {
      return `<section class="aj-stage aj-empty">${backLink()}<div class="aj-meta">
        <h1 tabindex="-1">This connection is unavailable</h1>
        <div class="aj-caption">${shared.remaining.map(id =>
          `<a href="${esc(focusLink(id))}">${esc(index.track(id).name)} →</a>`).join("")}
          <a href="#band">Explore the band →</a></div>
      </div></section>`;
    }
    if (!deck) deck = set.slice().reverse().find(entry => exact(entry.id));
    if (!deck) {
      return `<section class="aj-stage aj-empty">${backLink()}<div class="aj-meta">
        <h1 tabindex="-1">Choose a recording to explore</h1>
        <div class="aj-caption"><a href="#silence">Hear four versions of Silence Is the Question →</a>
        <a href="#band">Explore the band →</a></div>
      </div></section>`;
    }
    if (deck.pair.length < 2) deck = start(deck.id);
    return stage() + picks();
  }
  function sync() {
    if (!opened()) return;
    const id = player.currentId();
    document.body.classList.toggle("aj-matched", Boolean(deck && deck.id === id));
    for (const button of document.querySelectorAll("[data-aj-side]")) {
      const active = deck.pair[button.dataset.ajSide] === id;
      const track = deck.pair[button.dataset.ajSide];
      button.querySelector(".aj-indicator").textContent = active ? "In player" :
        exact(track) ? player.listenAction(track).label : "Explore";
    }
  }
  function enter({restoring = false} = {}) {
    sync();
    if (restoring) return;
    const frame = query(".aj-matched #music-player:not([data-minimized=true]) #music-player-embed");
    // Keep both records visible where space permits. On a short phone or
    // a long credit line, reveal the provider's own Play button in one tap.
    const overflow = frame ? frame.getBoundingClientRect().bottom + 8 - root.innerHeight : 0;
    if (overflow > 0) root.scrollBy(0, overflow);
    const focus = overflow > 0 ? query("[data-aj-side][aria-pressed=true]") : query(".aj-stage h1");
    focus?.focus({preventScroll:true});
  }
  function refresh() {
    query("#content").innerHTML = render();
    listening.refresh();
    root.scrollTo(0, 0);
    enter();
  }
  function ending(id) {
    const choices = engine.journey(id, {recent:fresh()});
    if (!choices.length) return "";
    return `<div class="aj-ending la-next" data-recs="${esc(id)}"><b>One more song</b>${choices.map((c,i) => option(c,i,index.track(id))).join("")}</div>`;
  }
  // Describe the two adjacent selections, never why someone chose them.
  function recentReason(a, b) {
    if (!b || a.id === b.id) return "";
    const link = engine.connection(a.id, b.id);
    const album = info(a).album;
    const sameAlbum = album?.id && album.id === info(b).album?.id;
    if (!link && !sameAlbum) return "";
    const reason = link?.version ? "Two versions of the same tune" :
      sameAlbum ? "From the same album" : sharing?.describe(a.id,b.id,link);
    if (!reason) return "";
    const hash = link && !sameAlbum ? root.AtlasSharing?.fragment({pair:[b.id,a.id], id:a.id}) :
      sameAlbum ? focusLink(album.id) : "";
    return `<div class="aj-reason">${hash ?
      `<a data-aj-compare href="${esc(hash)}">${esc(reason)} <span aria-hidden="true">↗</span></a>` :
      esc(reason)}</div>`;
  }
  function ticket() {
    const actor = query("#set-dialog");
    const rows = set.map(({id}, i) => {
      const t = index.track(id), action = exact(id) && player.listenAction(id);
      const reason = i && recentReason(t, index.track(set[i-1].id));
      return `<li><div class="aj-row"><button type="button" data-aj-return="${i}" data-ar-target="${esc(index.songForRecording(id) || id)}">
        ${listening.artwork(t.id, "aj-art")}<span class="aj-copy"><strong>${esc(t.name)}</strong>
        <span>${esc(listening.label(t))}</span></span><span aria-hidden="true">↗</span></button>
        ${action ? `<button type="button" class="la-play" data-aj-play-return="${i}" title="${action.label}" aria-label="${action.description} ${esc(t.name)} · ${esc(listening.label(t))}"><span aria-hidden="true">${action.icon}</span></button>` : ""}</div>
        ${reason || ""}</li>`;
    }).reverse().join("");
    query("#set-list").innerHTML = `<div class="aj-stub"><b>Listening Atlas</b><span>${set.length ? set.length + (set.length === 1 ? " selection" : " selections") : "Admit one"}</span></div>
      <p>${set.length ? "Newest first. Select a title to revisit it without changing playback." : "Your recent selections will appear here."}
      ${temporary ? "Available only on this page." : "Saved only in this browser."}</p>
      ${rows ? `<ol class="aj-history" role="list" aria-label="Recent selections, newest first">${rows}</ol>` : ""}
      ${rows ? '<details><summary>Clear recent recordings</summary><p>Listen later will stay intact.</p><button type="button" data-aj-clear>Remove all selections</button></details>' : ""}`;
    if (!actor.open) {
      actor.showModal();
      root.AtlasAnalytics?.track("page_view", {view:"ticket"});
    }
    actor.scrollTop = 0;
  }
  function click(event) {
    const pair = event.target.closest("a[data-view-pair]");
    if (pair && root.AtlasNavigation && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.button) {
      const from = pair.closest("[data-recs]")?.dataset.recs;
      const title = from && index.track(from)?.name;
      const label = opened() && deck?.pair.length > 1 ? "← Previous pair" : title ? `← Back to ${title}` : "";
      event.preventDefault();
      root.AtlasNavigation.open(pair.hash, label);
      return;
    }
    const comparison = event.target.closest("a[data-aj-compare]");
    if (comparison) {
      query("#set-dialog").close();
      if (root.AtlasNavigation && opened() && deck?.pair.length === 2 &&
          !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.button) {
        event.preventDefault();
        root.AtlasNavigation.open(comparison.hash, "← Previous pair");
      }
      return;
    }
    const b = event.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if ("ajBack" in d) return history.back();
    if (b.id === "open-set" || "ajSet" in d) return ticket();
    if ("ajClear" in d) {
      set = [];
      pickHistory = null;
      save();
      ticket();
      query("#set-dialog .icon-button").focus();
    } else if ("ajReturn" in d || "ajPlayReturn" in d) {
      const saved = set[Number(d.ajReturn ?? d.ajPlayReturn)];
      query("#set-dialog").close();
      if (saved && "ajReturn" in d) {
        const song = index.songForRecording(saved.id);
        location.hash = song ? focusLink(song, {scope:"all", version:saved.id}) : focusLink(saved.id);
        return;
      }
      if (saved) play(saved.pair.length === 2 ? saved : start(saved.id), b, "ticket");
    } else if (d.ajFollow) follow(d.ajFollow);
    else if ("ajSide" in d) {
      const id = deck.pair[Number(d.ajSide)];
      if (!exact(id)) {
        location.hash = focusLink(id);
      } else if (id === player.currentId() && query("#music-player iframe, #music-player .am-player")) {
        if (deck.id !== id) {
          deck = item(id, deck.pair);
          pickHistory = null;
          show();
        }
        player.minimize(false);
        query("#music-player-embed").focus({preventScroll:true});
        query("#music-player").scrollIntoView({block:"nearest"});
      } else play(item(id, deck.pair), b, "discovery");
    } else if (d.ajNext) {
      location.hash = focusLink(d.ajNext);
    } else if (d.ajPlayNext) {
      const from = b.closest("[data-recs]").dataset.recs;
      if (engine.connection(from, d.ajPlayNext)) play(item(d.ajPlayNext, [from,d.ajPlayNext]), b, "discovery");
    } else if ("ajMore" in d) {
      offset = Number(d.ajMore);
      query(".aj-picks").outerHTML = picks();
      listening.refresh();
      query("[data-aj-more]")?.focus({preventScroll:true});
    }
  }
  function init(graph, routes) {
    index = graph;
    engine = routes;
    sharing = root.AtlasSharing?.init(index, engine);
    try { set = restore(JSON.parse(localStorage.getItem(storeKey) || "[]")); }
    catch { temporary = true; }
    badge();
    query("#open-set").disabled = false;
    document.addEventListener("click", click);
    // Names are the accessible links. The thin lines never need to be tapped.
    for (const type of ["mouseover","mouseout","focusin","focusout"]) {
      document.addEventListener(type, e => {
        if (!opened()) return;
        const link = e.target.closest?.("[data-aj-ink]");
        if (!link) return;
        const on = type === "mouseover" || type === "focusin";
        for (const line of document.querySelectorAll("[data-aj-strand]"))
          line.classList.toggle("aj-muted", on && line.dataset.ajStrand !== link.dataset.ajInk);
      });
    }
  }
  root.AtlasJourney = {init, route, render, selected, browsed, sync, enter, follow, ending, strands, fresh, snapshot};
})(window);
