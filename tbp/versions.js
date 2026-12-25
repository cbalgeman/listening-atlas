/* A composition page has one picker. Browsing it never moves the audio queue. */
(function (root) {
  "use strict";
  const escape = s => String(s ?? "").replace(/[&<>"']/g, c =>
    ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
  const people = t => t?.performers.filter(p => p.type === "person") || [];
  const wave = '<svg class="av-lines" aria-hidden="true" viewBox="0 0 760 300" preserveAspectRatio="none">' +
    Array.from({length:19}, (_, i) => `<path pathLength="1" d="M-4 ${120+i*11} C160 ${180+i*5} 245 ${-170+i*15} 396 ${35+i*10} S660 ${260-i*8} 778 ${112+i*10}"/>`).join("") + '</svg>';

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
    const year = (album?.date || t.releaseDate || t.date || "").slice(0,4);
    const note = t.workMatch?.matchStatus === "inferred" ? "Probable composition match"
      : t.workMatch?.matchStatus !== "documented" ? "Unconfirmed match" : "";
    const caption = [name, album?.name, year, t.editionHint, note].filter(Boolean).join(" · ");
    return {t, album, cover, billing, name, source, year, note, caption};
  }
  function link(ctx, entity, text = entity.name) {
    return `<a href="${escape(ctx.href(entity.id))}">${escape(text)}</a>`;
  }
  function cover(ctx, row, large = false) {
    return ctx.tile(row.cover, "av-art", large);
  }
  function controls(ctx, row) {
    const {source, t, caption} = row;
    if (source?.match !== "track" || source.editionMatch || source.streamable === false)
      return link(ctx, t, "Listening options ↗");
    const action = ctx.audio?.listenAction?.(t.id) || { label:"Open player", description:"Open player for" };
    return `<button class="av-play" type="button" data-music-listen="${escape(t.id)}" data-version-listen
      data-version-caption="${escape(caption)}" aria-controls="music-player"
      aria-label="${action.description} ${escape(t.name)} · ${escape(caption)}">${action.direct ? '<span aria-hidden="true">▶</span> ' : ""}<b>${action.label}</b><b>In player</b></button>`;
  }
  function details(ctx, row) {
    const {t, album, name, billing, year, note} = row;
    const by = billing.length ? billing.map(p => link(ctx,p)).join(" &amp; ") : escape(name);
    const meta = [by, escape(t.editionHint), note].filter(Boolean).join(" · ");
    return `<div aria-live="polite" aria-atomic="true"><strong>${link(ctx, album || t)} ↗</strong>
      <small>${meta}</small></div><em>${escape(year)}</em>${controls(ctx, row)}`;
  }
  // A partial roster is never described as a solo performance. Fold the
  // single visible player into the header only when no other credit is lost.
  function compactCredit(index, engine, track) {
    if (!engine || people(track).length !== 1 || index.albumPersonnel(track).length) return;
    const credits = engine.recordingCredits(track.id);
    if (credits.length === 1 && credits[0].part && credits[0].person.id === people(track)[0].id)
      return credits[0];
  }
  function byline(ctx, row, prior) {
    const inline = row.compact;
    const writers = ctx.song.writers;
    const written = writers.length && !(inline?.writing && writers.every(p => p.id === inline.person.id))
      ? "Written by " + writers.map(p => link(ctx,p)).join(", ") : "";
    if (!inline) return written;
    const {person,displayRole} = inline;
    const shared = people(prior?.t).some(p => p.id === person.id);
    const also = prior?.year && prior.year !== row.year ? "Also in " + prior.year : "Also on previous selection";
    return written + `<div class="av-inline"><a href="${escape(ctx.href(person.id))}">
      ${root.ListeningAtlas?.voiceDot?.(person.id) || ""}${escape(person.name)} · ${escape(displayRole)} ↗</a>
      ${shared ? `<span>${escape(also)}</span>` : ""}</div>`;
  }
  function credits(ctx, row, prior) {
    const {t} = row;
    const direct = people(t), album = ctx.index.albumPersonnel(t);
    const suggestions = ctx.fromVersion?.(t, ctx.versions) || "";
    const more = `<div class="av-record">${link(ctx,t,"Recording details ↗")}</div>`;
    if (row.compact) return `<div class="av-next">${suggestions}${more}</div>`;
    const roles = new Map((ctx.engine?.recordingCredits(t.id) || []).map(c => [c.person.id,c]));
    // Keep shared musicians in their previous slots when possible. An absent
    // credit is not proof that a musician joined or left a lineup.
    const old = prior ? prior.order || people(prior.t) : [];
    const ordered = direct.slice();
    old.forEach((p, i) => {
      const pos = ordered.findIndex(q => q.id === p.id);
      if (pos >= 0 && i < ordered.length) [ordered[i], ordered[pos]] = [ordered[pos], ordered[i]];
    });
    row.order = ordered;
    const also = prior?.year && prior.year !== row.year ? "Also in " + prior.year : "Also on previous selection";
    function person(p, shared, onAlbum = false) {
      const credit = !onAlbum && roles.get(p.id);
      const instruments = (credit?.parts || p.instruments || []).filter(Boolean).map(s =>
        s === "drums (drum set)" ? "drums" : s === "membranophone" ? "percussion" : s);
      const played = instruments.filter(i => i !== "percussion" || !instruments.includes("drums")).join(", ");
      const role = [played || credit?.part, credit?.writing].filter(Boolean).join(" · ");
      return `<a class="av-person" ${credit?.part ? 'data-av-performer ' : ''}${onAlbum ? "data-av-album-person" : "data-av-person"}="${escape(p.id)}" href="${escape(ctx.href(p.id))}">
        ${root.ListeningAtlas?.voiceDot?.(p.id) || ""}<span><b class="av-name">${escape(p.name)}</b>
        ${role ? `<small>${escape(role)}</small>` : ""}</span>
        ${shared ? `<span class="av-same">${escape(also)}</span>` : ""}<span aria-hidden="true">↗</span></a>`;
    }
    const heading = t.personnelComplete ? "On this recording" : "Selected track credits";
    const writers = [...roles.values()].filter(c => c.writing && !direct.some(p => p.id === c.person.id)).map(c => c.person);
    return `<div class="av-roster"><h2>${heading}</h2>${ordered.map(p => person(p, old.some(q => q.id === p.id))).join("") ||
      "<p>Individual performers haven’t been documented for this track.</p>"}
      ${writers.map(p => person(p,false)).join("")}
      ${album.length ? `<h3>Album credits</h3><p>These credits don’t specify tracks.</p>${album.map(p => person(p, false,true)).join("")}` : ""}
      ${more}</div>
      <div class="av-next">${suggestions}</div>
      <svg class="av-map-lines" aria-hidden="true"></svg>`;
  }
  function rack(ctx, active) {
    const years = new Map();
    for (const {year} of ctx.rows) years.set(year, (years.get(year) || 0) + 1);
    return ctx.rows.map((row,i) => {
      const suffix = years.get(row.year) > 1 ? " · " + (i + 1) : "";
      const label = `${i+1} of ${ctx.rows.length} · ${row.t.name} · ${row.caption}`;
      return `<button type="button" data-av-select="${escape(row.t.id)}" aria-pressed="${row === active}"
        aria-label="${escape(label)}" title="${escape(label)}">${cover(ctx,row)}
        <span>${escape(row.year || "Undated")}${suffix}</span><i aria-hidden="true"></i></button>`;
    }).join("");
  }

  let current;
  function render(options) {
    const {index, workId, selectedId, previousId} = options;
    const song = index.song(workId);
    if (song?.type !== "composition") return "";
    const filter = options.versions && new Set(options.versions.map(t => t.id));
    const versions = song.interpretations.filter(t => !filter || filter.has(t.id));
    if (!versions.length) return "";
    const ctx = {...options, versions, song, audio:options.audio || root.MusicPlayback,
      tile:options.tile || root.coverTile, href:options.href || root.focusLink};
    ctx.rows = versions.map(t => ({...edition(ctx,t),compact:compactCredit(index, ctx.engine, t)}));
    const row = ctx.rows.find(r => r.t.id === selectedId) ||
      ctx.rows.find(r => r.t.workMatch?.originalArtist) || ctx.rows[0];
    const prior = ctx.rows.find(r => r.t.id === previousId && r !== row);
    current = ctx;
    const n = versions.length, label = song.includesEditionListings ? "listing" : "recording";
    return `<section class="av-picker" data-av-work="${escape(workId)}" data-av-current="${escape(row.t.id)}" data-av-layout="${row.compact ? "compact" : "ensemble"}"
      data-av-previous="${escape(prior?.t.id)}" data-composition-id="${escape(workId)}" aria-label="Browse recordings">
      <div class="av-hero">
        <div class="av-wash" aria-hidden="true">${cover(ctx,row)}</div>${wave}
        <div class="av-feature">
          <div data-av-cover="${escape(row.t.id)}">${cover(ctx,row,true)}</div>
          <div class="av-copy"><div class="av-eyebrow">${n} ${label}${n > 1 ? "s" : ""}</div>
          <h1>${escape(song.name)}</h1><div class="av-byline">${byline(ctx,row,prior)}</div></div>
          <div class="av-rack" role="group" aria-label="Browse by edition year"${n===1 ? " hidden" : ""}>${rack(ctx,row)}</div>
        </div>
        <div class="av-edition">${details(ctx,row)}</div>
      </div>
      <div class="av-grid">${credits(ctx,row,prior)}</div>
    </section>`;
  }

  function select(button, idOverride) {
    const picker = button.closest(".av-picker"), ctx = current;
    if (!picker || picker.dataset.avWork !== ctx?.workId) return;
    const row = ctx.rows.find(r => r.t.id === (idOverride || button.dataset.avSelect));
    const prior = ctx.rows.find(r => r.t.id === picker.dataset.avCurrent);
    if (!row || !prior) return;
    const find = selector => picker.querySelector(selector);
    const large = find("[data-av-cover]"), grid = find(".av-grid"), strip = find(".av-rack");
    const buttons = Array.from(strip.querySelectorAll("button"));
    const next = buttons.find(b => b.dataset.avSelect === row.t.id);
    const last = buttons.find(b => b.dataset.avSelect === prior.t.id);
    const motion = large.animate && !root.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const to = next.getBoundingClientRect(), visible = strip.getBoundingClientRect();
    if (to.left < visible.left || to.right > visible.right)
      strip.scrollLeft += to.left - visible.left - (strip.clientWidth - to.width)/2;
    if (row === prior) return row.t.id;
    const positions = new Map();
    if (motion) for (const p of grid.querySelectorAll(".av-person"))
      positions.set(p.dataset.avPerson, p.getBoundingClientRect().top);
    const sleeve = large.getBoundingClientRect(), start = next.querySelector(".av-art").getBoundingClientRect();
    const from = last.getBoundingClientRect(), target = next.getBoundingClientRect();
    last.setAttribute("aria-pressed", "false");
    next.setAttribute("aria-pressed", "true");
    picker.dataset.avCurrent = large.dataset.avCover = row.t.id;
    picker.dataset.avLayout = row.compact ? "compact" : "ensemble";
    picker.dataset.avPrevious = prior.t.id;
    large.innerHTML = cover(ctx,row,true);
    find(".av-wash").innerHTML = cover(ctx,row);
    find(".av-edition").innerHTML = details(ctx,row);
    const authors = find(".av-byline");
    if (authors) authors.innerHTML = byline(ctx,row,prior);
    grid.innerHTML = credits(ctx,row,prior);
    if (!motion) return row.t.id;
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
    // The outgoing cover travels above the scrolling strip, outside its clip.
    const ghost = last.querySelector(".av-art").cloneNode(true);
    const dest = last.querySelector(".av-art").getBoundingClientRect();
    const hero = find(".av-hero"), box = hero.getBoundingClientRect();
    hero.querySelector(".av-ghost")?.remove();
    if (dest.left >= visible.left && dest.right <= visible.right) {
      ghost.classList.add("av-ghost");
      Object.assign(ghost.style,{position:"absolute",pointerEvents:"none",zIndex:2,width:dest.width+"px",
        top:(dest.top-box.top)+"px", left:(dest.left-box.left)+"px"});
      hero.append(ghost);
      const flight = lift(ghost,sleeve,-5);
      if (flight) flight.onfinish = flight.oncancel = () => ghost.remove();
      else ghost.remove();
    }
    move(next.querySelector("i"), {transform:`translateX(${from.left-target.left}px)`},360);
    move(find(".av-edition"), {opacity:.25, transform:"translateY(6px)"},320);
    move(find(".av-wash .av-art"), {opacity:0},420);
    // A single bloom on the sleeve, always still at rest.
    const pulse = find(".av-lines");
    pulse.getAnimations?.().forEach(animation => animation.cancel());
    pulse.animate([{opacity:.07},{opacity:.45,offset:.45},{opacity:.21}], {duration:630});
    for (const path of picker.querySelectorAll(".av-lines path"))
      path.animate([{strokeDasharray:"1",strokeDashoffset:1},{strokeDasharray:"1",strokeDashoffset:0}],{duration:580});
    for (const p of grid.querySelectorAll(".av-person")) {
      const top = positions.get(p.dataset.avPerson);
      move(p,top == null ? {transform:"translateX(18px)",opacity:0} :
        {transform:`translateY(${top-p.getBoundingClientRect().top}px)`},350);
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
    const links = [...panel.querySelectorAll("[data-suggestion][data-member]")].map(row => ({
      row, person:credits.get(row.dataset.member), sleeve:row.querySelector(".la-art"),
      color:root.ListeningAtlas.members.find(p => p.id === row.dataset.member)?.color || "#7e968c"
    })).filter(link => link.person && link.sleeve);
    highlights = new AbortController();
    const {signal} = highlights;
    function highlight() {
      for (const person of credits.values())
        person.classList.toggle("av-lit", links.some(link => link.person === person && link.row.matches(":hover,:focus-within")));
    }
    for (const {row} of links)
      for (const event of ["mouseenter","mouseleave","focusin","focusout"]) row.addEventListener(event,highlight,{signal});
    highlight();
    function draw() {
      const frame = svg.getBoundingClientRect();
      if (!frame.width) return;
      const paths = links.map(({person,sleeve,color}) => {
        const a = person.getBoundingClientRect(), b = sleeve.getBoundingClientRect();
        // Read the final layout position, even while the credits slide in.
        const x = person.offsetLeft + person.offsetWidth + 4, y = person.offsetTop + a.height/2;
        const end = b.left - frame.left - 6, dest = b.top + b.height/2 - frame.top;
        const mid = (x+end)/2;
        return [-1,0,1].map(k => `<path fill="none" stroke="${color}" stroke-width="1.4" d="M${x} ${y} C${mid} ${y+14*k} ${mid} ${dest-14*k} ${end} ${dest}"/>`).join("");
      });
      svg.innerHTML = paths.join("");
    }
    if (root.ResizeObserver) {
      observer = new root.ResizeObserver(draw);
      observer.observe(svg);
      for (const node of [...credits.values(), ...panel.querySelectorAll(".la-choice,.la-section")]) observer.observe(node);
    }
    draw();
  }
  root.AtlasVersions = {render, select, compactCredit, connect};
  if (typeof module !== "undefined" && module.exports) module.exports = root.AtlasVersions;
})(typeof window !== "undefined" ? window : globalThis);
