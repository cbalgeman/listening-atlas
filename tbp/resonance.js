/* Travel between existing views. The player is outside every animated subtree.
   Keep positions only for the duration of one navigation, never in analytics. */
(function (root) {
  "use strict";
  const doc = root.document, atlas = root.ListeningAtlas;
  const reduce = root.matchMedia?.("(prefers-reduced-motion: reduce)");
  const ease = "cubic-bezier(.19,.78,.23,1)";
  const byId = id => atlas.members.find(p => p.id === id);
  const find = (s, node = doc) => node?.querySelector(s);
  const rect = node => node?.getBoundingClientRect();
  const visible = b => b?.width > 0 && b.height > 0 && b.bottom > 0 && b.top < root.innerHeight;
  const artwork = ".sleeve,.mf-sleeve";
  const clickable = "a[href^='#'],[data-mf-open],[data-mf-versions],[data-entity],[data-aj-next],[data-aj-return]";
  let index, pending, last, frame = 0, serial = 0;
  const layers = new Set(), animations = new Set();
  const enabled = () => !reduce?.matches && !!doc.body.animate;
  function clear() {
    ++serial;
    if (frame) root.cancelAnimationFrame(frame);
    for (const animation of animations) animation.cancel();
    for (const layer of layers) layer.remove();
    animations.clear(); layers.clear(); frame = 0;
  }
  function move(node, frames, duration, delay = 0, done) {
    if (!node || !enabled()) return;
    const a = node.animate(frames, {duration, delay, fill:"backwards", easing:ease});
    animations.add(a);
    a.onfinish = () => { animations.delete(a); done?.(); };
  }
  const waves = '<svg class="ar-waves" aria-hidden="true" viewBox="0 0 760 240" preserveAspectRatio="none">' +
    Array.from({length:18}, (_, i) =>
      `<path pathLength="1" d="M-5 ${97+9*i} C160 ${140+4*i} 245 ${-130+i*12} 396 ${29+8*i} S660 ${210-i*6} 778 ${91+i*8}"/>`).join("") + "</svg>";
  function artistHeader(entity, hasCareer, hasSongs) {
    const member = byId(entity.id);
    const performances = hasCareer ? `<button type="button" data-mf-action="career">${member ? "Career timeline" : "Performances"} ↓</button>` : "";
    const writing = hasSongs ? '<button type="button" data-mf-action="authored">Songwriting ↓</button>' : "";
    return `<header class="ar-hero" style="--ar-ink:${member?.color || "#e2ceaa"}">
      ${waves}${atlas.artistMark(entity.id)}
      <div><span class="ar-kind">${member ? "The Bad Plus" : "Selected credits"}</span>
      <h1 tabindex="-1">${esc(entity.name)}</h1>${member ? `<span>${esc(member.part)}</span>` : ""}
      ${member ? "" : '<span class="ar-scope">This partial discography follows connections to The Bad Plus and its members.</span>'}
      <nav class="ar-jumps" aria-label="Explore this musician">${member ? performances + writing : writing + performances}
      ${member ? `<a class="ar-together" href="#together?with=${member.key}">Played together →</a>` : ""}</nav></div>
    </header>`;
  }
  function entityId(node) {
    const d = node.dataset;
    const hash = node.getAttribute("href") || "";
    return d.mfOpen || d.mfVersions || d.entity || d.ajNext || d.arTarget ||
      atlas.destination(hash) || new URLSearchParams(hash.slice(1)).get("focus");
  }
  function artOf(node) {
    if (node?.matches(".la-album-row .la-song .mf-track-title[data-mf-version]"))
      return find("#focus-stage .la-record .la-cover");
    return find(artwork, node) || find("[data-av-cover] .av-art", node?.closest(".av-hero"))
      || find(artwork, node?.closest(".la-choice-row,.aj-side,.mf-version,.la-record"));
  }
  function origin(node, e) {
    const type = index.entity(entityId(node))?.type;
    const art = type === "person" ? null : artOf(node) ||
      (type === "composition" ? find(".ar-jacket .mf-sleeve") : null);
    const box = rect(art);
    if (visible(box)) return {box, art:art.cloneNode(true)};
    const b = rect(find(".av-name,strong", node) || node);
    return {box:node.classList.contains("at-hit") && e.clientX ? {left:e.clientX,top:e.clientY,width:1,height:1} : b};
  }
  function targetFor(id) {
    if (id === "opportunities") return find(".at-print");
    if (id === "discover") return find(".aj-stage");
    return find("#focus-stage .ar-mark,#focus-stage .ar-hero h1,#focus-stage .la-cover,#focus-stage [data-av-cover] .av-art,#focus-stage .ar-jacket .mf-sleeve,#focus-stage .mf-center h1");
  }
  function remember(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    const play = e.target.closest("[data-music-listen]");
    if (play && !play.closest("#music-player") && enabled()) {
      const nearby = artOf(play) || find(artwork,play.closest(".at-tune,.at-tracks>div,.mf-track-row,.la-version-row"));
      const box = visible(rect(nearby)) ? rect(nearby) : rect(play);
      clear();
      const token = serial;
      frame = root.requestAnimationFrame(() => {
        if (token !== serial || !enabled()) return;
        frame = 0;
        const end = find("#music-player:not([hidden]) .music-player-cover");
        const cover = end && (find(artwork,end) || end);
        if (cover) fly({box,art:cover.cloneNode(true),dock:true},end);
      });
      return;
    }
    const node = e.target.closest(clickable);
    if (!node) return;
    const id = entityId(node);
    if (!id || !index.entity(id)) return;
    clear();
    pending = enabled() ? {...origin(node, e), id, from:last, time:performance.now()} : null;
    const info = {id, route:location.hash, scroll:root.scrollY};
    // A native hash link has no focus-controller snapshot on the discovery page.
    if (last === "discover") info.expanded = find("#music-player")?.dataset.minimized === "false";
    history.replaceState({...history.state, atlasOrigin:info}, "");
  }
  function restore(e) {
    // A native fragment navigation may fire both popstate and hashchange.
    // Use the departing DOM here while its title and cover are still mounted.
    if (!enabled() || (pending && pending.from === last && performance.now()-pending.time < 800)) return;
    clear(); pending = null;
    const info = e.state?.atlasOrigin;
    if (!info || info.route !== location.hash || info.id !== last) return;
    const source = targetFor(last);
    pending = {reverse:true, id:last, box:rect(source),
      art:source?.matches(artwork) ? source.cloneNode(true) : null, time:performance.now()};
  }
  function layer(element) {
    element.setAttribute("aria-hidden","true");
    element.inert = true;
    layers.add(element); doc.body.append(element);
    return () => {element.remove(); layers.delete(element);};
  }
  function fly(source, end) {
    const b = source.box, a = source.art, to = rect(end);
    if (!visible(b) || !visible(to) || !a) return;
    const dx = b.left-to.left, dy = b.top-to.top;
    if (Math.abs(dx)+Math.abs(dy) < 4) return;
    const shell = doc.createElement("div");
    shell.className = "ar-flight";
    shell.dataset.direction = source.dock ? "player" : source.reverse ? "back" : "forward";
    Object.assign(shell.style, {
      left: `${to.left + (source.dock ? 0 : root.scrollX)}px`,
      top: `${to.top + (source.dock ? 0 : root.scrollY)}px`,
      width: `${to.width}px`,
      height: `${to.height}px`,
    });
    shell.append(a);
    const remove = layer(shell);
    const scale = b.width/to.width, sign = dx < 0 ? -1 : 1;
    move(shell, [
      {transform:`translate(${dx}px,${dy}px) scale(${scale})`},
      {transform:`translate(${dx*.39}px,${dy*.39-10}px) rotate(${sign*2.6}deg) scale(${scale*.39+.61})`,offset:.45},
      {transform:"none",opacity:1,offset:.87},{transform:"none",opacity:0}
    ],420,0,remove);
    move(end,[{opacity:.08},{opacity:.08,offset:.6},{opacity:1}],380);
  }
  function beam(from, to, color, reverse) {
    if (!visible(from) || !visible(to)) return;
    const ns = "http://www.w3.org/2000/svg", svg = doc.createElementNS(ns,"svg");
    svg.setAttribute("class","ar-beam");
    svg.dataset.direction = reverse ? "back" : "forward";
    const x = from.left+from.width/2, y=from.top+from.height/2, u=to.left+to.width/2, v=to.top+to.height/2;
    const remove = layer(svg);
    for(let i=-1;i<=1;i++){
      const p=doc.createElementNS(ns,"path");
      p.setAttribute("d",`M${x} ${y} C${x+64+i*21} ${y+(v-y)*.56} ${u-58+i*19} ${v+(y-v)*.55} ${u} ${v}`);
      p.setAttribute("stroke",color);p.setAttribute("pathLength","1");
      p.setAttribute("stroke-width",i ? "1.15":"2.3");
      svg.append(p);
      move(p,[{strokeDashoffset:".34",opacity:0},{opacity:i ? .7 : 1,offset:.24},{strokeDashoffset:"-1",opacity:0}],490,18*(i+1),i===1?remove:null);
    }
  }
  function animate(change,id) {
    const person = index.entity(change.id)?.type==="person";
    const target = targetFor(id);
    const link = change.reverse && [...doc.querySelectorAll("#focus-stage :is("+clickable+"),#content :is("+clickable+")")]
      .find(n=>entityId(n)===change.id && visible(rect(n)));
    if (change.reverse && !link) return;
    if (person) beam(change.box,rect(link || target), byId(change.id)?.color || "#d9b47e",change.reverse);
    else if (change.art) fly(change, link ? artOf(link) : target?.matches(artwork) ? target : null);
    const leading = change.reverse ? link : find(".ar-hero h1,.av-copy h1,.la-record h1,.mf-center h1");
    move(leading,[{opacity:.45,translate:change.reverse?"-9px 0":"9px 0"},{opacity:1,translate:"0px 0"}],240);
    if (!change.reverse) {
      move(find(".ar-mark"),[{opacity:.4,transform:"rotate(-14deg) scale(.91)"},{opacity:1,transform:"none"}],480);
      for (const [i,line] of [...doc.querySelectorAll(".ar-waves path")].entries())
        move(line,[{strokeDashoffset:"1"},{strokeDashoffset:"0"}],540,i*7);
    }
  }
  function paint(id) {
    last=id;
    const cover = find("#focus-stage .ar-jacket .mf-sleeve img,#focus-stage .la-cover img");
    const host = cover?.closest(".mf-map,.la-record");
    if (host && !find(".ar-wash",host)) {
      const wash = doc.createElement("span");
      wash.className = "ar-wash";
      wash.setAttribute("aria-hidden","true");
      const img = cover.cloneNode();
      img.alt = "";
      img.addEventListener("error",()=>wash.remove(),{once:true});
      wash.append(img);
      host.prepend(wash);
    }
    if (id === "discover" || id === "catalog") {
      const info = history.state?.atlasOrigin;
      if (info?.route === location.hash && Number.isFinite(info.scroll)) {
        if (id === "discover" && info.expanded && root.MusicPlayback.currentId()) root.MusicPlayback.minimize(false);
        root.scrollTo(0, info.scroll);
      }
    }
    if (!enabled()) { pending=null; return; }
    if (!pending) return;
    if (!pending.reverse && pending.id !== id) { pending=null; clear(); return; }
    // A filter, second click or another traversal invalidates the first flight.
    const token = ++serial;
    if (frame) root.cancelAnimationFrame(frame);
    frame=root.requestAnimationFrame(()=>{
      frame=0;
      if (!pending || token!==serial) return;
      const change=pending; pending=null;
      if (performance.now()-change.time < 1200) animate(change,id);
    });
  }
  function init(graph) {
    index=graph;
    doc.addEventListener("click",remember,true);
    root.addEventListener("popstate",restore);
    reduce?.addEventListener?.("change",()=>{ pending=null; clear(); });
    root.addEventListener("resize",()=>{pending=null; clear();});
  }
  root.AtlasResonance = {init,paint,artistHeader};
})(window);
