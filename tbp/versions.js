/* A composition page has one picker. Browsing it never moves the audio queue. */
(function (root) {
  "use strict";
  const escape = s => String(s ?? "").replace(/[&<>"']/g, c =>
    ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
  const wave = '<svg class="av-lines" aria-hidden="true" viewBox="0 0 760 300" preserveAspectRatio="none">' +
    Array.from({length:19}, (_, i) => `<path pathLength="1" d="M-4 ${120+i*11} C160 ${180+i*5} 245 ${-170+i*15} 396 ${35+i*10} S660 ${260-i*8} 778 ${112+i*10}"/>`).join("") + '</svg>';

  // Use the catalog's dated performance description, not the date a box set
  // collected the performance. Prefer an event named in the title if present.
  function liveLabel(t) {
    const match = /^live,\s*(\d{4})[\d‐–~/-]*:\s*(.+)$/i.exec(t.description);
    if (!match) return "";
    const places = match[2].split(/,\s*/);
    const event = /\(live at ([^,)]+)/i.exec(t.name)?.[1];
    const location = places.length >= 3 ? places[1] : places[0];
    return `${event ? "Live at " + event : "Live in " + location} (${match[1]})`;
  }
  function edition(ctx, t) {
    const {index, audio} = ctx;
    const album = index.releaseForRecording?.(t) || t.representativeAlbum;
    const source = audio?.resolve?.(t.id);
    const artist = album && index.billedArtists(index.familyOf(album.id))
      .find(p => p.type === "ensemble" && p.name === source?.artist);
    const billing = artist && !t.artists.some(p => p.type === "ensemble") ? [artist] : t.artists;
    const name = billing.map(p => p.name).join(" & ") || (album && index.billing(album.id)) ||
      (source?.match === "track" && source.artist) || "";
    const cover = root.coverForRecording?.(t, album) || album?.id || t.id;
    const datedSource = t.workMatch?.originalArtist || t.workMatch?.referencePerformance;
    const year = ((datedSource && t.date) || album?.date || t.releaseDate || t.date || "").slice(0,4);
    const sourceDate = datedSource && t.dateBasis === "session" ? [`Recorded ${year}`,
      t.releaseDate && !t.releaseDate.startsWith(year) && `released ${t.releaseDate.slice(0,4)}`].filter(Boolean).join(" · ") : "";
    const note = ctx.standalone ? "" : t.workMatch?.matchStatus === "inferred" ? "Probable composition match"
      : t.workMatch?.matchStatus !== "documented" ? "Unconfirmed match" : "";
    const suffix = t.name.startsWith(ctx.song.name) && t.name.slice(ctx.song.name.length).trim().match(/^\((.+)\)$/);
    const variant = index.variantLabel?.(t) || t.editionHint || suffix?.[1] || "";
    const live = liveLabel(t);
    const listening = t.listeningHint ? variant : suffix?.[1] || "";
    const caption = [name, live, album?.name, year, listening, note].filter(Boolean).join(" · ");
    return {t, album, cover, billing, name, source, sourceDate, year, note, variant, listening, caption, live};
  }
  function link(ctx, entity, text = entity.name) {
    return `<a href="${escape(ctx.href(entity.id))}">${escape(text)}</a>`;
  }
  function cover(ctx, row, large = false) {
    return ctx.tile(row.cover, "av-art", large);
  }
  function directLink(source) {
    return source?.match === "track" && !source.editionMatch && source.streamable !== false;
  }
  // Do not guess a track number from one convenient pressing or from a title.
  function trackNumber(index, track, source) {
    if (source?.match !== "album") return "";
    const id = source.listenerEntityId || source.sourceEntityId;
    if (!id) return "";
    // Some catalog stubs contain no tracklist and say nothing about position.
    const editions = index.album(index.familyOf(id))?.editions.filter(ed => ed.tracks.length);
    if (!editions?.length) return "";
    let disc, position, multiple = false;
    for (const edition of editions) {
      if (edition.tracks.length < 2) return "";
      const hits = edition.tracks.filter(t => t.id === track.id);
      if (hits.length !== 1 || !Number.isInteger(hits[0].position) || hits[0].position <= 0) return "";
      const d = hits[0].disc || 1;
      if (position && (position !== hits[0].position || disc !== d)) return "";
      disc = d;
      position = hits[0].position;
      multiple ||= edition.tracks.some(t => t.disc > 1);
    }
    return (multiple ? `Disc ${disc}, track ` : "Track ") + position + " on this " + (source.releaseNoun || "album");
  }
  const disclosure = label => `<button type="button" data-av-details aria-controls="av-details">${label} ↓</button>`;
  function controls(ctx, row) {
    const {source, t, caption} = row;
    if (!directLink(source)) {
      if (!ctx.standalone) return link(ctx, t, "Listening options ↗");
      if (source?.match !== "album") return disclosure("Listening options");
      return `<button type="button" class="av-play" data-music-listen="${escape(t.id)}" aria-controls="music-player">Open ${escape(source.releaseNoun || "album")} player</button>`;
    }
    const action = ctx.audio?.listenAction?.(t.id) || { label:"Open player", description:"Open player for" };
    return `<button class="av-play" type="button" data-music-listen="${escape(t.id)}" data-version-listen
      data-version-caption="${escape(caption)}" aria-controls="music-player"
      aria-label="${action.description} ${escape(t.name)} · ${escape(caption)}">${action.direct ? '<span aria-hidden="true">▶</span> ' : ""}<b>${action.label}</b><b>In player</b></button>`;
  }
  function details(ctx, row) {
    const {t, album, name, billing, year, note} = row;
    const by = billing.length ? billing.map(p => link(ctx,p)).join(" &amp; ") : escape(name);
    const meta = [by, escape(row.live || (row.primary !== row ? row.variant : row.listening)), escape(row.sourceDate), note].filter(Boolean).join(" · ");
    const number = ctx.standalone && trackNumber(ctx.index,t,row.source);
    const title = album || !ctx.standalone ? `<strong>${link(ctx, album || t)} ↗</strong>` : "";
    return `<div>${title}<small>${meta}</small>${number ? `<small>${escape(number)}</small>` : ""}</div><em>${escape(year)}</em>${controls(ctx, row)}`;
  }
  // A partial roster is never described as a solo performance. Fold the
  // single visible player into the header only when no other credit is lost.
  function compactCredit(index, engine, track, tiers = index.performanceTiers(track)) {
    if (!engine || tiers.confirmed.length !== 1 || tiers.likely.length || tiers.album.length) return;
    const credits = engine.recordingCredits(track.id);
    if (credits.length === 1 && credits[0].part && credits[0].person.id === tiers.confirmed[0].id)
      return credits[0];
  }
  function byline(ctx, row, prior) {
    const inline = row.compact;
    const writers = ctx.song.writers;
    const written = writers.length && !(inline?.writing && writers.every(p => p.id === inline.person.id))
      ? '<span class="av-written">Written by </span>' + writers.map(p => link(ctx,p)).join(", ") : "";
    if (!inline) return written;
    const {person,displayRole} = inline;
    const shared = prior?.tiers.confirmed.some(p => p.id === person.id);
    const also = prior?.year && prior.year !== row.year ? "Also in " + prior.year : "Also on previous selection";
    return written + `<div class="av-inline"><a href="${escape(ctx.href(person.id))}">
      ${root.ListeningAtlas?.voiceDot?.(person.id) || ""}${escape(person.name)} · ${escape(displayRole)} ↗</a>
      ${shared ? `<span>${escape(also)}</span>` : ""}</div>`;
  }
  function instrument(p, credit) {
    const parts = (credit?.parts || p.instruments || []).filter(Boolean).map(s =>
      s === "drums (drum set)" ? "drums" : s === "membranophone" ? "percussion" : s);
    return parts.filter(i => i !== "percussion" || !parts.includes("drums")).join(", ") || credit?.part;
  }
  function credits(ctx, row, prior) {
    const {t} = row;
    const {confirmed:direct, likely, album, billing} = row.tiers;
    const suggestions = (ctx.standalone ? ctx.panel?.(t,ctx.member) :
      ctx.fromVersion?.(t, ctx.versions, ctx.member)) || "";
    const producers = ctx.single && !ctx.standalone && t.producers?.length
      ? `<p>Produced by ${t.producers.map(p => link(ctx,p)).join(", ")}</p>` : "";
    let notes = ctx.creditNotes?.(row.tiers,true) || "";
    if (producers) notes = notes ? notes.replace("</details>", producers + "</details>") :
      `<details class="mf-credit-notes"><summary>Credit details</summary>${producers}</details>`;
    const detail = ctx.standalone ? disclosure("Recording details") : link(ctx,t,"Recording details ↗");
    const bookmark = ctx.single ? root.AtlasListening?.saveButton?.(t) || "" : "";
    const more = `<div class="av-record">${detail}${bookmark}</div>${root.AtlasLiner?.song(ctx.index,row.album,ctx.chosenId)||""}`;
    if (row.compact) return `<div class="av-next">${suggestions}${ctx.single ? notes : ""}${more}</div>`;
    const roles = new Map((ctx.engine?.recordingCredits(t.id) || []).map(c => [c.person.id,c]));
    // Keep shared musicians in their previous slots when possible. An absent
    // credit is not proof that a musician joined or left a lineup.
    const old = prior ? prior.order || prior.tiers.confirmed : [];
    const ordered = direct.slice();
    old.forEach((p, i) => {
      const pos = ordered.findIndex(q => q.id === p.id);
      if (pos >= 0 && i < ordered.length) [ordered[i], ordered[pos]] = [ordered[pos], ordered[i]];
    });
    row.order = ordered;
    const also = prior?.year && prior.year !== row.year ? "Also in " + prior.year : "Also on previous selection";
    function person(p, shared, tier = "") {
      const credit = !tier && roles.get(p.id);
      const role = [instrument(p,credit), credit?.writing, tier && billing && "album credit"].filter(Boolean).join(" · ");
      return `<a class="av-person" ${credit?.part ? 'data-av-performer ' : ''}data-av-${tier}person="${escape(p.id)}" href="${escape(ctx.href(p.id))}">
        ${root.ListeningAtlas?.voiceDot?.(p.id) || ""}<span><b class="av-name">${escape(p.name)}</b>
        ${role ? `<small>${escape(role)}</small>` : ""}</span>
        ${shared ? `<span class="av-same">${escape(also)}</span>` : ""}<span aria-hidden="true">↗</span></a>`;
    }
    const roster = [...likely,...album];
    const credited = new Set([...direct,...roster].map(p => p.id));
    const writers = [...roles.values()].filter(c => c.writing && !credited.has(c.person.id)).map(c => c.person);
    const heading = billing ? "Credited on this track" : ordered.length ? "On this recording" : writers.length ? "Writing credits" :
      roster.length ? "Album personnel" : "Credits";
    const byline = billing ? `<p class="av-billing">Artist credits from <a href="${escape(billing.url)}" target="_blank" rel="noopener noreferrer">${escape(billing.source)} ↗</a></p>` : "";
    const trackRows = ordered.map(p => person(p, old.some(q => q.id === p.id))).join("");
    const albumRows = roster.map(p => person(p,false,"album-")).join("");
    return `<div class="av-roster"><h2>${heading}</h2>${byline}${trackRows}${billing ? albumRows : ""}
      ${writers.length && (ordered.length || billing) ? "<h3>Writing credits</h3>" : ""}
      ${writers.map(p => person(p,false)).join("")}
      ${!billing && roster.length && (ordered.length || writers.length) ? "<h3>Album personnel</h3>" : ""}
      ${billing ? "" : albumRows}
      ${!roster.length && !ordered.length && !writers.length ? "<p>No individual credits listed</p>" : ""}
      ${notes}
      ${more}</div>
      <div class="av-next">${suggestions}</div>
      <svg class="av-map-lines" aria-hidden="true"></svg>`;
  }
  const radioEdit = row => /^Radio edit\b/i.test(row.variant);
  const isMember = p => root.ListeningAtlas?.members.some(m => m.id === p.id);
  function cardArtists(index, row) {
    const {t,album,context,tiers} = row;
    if (context.band) {
      const guests = t.artists.filter(p => !isMember(p) && p.type === "person" &&
        tiers.confirmed.some(c => c.id === p.id));
      return [{id:root.ListeningAtlas.band,name:"The Bad Plus"}, ...guests];
    }
    if (!context.members.length) return [];
    const issue = album ? index.billedArtists(album.id) : [];
    const family = album ? index.billedArtists(index.familyOf(album.id)) : [];
    const billed = issue.length ? issue : family;
    const group = [...issue,...family,...t.artists].find(p => p.type === "ensemble");
    if (!group) return billed.length ? billed : t.artists;
    // Keep explicit co-billings. An ensemble inferred from the release alone
    // must not promote its individually listed players to co-headliners.
    const onTrack = p => t.artists.some(a => a.id === p.id);
    const release = issue.some(p => p.id === group.id) ? issue : family;
    if (onTrack(group) && release.some(p => p.id === group.id)) return release.filter(onTrack);
    return [group];
  }
  function cardInfo(index,row) {
    const artists = cardArtists(index,row);
    const name = artists.map(p=>p.name).join(" & ") || row.name || row.album?.name || row.t.name;
    const players = row.context.band ? [] : row.context.members.filter(p=>!artists.some(a=>a.id===p.id));
    return {artists,name,players};
  }
  // The dock and the version cards share the same attribution and artwork.
  function playerInfo(index, track, source) {
    const work = index.songForRecording(track.id);
    const song = work && index.song(work);
    const t = song?.interpretations.find(v => v.id === track.id) || track;
    const row = edition({index,song:song || track, audio:{resolve:() => source}}, t);
    const {name} = cardInfo(index,{...row,context:index.recordingContext(t),tiers:index.performanceTiers(t)});
    return {name,year:row.year,cover:row.cover};
  }
  function rack(ctx, active, prior) {
    const selected = rows => rows.includes(active) || rows.includes(prior);
    function attrs(row, hint, cardLabel) {
      const label = cardLabel || [row.t.name, row.caption, hint].filter(Boolean).join(" · ");
      return `data-av-select="${escape(row.t.id)}" aria-pressed="${row === active}"
        data-av-primary="${escape(row.primary.t.id)}" aria-label="${escape(label)}" title="${escape(label)}"`;
    }
    function button([row, ...others], cards) {
      const {band, members, original, reference, bootleg} = row.context;
      const {artists,name:artist,players} = cards.get(row);
      const named = band || members.length > 0;
      const dot = p => isMember(p) ? root.ListeningAtlas.voiceDot(p.id) : "";
      const heading = artists.length ? artists.map(p => isMember(p)
        ? `<span class="av-billed">${dot(p)}${escape(p.name)}</span>` : escape(p.name)).join(" &amp; ") : escape(artist);
      const part = players.length === 1 && instrument(players[0],
        ctx.engine?.recordingCredits(row.t.id).find(c => c.person.id === players[0].id));
      const names = players.map(p => [p.name,part].filter(Boolean).join(", "));
      const credits = names.map((name,i) =>
        `<span class="av-member">${dot(players[i])}${escape(name)}</span>`).join("");
      const sameYear = ctx.groups.filter(([peer]) => peer !== row && peer.year === row.year);
      const sameAlbum = sameYear.some(([peer]) => peer.album?.id === row.album?.id);
      let hint = "";
      if (others.some(radioEdit)) hint = "+ Radio edit";
      else if (others.length) hint = `${others.length + 1} editions`;
      else if (sameAlbum) hint = row.variant.replace(/^.*? · (?=Disc |Track )/, "") ||
        row.t.name.replace(ctx.song.name, "").trim() || "Album track";
      else if (sameYear.length && row.album?.name !== artist) hint = row.album?.name;
      const role = original ? "Original artist" : reference ? "Reference" : bootleg ? "Bootleg" : "";
      const descriptor = row.live || (row.variant && /\bmix\b/i.test(row.variant) ? row.variant : "");
      let detail = "";
      if (named && !descriptor && row.album) {
        const album = row.album;
        if (album.releaseType === "live_album")
          detail = album.name.match(/\bLive (?:in|at) [^)\]]+/i)?.[0] || "Live";
        else if (!bootleg && album.name !== artist && [...cards].some(([peer, info]) =>
          info.name === artist && peer.album && ctx.index.familyOf(peer.album.id) !== ctx.index.familyOf(album.id)))
          detail = album.name;
        if (detail && hint === album.name) hint = "";
      }
      const line = [role, detail, descriptor || row.year || "Undated", (!descriptor || others.length) && hint].filter(Boolean).join(" · ");
      const accessible = named ? [row.t.name,artist,line,...names,row.album?.name !== detail && row.album?.name,row.note].filter(Boolean).join(" · ") : "";
      return `<button type="button" ${attrs(row,[role,others.length && hint].filter(Boolean).join(" · "),accessible)} data-av-active="${row === active.primary}">
        ${cover(ctx,row)}<span>${heading}<small>${escape(line)}</small>${credits}</span>
        <i class="av-marker" aria-hidden="true"></i></button>`;
    }
    function editions([row, ...others]) {
      if (!others.length) return "";
      const title = others.some(radioEdit) ? "Other versions" : "Other editions";
      return `<details class="av-alternates"${selected(others) ? " open" : ""}>
        <summary>${title} · ${escape(row.album?.name || row.name || row.year)}</summary>
        <div>${others.map(other => {
          const access = directLink(other.source) ? "Track link" :
            other.source?.match === "album" ? "Album link only" : "No direct track link";
          return `<button type="button" ${attrs(other,access)}>
            <span>${escape(other.variant || other.t.name)}</span><small>${access}</small></button>`;
        }).join("")}</div></details>`;
    }
    function strip(groups) {
      const cards = new Map(groups.map(([row])=>[row,cardInfo(ctx.index,row)]));
      return `<div class="av-strip">${groups.map(group=>button(group,cards)).join("")}</div>${groups.map(editions).join("")}`;
    }
    const extra = ctx.other.length ? `<details class="av-other"${selected(ctx.other.flat()) ? " open" : ""}>
      <summary>${ctx.summary.label} · ${ctx.other.length}</summary>${strip(ctx.other)}</details>` : "";
    return strip(ctx.main) + extra;
  }

  let current;
  function render(options) {
    const {index, workId, selectedId, previousId} = options;
    const standalone = index.track?.(workId);
    const song = standalone ? {...standalone, interpretations:[standalone]} : index.song(workId);
    if (!standalone && song?.type !== "composition") return "";
    const filter = options.versions && new Set(options.versions.map(t => t.id));
    const versions = song.interpretations.filter(t => !filter || filter.has(t.id));
    if (!versions.length) return "";
    const ctx = {...options, versions, song, standalone, single:song.interpretations.length === 1, audio:options.audio || root.MusicPlayback,
      tile:options.tile || root.coverTile, href:options.href || root.focusLink};
    ctx.rows = versions.map(t => {
      const tiers = index.performanceTiers(t);
      return {...edition(ctx,t), context:index.recordingContext(t), tiers, compact:compactCredit(index, ctx.engine, t, tiers)};
    });
    const rows = new Map(ctx.rows.map(r => [r.t.id,r]));
    ctx.summary = index.versionSummary(versions);
    const display = group => group.map(t => rows.get(t.id));
    ctx.main = ctx.summary.main.map(display);
    ctx.other = ctx.summary.more.map(display);
    ctx.groups = [...ctx.main, ...ctx.other];
    for (const group of ctx.groups) for (const entry of group) entry.primary = group[0];
    const row = rows.get(selectedId) || ctx.main[0][0];
    ctx.chosenId = standalone ? standalone.id : (options.chosenId ?? selectedId) === row.t.id ? row.t.id : "";
    const prior = ctx.rows.find(r => r.t.id === previousId && r !== row);
    current = ctx;
    return `<section class="av-picker" data-av-work="${escape(workId)}" data-av-current="${escape(row.t.id)}" data-av-layout="${row.compact ? "compact" : "ensemble"}"
      data-av-chosen="${escape(ctx.chosenId)}" data-av-previous="${escape(prior?.t.id)}" data-composition-id="${escape(workId)}" aria-label="Browse recordings">
      <div class="av-hero">
        <div class="av-wash" aria-hidden="true">${cover(ctx,row)}</div>${wave}
        <div class="av-feature">
          <div data-av-cover="${escape(row.t.id)}">${cover(ctx,row,true)}</div>
          <div class="av-copy">${ctx.single ? "" : `<div class="av-eyebrow">${escape(ctx.summary.description)}</div>`}
          <h1>${escape(standalone ? standalone.name : index.songTitle(workId,ctx.chosenId))}</h1><div class="av-byline">${byline(ctx,row,prior)}</div></div>
          <div class="av-rack" role="group" aria-label="Browse recordings and editions"${versions.length===1 ? " hidden" : ""}>${standalone ? "" : rack(ctx,row,prior)}</div>
        </div>
        <div class="av-edition" aria-live="polite" aria-atomic="true">${details(ctx,row)}</div>
      </div>
      <div class="av-grid">${credits(ctx,row,prior)}</div>
    </section>`;
  }

  function select(button, idOverride, choose = false) {
    const picker = button.closest(".av-picker"), ctx = current;
    if (ctx?.standalone) return;
    if (!picker || picker.dataset.avWork !== ctx?.workId) return;
    const row = ctx.rows.find(r => r.t.id === (idOverride || button.dataset.avSelect));
    const prior = ctx.rows.find(r => r.t.id === picker.dataset.avCurrent);
    if (!row || !prior) return;
    const find = selector => picker.querySelector(selector);
    const large = find("[data-av-cover]"), grid = find(".av-grid"), rack = find(".av-rack");
    const buttons = new Map(Array.from(rack.querySelectorAll("[data-av-select]"), b => [b.dataset.avSelect,b]));
    const selected = buttons.get(row.t.id);
    const next = buttons.get(row.primary.t.id), last = buttons.get(prior.primary.t.id);
    // Exact links can land on an edition inside Other interpretations.
    for (let detail = selected.closest("details"); detail; detail = detail.parentElement?.closest("details")) {
      if (rack.contains && !rack.contains(detail)) break;
      detail.open = true;
    }
    const motion = large.animate && !root.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // The initial sync only reveals the current edition. The default card
    // is not a deliberate selection until the visitor chooses it.
    if (row === prior && (!choose || ctx.chosenId === row.t.id)) return row.t.id;
    picker.dataset.avChosen = ctx.chosenId = row.t.id;
    const heading = find("h1");
    if (heading) heading.textContent = ctx.index.songTitle(ctx.workId,ctx.chosenId);
    if (row === prior) {
      const note = find(".ln-song");
      if (note && root.AtlasLiner) note.outerHTML = root.AtlasLiner.song(ctx.index,row.album,row.t.id);
      return row.t.id;
    }
    const positions = new Map();
    if (motion) for (const p of grid.querySelectorAll(".av-person"))
      positions.set(p.dataset.avPerson, p.getBoundingClientRect().top);
    const sleeve = large.getBoundingClientRect(), start = next.querySelector(".av-art").getBoundingClientRect();
    const from = last.getBoundingClientRect(), target = next.getBoundingClientRect();
    buttons.get(prior.t.id).setAttribute("aria-pressed", "false");
    selected.setAttribute("aria-pressed", "true");
    last.dataset.avActive = "false";
    next.dataset.avActive = "true";
    picker.dataset.avCurrent = large.dataset.avCover = row.t.id;
    picker.dataset.avLayout = row.compact ? "compact" : "ensemble";
    picker.dataset.avPrevious = prior.t.id;
    large.innerHTML = cover(ctx,row,true);
    const wash = find(".av-wash");
    // Retain only the most recently selected sleeve during a crossfade.
    const previousArt = motion && wash.lastElementChild;
    wash.innerHTML = cover(ctx,row);
    const incoming = wash.lastElementChild;
    find(".av-edition").innerHTML = details(ctx,row);
    const authors = find(".av-byline");
    if (authors) authors.innerHTML = byline(ctx,row,prior);
    grid.innerHTML = credits(ctx,row,prior);
    if (!motion || next === last) return row.t.id;
    function move(el, initial, duration, delay = 0) {
      return el.animate([initial, {transform:"none",opacity:1}], {duration,delay,fill:"backwards",easing:"cubic-bezier(.2,.72,.2,1)"});
    }
    function lift(el, origin, turn) {
      const end = el.getBoundingClientRect();
      if (!end.width || !origin.width) return;
      const x = origin.left - end.left + (origin.width-end.width)/2;
      const y = origin.top - end.top + (origin.height-end.height)/2;
      return move(el, {transform:`translate(${x}px,${y}px) scale(${origin.width/end.width}) rotate(${turn}deg)`}, 480);
    }
    lift(large.firstElementChild, start, 5);
    // The outgoing cover travels above the other choices.
    const ghost = last.querySelector(".av-art").cloneNode(true);
    const dest = last.querySelector(".av-art").getBoundingClientRect();
    const hero = find(".av-hero"), box = hero.getBoundingClientRect();
    hero.querySelector(".av-ghost")?.remove();
    if (dest.width) {
      ghost.classList.add("av-ghost");
      Object.assign(ghost.style,{position:"absolute",pointerEvents:"none",zIndex:2,width:dest.width+"px",height:dest.height+"px",
        top:(dest.top-box.top)+"px", left:(dest.left-box.left)+"px"});
      hero.append(ghost);
      const flight = lift(ghost,sleeve,-5);
      if (flight) flight.onfinish = flight.oncancel = () => ghost.remove();
      else ghost.remove();
    }
    if (from.width && Math.abs(from.top-target.top) < 1) move(next.querySelector(".av-marker"), {transform:`translate(${from.left-target.left}px,${from.bottom-target.bottom}px)`},360);
    move(find(".av-edition"), {opacity:.25, transform:"translateY(6px)"},320);
    if (previousArt && incoming) {
      previousArt.getAnimations().forEach(anim => anim.cancel());
      wash.prepend(previousArt);
      const fade = move(incoming, {opacity:0},420);
      fade.onfinish = fade.oncancel = () => previousArt.remove();
    }
    // A single bloom on the sleeve, always still at rest.
    const pulse = find(".av-lines");
    pulse.getAnimations?.().forEach(animation => animation.cancel());
    pulse.animate([{opacity:.07},{opacity:.45,offset:.45},{opacity:.21}], {duration:630});
    for (const path of picker.querySelectorAll(".av-lines path"))
      path.animate([{strokeDasharray:"1",strokeDashoffset:1},{strokeDasharray:"1",strokeDashoffset:0}],{duration:580});
    for (const p of grid.querySelectorAll(".av-person")) {
      const top = positions.get(p.dataset.avPerson);
      const rect = p.getBoundingClientRect();
      const delta = top - rect.top;
      move(p,Math.abs(delta) < rect.height / 2 ?
        {transform:`translateY(${delta}px)`} : {opacity:0},350);
      const badge = p.querySelector(".av-same");
      if (badge) move(badge,{opacity:0},220,110);
    }
    return row.t.id;
  }

  // Measure the actual rows rather than their positions in the roster. A
  // musician can lead to several suggestions, or to none on the next page.
  let observer, highlights;
  function connect(picker) {
    observer?.disconnect();
    highlights?.abort();
    picker?.querySelectorAll?.(".av-lit").forEach(p => p.classList.remove("av-lit"));
    const svg = picker?.querySelector(".av-map-lines");
    const panel = picker?.querySelector(".la-next");
    if (!svg || !panel || panel.dataset.recs !== picker.dataset.avCurrent) return;
    const credits = new Map([...picker.querySelectorAll("[data-av-person]")].map(p => [p.dataset.avPerson,p]));
    const rows = [...panel.querySelectorAll("[data-suggestion]")];
    const links = rows.flatMap(row => {
      const sleeve = row.querySelector(".la-art");
      if (!sleeve) return [];
      const people = [...row.querySelectorAll("[data-la-credit]")].filter(c => credits.has(c.dataset.laCredit));
      people.sort((a,b) => credits.get(a.dataset.laCredit).offsetTop - credits.get(b.dataset.laCredit).offsetTop);
      return people.map((credit,i) => {
        const id = credit.dataset.laCredit;
        return {row, person:credits.get(id), sleeve, credit, i, size:people.length,
          color:root.ListeningAtlas.members.find(p => p.id === id)?.color || "#7e968c"};
      });
    });
    highlights = new AbortController();
    const {signal} = highlights;
    function highlight() {
      const active = node => node.matches(":hover,:focus-within");
      const focused = links.filter(l => active(l.row) || active(l.person));
      const lit = new Set(focused.map(l => l.person));
      for (const person of credits.values()) person.classList.toggle("av-lit",lit.has(person));
      for (const link of links) {
        const on = focused.includes(link);
        link.credit.classList.toggle("av-lit",on && active(link.person));
        if (link.path) link.path.style.opacity = !focused.length || on ? "1" : ".17";
      }
    }
    for (const node of new Set(links.flatMap(l => [l.row,l.person])))
      for (const event of ["mouseenter","mouseleave","focusin","focusout"])
        node.addEventListener(event, () => queueMicrotask(() => !signal.aborted && highlight()), {signal});
    function draw() {
      const frame = svg.getBoundingClientRect();
      if (!frame.width) { svg.replaceChildren(); return; }
      svg.innerHTML = links.map(({person,sleeve,color,i,size,credit}) => {
        const a = person.getBoundingClientRect(), b = sleeve.getBoundingClientRect();
        // Read the final layout position, even while the credits slide in.
        const x = person.offsetLeft + person.offsetWidth + 4, y = person.offsetTop + a.height/2;
        const end = b.left - frame.left - 6, dest = b.top + b.height/2 - frame.top +
          (i - (size-1)/2) * Math.min(10,b.height/(size+1));
        const mid = (x+end)/2;
        return `<g data-av-thread="${escape(credit.dataset.laCredit)}"><path fill="none" stroke="${color}" stroke-width="2" d="M${x} ${y} C${mid} ${y} ${mid} ${dest} ${end} ${dest}"/></g>`;
      }).join("");
      links.forEach((link,i) => { link.path = svg.children[i]; });
      highlight();
    }
    if (root.ResizeObserver) {
      observer = new root.ResizeObserver(draw);
      observer.observe(svg);
      for (const node of [...credits.values(), ...panel.querySelectorAll(".la-choice,.la-section")]) observer.observe(node);
    }
    draw();
  }
  root.AtlasVersions = {render, select, compactCredit, connect, trackNumber, playerInfo};
  if (typeof module !== "undefined" && module.exports) module.exports = root.AtlasVersions;
})(typeof window !== "undefined" ? window : globalThis);
