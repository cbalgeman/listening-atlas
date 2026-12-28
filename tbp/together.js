// One performer intersection for any subset of the six people on the sleeve.
// Member keys, project scope and release year are shareable. The player lives outside this view.
(function (root) {
  "use strict";
  const atlas = root.ListeningAtlas;
  const scopes = {all:"All projects", band:"The Bad Plus", outside:"Other projects"};
  const number = (n, singular, plural = singular+"s") => n+" "+(n===1 ? singular : plural);
  const keyList = players => players.map(p => p.key).join(",");
  const memberIds = new Set(atlas.members.map(p=>p.id));
  const pairPresets = new WeakMap();
  const joined = names => new Intl.ListFormat("en", {type:"conjunction"}).format(names);
  function selection(hash) {
    const params = new URLSearchParams(hash.split("?")[1] || "");
    const keys = new Set((params.get("with") || "").split(","));
    const players = atlas.members.filter(p=>keys.has(p.key));
    const scope = params.get("scope");
    const year = params.get("year");
    return {players,scope:players.length>=2 && Object.hasOwn(scopes,scope) ? scope : "all",
      ...(players.length>=2 && /^\d{4}$/.test(year) ? {year} : {})};
  }
  function address(players, scope, year) {
    return "#together" + (players.length ? "?with="+keyList(players) : "") +
      (players.length>=2 && scope!=="all" ? "&scope="+scope : "") +
      (players.length>=2 && /^\d{4}$/.test(year) ? "&year="+year : "");
  }
  const isBand = track => track.bands.some(b=>b.id===atlas.band);
  function find(index, players, scope) {
    const {recordings,releaseOnly} = index.playedTogether(players.map(p=>p.id));
    const groups = new Map();
    const matches = band => scope==="all" || band===(scope==="band");
    for (const t of recordings) {
      if (!matches(isBand(t))) continue;
      const album = t.representativeAlbum, key = album?.id || t.id;
      if (!groups.has(key)) groups.set(key, {id:key, album, tracks:[], date:album?.date || t.releaseDate || t.date});
      groups.get(key).tracks.push(t);
    }
    const rows = [...groups.values()];
    for (const row of rows) {
      // Prefer the usual program, then an edition containing every match.
      // Only already credited recording IDs may stand in for an alternate listing.
      const album = row.album && index.album(row.id);
      const groups = index.groupListings(row.tracks);
      const program = [album, ...(album?.editions || [])].find(issue => {
        if (!issue) return false;
        const available = new Set(issue.tracks.map(t=>t.id));
        return groups.every(list=>list.some(t=>available.has(t.id)));
      });
      row.edition = program && program !== album ? program : null;
      row.mixed = Boolean(album && !program);
      const order = new Map((program || album)?.tracks.map((t,i)=>[t.id,i]) || []);
      row.tracks = groups.map(list=>list.find(t=>order.has(t.id)) || list[0])
        .sort((a,b)=>(order.get(a.id) ?? Infinity)-(order.get(b.id) ?? Infinity));
    }
    for (const a of releaseOnly) {
      const band = index.billedArtists(a.id).some(b=>b.id===atlas.band);
      if (matches(band)) rows.push({id:a.id,album:a,date:a.date,tracks:[],band,outside:!band});
    }
    // Keep studio years in step with the printed sleeve and the home page.
    for (const row of rows) {
      const studio = atlas.studio.find(a=>a.id===row.id);
      if (studio && row.date?.slice(0,4)!==String(studio.year)) row.date = String(studio.year);
      if (row.tracks.length) {
        row.band = row.tracks.some(isBand);
        row.outside = row.tracks.some(t=>!isBand(t));
      }
    }
    return rows.sort((a,b)=>(a.date || "9999").localeCompare(b.date || "9999") || a.id.localeCompare(b.id));
  }
  function outsidePreset(index) {
    if (pairPresets.has(index)) return pairPresets.get(index);
    let best = {players:[], count:0};
    for (const [i,first] of atlas.members.entries()) {
      for (const second of atlas.members.slice(i+1)) {
        const players = [first,second];
        const count = find(index,players,"outside").reduce((n,row)=>n+row.tracks.length,0);
        if (count>best.count) best = {players,count};
      }
    }
    pairPresets.set(index,best);
    return best;
  }
  function neverInLineup(players) {
    return !atlas.lineups.some(ids=>players.every(player=>ids.some(i=>atlas.members[i].id===player.id)));
  }
  function lineupDates(index,players) {
    const official = index.relations.filter(r=>r.predicate==="member_of" && r.object===atlas.band &&
      r.detail?.membership_kind==="official" && index.documented(r));
    const arrivals = new Map();
    const tenures = [];
    for (const player of players) {
      const rows = official.filter(r=>r.subject===player.id).map(r=>r.detail);
      const begin = rows.find(r=>r.begin)?.begin;
      const end = rows.find(r=>r.end)?.end;
      if (end) {
        tenures.push(begin ? `${player.name} was in the band from ${begin.slice(0,4)} to ${end.slice(0,4)}.`
          : `${player.name} left the band in ${end.slice(0,4)}.`);
      } else if (begin && !rows.some(r=>r.founding_member)) {
        const date = /^\d{4}-\d{2}/.test(begin) ? new Intl.DateTimeFormat("en", {
          month:"long", year:"numeric", timeZone:"UTC"
        }).format(new Date(begin.slice(0,7)+"-01T00:00:00Z")) : begin.slice(0,4);
        if (!arrivals.has(date)) arrivals.set(date,[]);
        arrivals.get(date).push(player.name);
      }
    }
    return [...tenures,...[...arrivals].map(([date,names])=>`${joined(names)} joined in ${date}.`)].join(" ");
  }
  function outsideCollaborators(index,player) {
    const peers = new Map();
    const tracks = new Set(index.relations.filter(r=>r.subject===player.id && index.documentedPerformance(r) &&
      index.entity(r.object)?.type==="recording").map(r=>r.object));
    for (const id of tracks) {
      const track = index.track(id);
      if (isBand(track)) continue;
      for (const person of track.performers) {
        if (person.type!=="person" || memberIds.has(person.id)) continue;
        const credits = person.credits.filter(index.documentedPerformance);
        if (!credits.length) continue;
        if (!peers.has(person.id)) peers.set(person.id,{person,recordings:[]});
        peers.get(person.id).recordings.push({track,credits});
      }
    }
    return peers;
  }
  function witness(index,recordings,hasPlayer) {
    const choices = recordings.map(({track,credits})=>{
      const release = index.releaseForRecording(track);
      const position = release && index.album(release.id)?.tracks.find(row=>row.id===track.id)?.position;
      return {track,credits,year:/^\d{4}/.exec(track.date)?.[0],
        dateLabel:track.dateBasis==="session" ? "recorded" : "released",
        playable:Number(hasPlayer(track)), position:position ?? Number.MAX_SAFE_INTEGER};
    });
    return choices.sort((a,b)=>(a.year || "9999").localeCompare(b.year || "9999") ||
      b.playable-a.playable || a.position-b.position || a.track.id.localeCompare(b.track.id))[0];
  }
  function instrumentLabel(index,witnesses) {
    // Keep distinct parts separate. The focus index resolves documented drum credits.
    const parts = new Set(witnesses.flatMap(({credits})=>index.performanceParts(credits)
      .map(part=>part==="double bass" ? "bass" : part)));
    if (parts.size!==1) return "";
    const [part] = parts;
    return {bass:"bassist", drums:"drummer", guitar:"guitarist", piano:"pianist", percussion:"percussionist",
      saxophone:"saxophonist", "tenor saxophone":"tenor saxophonist", "alto saxophone":"alto saxophonist",
      trumpet:"trumpeter", clarinet:"clarinetist", vocals:"vocalist", conductor:"conductor"}[part] || "";
  }
  function linkingMusician(index,players,hasPlayer = track=>Boolean(root.AtlasListening?.listen(track))) {
    if (players.length!==2) return null;
    const [left,right] = players.map(player=>outsideCollaborators(index,player));
    const candidates = [...left].flatMap(([id,a])=>{
      const b = right.get(id);
      if (!b) return [];
      return [{person:a.person, sides:[a.recordings,b.recordings],
        smaller:Math.min(a.recordings.length,b.recordings.length), total:a.recordings.length+b.recordings.length}];
    });
    const winner = candidates.sort((a,b)=>b.smaller-a.smaller || b.total-a.total ||
      a.person.name.localeCompare(b.person.name) || a.person.id.localeCompare(b.person.id))[0];
    if (!winner) return null;
    const witnesses = winner.sides.map(side=>witness(index,side,hasPlayer));
    return {person:winner.person, instrument:instrumentLabel(index,witnesses), witnesses};
  }
  function emptyResult(index,players,scope) {
    if (scope==="band" && neverInLineup(players)) {
      const outside = find(index,players,"outside").reduce((n,row)=>n+row.tracks.length,0);
      const link = !outside && !find(index,players,"all").length && linkingMusician(index,players);
      const action = outside ? {scope:"outside", text:`See ${number(outside,"recording")} they made elsewhere`}
        : link ? {scope:"all", text:"See who links them"} : null;
      return {title:"Not in The Bad Plus together", text:lineupDates(index,players), action};
    }
    if (scope==="all" || !find(index,players,"all").length) {
      const link = linkingMusician(index,players);
      return {title:"No shared track in the Atlas", link,
        text:link ? `Outside the band, both have recorded with ${[link.instrument,link.person.name].filter(Boolean).join(" ")}.`
          : "No track here credits everyone selected."};
    }
    return {title:"No shared recordings documented", text:"Try All projects to include the rest of their work."};
  }
  // Keep the two lanes on one release-year scale. A hollow mark means the
  // musicians have album credits, but no track in common is documented.
  function timeline(rows) {
    const years = new Map();
    for (const row of rows) {
      const year = row.date?.slice(0,4);
      if (!/^\d{4}$/.test(year)) continue;
      if (!years.has(year)) years.set(year,{year,band:[],outside:[]});
      const point = years.get(year);
      if (row.band) point.band.push(row);
      if (row.outside) point.outside.push(row);
    }
    return [...years.values()].sort((a,b)=>a.year-b.year);
  }
  function career(points,year,scope) {
    if (points.length<2) return "";
    const first=points[0].year, last=points.at(-1).year;
    const offset = y=>100*(y-first)/(last-first);
    const active=points.findIndex(p=>p.year===year);
    const previous = active<0 ? last : points[active-1]?.year;
    const next = active<0 ? first : points[active+1]?.year;
    const lanes = ["band","outside"].filter(key=>scope==="all" || scope===key);
    const step = last-first>15 ? 5 : last-first>6 ? 2 : 1;
    const ticks=[first];
    for (let y=Math.ceil((+first+step*.7)/step)*step;last-y>=step*.7;y+=step) ticks.push(y);
    ticks.push(last);
    const middle=ticks.reduce((a,b)=>Math.abs(offset(b)-50)<Math.abs(offset(a)-50) ? b : a);
    let hollow = false;
    const marks = points.map((p,i)=>{
      const info = [p.year];
      const dots = lanes.map(key=>{
        const releases = p[key];
        if (!releases.length) return "<i></i>";
        const creditOnly = releases.every(r=>!r.tracks.length);
        hollow ||= creditOnly;
        info.push(scopes[key]+" · "+releases.map(r=>(r.album?.name || r.tracks[0].name)+
          (!r.tracks.length ? " (album credits only)" : "")).join(", "));
        return `<i class="tg-mark tg-${key}${creditOnly ? " tg-hollow" : ""}"></i>`;
      }).join("");
      const gap=Math.min(p.year-points[i-1]?.year || Infinity,points[i+1]?.year-p.year || Infinity);
      const text=esc(info.join(" · "));
      return `<button type="button" data-tg-point="${p.year}" title="${text}" aria-label="${text}"
        aria-pressed="${year===p.year}" tabindex="${i===Math.max(0,active)?0:-1}"
        style="left:${offset(p.year)}%;width:min(32px,${100*gap/(last-first)}%)">${dots}</button>`;
    }).join("");
    const arrow = (key,y,icon)=>`<button data-tg-step="${key}" aria-label="${key} release year${y ? " "+y : ""}"
      ${y ? 'data-tg-to="'+y+'"' : "disabled"}>${icon}</button>`;
    return `<section class="tg-career" aria-label="Career timeline by release year">
      <div class="tg-tools"><h3>Career timeline</h3>
        ${arrow("Previous",previous,"←")}
        <select data-tg-year aria-label="Release year"><option value="">All years</option>
          ${points.map(p=>`<option ${p.year===year?"selected":""}>${p.year}</option>`).join("")}</select>
        ${arrow("Next",next,"→")}</div>
      <div class="tg-plot">
        <div class="tg-lanes" aria-hidden="true">${lanes.map(k=>`<span>${scopes[k]}</span>`).join("")}</div>
        <div class="tg-axis" role="toolbar" aria-label="Filter releases by year">
          ${lanes.map(()=>"<div></div>").join("")}${marks}
          ${ticks.map(t=>`<small aria-hidden="true" class="${t===middle?"tg-middle":""}" style="left:${offset(t)}%">${t}</small>`).join("")}
        </div>
      </div>
      ${hollow ? '<small class="tg-caption">Hollow marks show album credits only.</small>' : ""}
    </section>`;
  }
  function releaseRow(index, row, open, players) {
    const {album, tracks, date, id} = row;
    const year = date?.slice(0,4) || "—";
    const albumLink = album ? focusLink(row.edition?.id || id) : "";
    const action = row.mixed ? "Browse editions" : row.edition?.date
      ? "Open "+row.edition.date.slice(0,4)+" edition" : "Open release";
    const title = album?.name || tracks[0].name;
    const billing = album ? index.billing(id) : tracks[0].artists.map(a=>a.name).join(" & ");
    const controls = tracks.map(t=>root.AtlasListening.listen(t));
    const direct = controls.filter(Boolean).length;
    const alternatives = tracks.map((t,i)=>{
      if (controls[i]) return "";
      const source = root.MusicPlayback.resolve(t.id);
      if (source?.match!=="track" || !source.editionMatch || source.streamable===false) return "";
      return `<button type="button" class="tg-edition" data-music-listen="${esc(t.id)}" aria-controls="music-player"
        aria-label="Open digital edition · ${esc(source.title)}" title="${esc(source.title)}">Digital edition</button>`;
    });
    const editions = alternatives.filter(Boolean).length;
    let fallback = "";
    let label = tracks.length ? number(tracks.length,"shared recording") : "Shared album credits only";
    if (direct<tracks.length) {
      const release = album && [row.edition?.id,id].find(k=>{
        const source = k && root.MusicPlayback.resolve(k);
        return source?.match==="album" && source.streamable!==false;
      });
      const hint = release ? "Album player only" : "No track links";
      label += " · "+(editions ? number(editions,"digital alternative") : direct ? direct+" linked" : hint);
      const leads = [id,...tracks.map(t=>t.id)].map(root.MusicPlayback.relatedLink).join("");
      const links = release ? `<button data-music-listen="${esc(release)}" aria-controls="music-player">Open album player</button>`
        : leads+root.MusicPlayback.searchLinks(id).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Search ${s.provider==="apple"?"Apple Music":"Spotify"} ↗</a>`).join("");
      const note = editions ? "Digital editions may differ in timing or title from the archived release."
        : direct ? "Some recordings have no direct link." : "No direct track links for this release.";
      fallback = `<aside class="tg-fallback">${note}<nav aria-label="More listening options for ${esc(title)}">${links}</nav></aside>`;
    }
    const projects = ["band","outside"].filter(key=>row[key]).map(key=>
      `<i aria-hidden="true" class="tg-mark tg-${key}${tracks.length?"":" tg-hollow"}"></i>`).join("");
    const summary = `<span class="tg-date"><time>${esc(year)}</time>${projects}</span>${coverTile(id,"tg-art")}
      <span class="tg-copy"><strong>${esc(title)}</strong><small>${esc(billing)}</small><span>${label}</span></span>`;
    if (!tracks.length) return `<a class="tg-release tg-album-only" href="${esc(albumLink)}">${summary}<b aria-hidden="true">↗</b></a>
      ${root.AtlasLiner?.song(index,album)||""}`;
    return `<details data-tg-release="${esc(id)}" ${open?"open":""}><summary class="tg-release">${summary}<b aria-hidden="true"></b></summary>
      ${root.AtlasLiner?.together(index,row,players,controls) || ""}
      <div class="tg-songs">${tracks.map((t,i)=>`<div><a href="${esc(focusLink(t.id))}">${esc(t.name)} ↗</a>
        ${controls[i] || alternatives[i]}${root.AtlasListening.saveButton(t)}</div>`).join("")}${fallback}
      ${albumLink ? `<a class="tg-more" href="${esc(albumLink)}">${esc(action)} ↗</a>` : ""}</div></details>`;
  }
  function lineup(people,label,scope="all") {
    return `<button type="button" class="tg-lineup" data-tg-preset="${keyList(people)}" data-tg-preset-scope="${scope}">
      <small>${esc(label)}</small>${people.map(p=>`<span>${atlas.voiceDot(p.id)} ${esc(p.name)}</span>`).join("")}
      <b aria-hidden="true">→</b></button>`;
  }
  function emptyBody({text,action,link},players) {
    return `${text ? `<p>${esc(text)}</p>` : ""}
      ${action ? `<button type="button" class="tg-empty-action" data-tg-open-scope="${action.scope}">${action.text}
        <span aria-hidden="true">→</span></button>` : ""}
      ${link ? `<div class="tg-linking">${link.witnesses.map(({track,year,dateLabel},i)=>
        root.AtlasListening.suggestionRow(track, players[i].name + (year ? ` · ${dateLabel} ${year}` : ""))).join("")}</div>` : ""}`;
  }
  function results(index, {players,scope,year}) {
    if (players.length<2) {
      const selected = players[0];
      const groups = atlas.lineups.map((ids,era)=>({
        people:ids.map(i=>atlas.members[i]), years:atlas.studio.filter(a=>a.era===era).map(a=>a.year)
      })).filter(g=>!selected || g.people.includes(selected));
      const outside = selected ? null : outsidePreset(index);
      return `<h2>${selected ? "Who played with "+esc(selected.name)+"?" : "Start with a lineup"}</h2>
        ${selected ? "<p>Choose another musician or try a lineup.</p>" : ""}
        ${groups.map(({people,years})=>lineup(people,`Studio albums · ${years[0]}–${years.at(-1)}`)).join("")}
        ${outside?.count ? lineup(outside.players,"Outside the band","outside") : ""}`;
    }
    const all = find(index,players,scope);
    const points = timeline(all);
    if (points.length<2 || !points.some(p=>p.year===year)) year = undefined;
    const rows = year ? all.filter(row=>row.date?.slice(0,4)===year) : all;
    const count = rows.reduce((n,g)=>n+g.tracks.length,0);
    const section = year ? "Released in "+year : points.length===1 && rows.every(r=>r.date)
      ? points[0].year+" · "+["band","outside"].filter(k=>points[0][k].length).map(k=>scopes[k]).join(" & ") : "By release year";
    const people = players.map(p=>`<a href="#${p.key}">${esc(p.name)}</a>`).join(" · ");
    const empty = rows.length ? null : emptyResult(index,players,scope);
    const title = empty?.title || (count ? number(count,"shared recording") : year ? "Album credits in "+year : "No shared recordings documented");
    return `<h2>${title}</h2>
      <div class="tg-people">${people}</div>
      <div class="tg-filter" role="group" aria-label="Filter by project">${Object.entries(scopes).map(([value,title])=>
        `<button data-tg-scope="${value}" aria-pressed="${scope===value}">${title}</button>`).join("")}</div>
      ${career(points,year,scope)}
      ${empty ? emptyBody(empty,players) : `<div class="tg-shared"><h3>${esc(section)}</h3>
        ${rows.map(row=>releaseRow(index,row,rows.length===1,players)).join("")}
        <button class="tg-edit" data-tg-edit>Back to musicians ↑</button></div>`}`;
  }
  function render(index) {
    const state = selection(location.hash);
    return `<section class="tg-page" aria-labelledby="tg-title">
      <div class="tg-pick"><a class="tg-home" href="#opportunities">← The Bad Plus</a>
      <h1 id="tg-title" tabindex="-1">Played together</h1>
      <p>Choose two or more musicians to hear where they played together, in the band and beyond.</p>
      <div class="tg-keys" role="group" aria-label="Choose musicians">${atlas.members.map(m=>
        `<button type="button" data-tg-key="${m.key}" aria-pressed="${state.players.includes(m)}" style="--ink-color:${m.color}">
         ${atlas.voiceDot(m.id)}<span>${esc(m.name)}</span><i aria-hidden="true"></i></button>`).join("")}</div>
      <button class="tg-clear" data-tg-clear ${state.players.length ? "" : "disabled"}>Clear selection</button></div>
      <div class="tg-results" aria-labelledby="tg-title">${results(index,state)}</div>
      <span class="tg-status" role="status" aria-live="polite"></span></section>`;
  }
  function wire(container,index) {
    const page = container.querySelector(".tg-page");
    const panel = page.querySelector(".tg-results");
    const heading = page.querySelector("h1");
    const state = selection(location.hash);
    const saved = history.state?.together;
    if (saved?.hash === location.hash) {
      for (const row of panel.querySelectorAll("details[data-tg-release]")) row.open = saved.open.includes(row.dataset.tgRelease);
      window.scrollTo(0,saved.scroll);
      const targets=[...panel.querySelectorAll("a")].filter(a=>a.hash===saved.target);
      const same=targets.find(a=>a.hasAttribute("data-tg-start")===Boolean(saved.start)
        && a.closest("[data-tg-release]")?.dataset.tgRelease===saved.release);
      (same || targets[0])?.focus({preventScroll:true});
    } else heading.focus({preventScroll:true});
    function focusResults() {
      const title=panel.querySelector("h2");
      title.tabIndex=-1;
      title.focus({preventScroll:true});
      title.scrollIntoView({block:"nearest"});
    }
    function update(year,focusTarget) {
      state.year=year;
      history.replaceState({...history.state,together:null,atlasOrigin:null},"",address(state.players,state.scope,year));
      panel.innerHTML = results(index,state);
      if (focusTarget) {
        const control=panel.querySelector(focusTarget);
        if (control?.matches("[data-tg-point]") && control.tabIndex<0) {
          panel.querySelector('[data-tg-point][tabindex="0"]').tabIndex=-1;
          control.tabIndex=0;
        }
        (control?.disabled ? panel.querySelector("[data-tg-year]") : control)?.focus({preventScroll:true});
      }
      if (year && window.innerWidth<=900 && panel.getBoundingClientRect().top>window.innerHeight*.25)
        panel.scrollIntoView({block:"start"});
      page.querySelector('[role="status"]').textContent =
        panel.querySelector("h2").textContent + (year && panel.querySelector("details[data-tg-release]") ? " in "+year : "");
      root.AtlasListening.refresh();
      root.MusicPlayback.syncComposition();
    }
    page.addEventListener("change",event=>{
      if (event.target.matches("[data-tg-year]")) update(event.target.value,"[data-tg-year]");
    });
    page.addEventListener("keydown",event=>{
      if (!event.target.matches("[data-tg-point]")) return;
      const points=[...panel.querySelectorAll("[data-tg-point]")];
      const at=points.indexOf(event.target);
      const to={ArrowRight:at+1,ArrowLeft:at-1,Home:0,End:points.length-1}[event.key];
      if (!Number.isInteger(to)) return;
      event.preventDefault();
      const target=points[(to+points.length)%points.length];
      event.target.tabIndex=-1;
      target.tabIndex=0;
      target.focus();
    });
    page.addEventListener("click",event=>{
      const link = event.target.closest("a");
      if (link?.hash && link.target!=="_blank") {
        const open = [...panel.querySelectorAll("details[data-tg-release][open]")].map(el=>el.dataset.tgRelease);
        const start=link.hasAttribute("data-tg-start");
        const release=link.closest("[data-tg-release]")?.dataset.tgRelease;
        history.replaceState({...history.state,together:{open,hash:location.hash,scroll:scrollY,target:link.hash,start,release}},"");
        return;
      }
      const button = event.target.closest("button");
      if (!button) return;
      const d = button.dataset;
      if (d.mfOpen && button.closest(".tg-linking")) {
        root.AtlasNavigation.open(focusLink(d.mfOpen,{scope:"all", version:d.mfVersion}));
        return;
      }
      if (d.tgOpenScope) {
        state.scope=d.tgOpenScope;
        update("");
        focusResults();
        return;
      }
      if (d.tgPoint) return update(d.tgPoint===state.year ? "" : d.tgPoint,'[data-tg-point="'+d.tgPoint+'"]');
      if (d.tgTo) return update(d.tgTo,'[data-tg-step="'+d.tgStep+'"]');
      if ("tgEdit" in d) {
        page.querySelector("[data-tg-key]").focus({preventScroll:true});
        heading.scrollIntoView({block:"start"});
        return;
      }
      if (d.tgKey) {
        state.players = atlas.members.filter(p=>p.key===d.tgKey ? !state.players.includes(p) : state.players.includes(p));
      } else if (d.tgPreset) state.players = selection("#together?with="+d.tgPreset).players;
      else if ("tgClear" in d) state.players = [];
      else if (d.tgScope) state.scope = d.tgScope;
      else return;
      if (d.tgPreset) state.scope=d.tgPresetScope;
      if (state.players.length < 2) state.scope="all";
      for (const el of page.querySelectorAll("[data-tg-key]"))
        el.setAttribute("aria-pressed",state.players.some(p=>p.key===el.dataset.tgKey));
      page.querySelector(".tg-clear").disabled = state.players.length===0;
      update("",d.tgScope && '[data-tg-scope="'+d.tgScope+'"]');
      if ("tgClear" in d) page.querySelector("[data-tg-key]").focus({preventScroll:true});
      if (d.tgPreset) focusResults();
    });
  }
  root.AtlasTogether = {render, wire, find, selection, address, timeline, outsidePreset, linkingMusician, emptyResult};
  if (typeof module!=="undefined" && module.exports) module.exports=root.AtlasTogether;
})(typeof window!=="undefined" ? window : globalThis);
