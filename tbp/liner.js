// A release credit can connect two albums. Only a recording credit can connect two performances.
(function(root){
  "use strict";
  const caches = new WeakMap();
  const coverLoops = new WeakMap();
  const list = new Intl.ListFormat("en", {type:"conjunction", style:"long"});
  const year = a => /^\d{4}/.exec(a?.date)?.[0] || "";
  // Exclude likely reissues, without treating a similar title as an identity.
  const titleKey = a => a.name.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
  const skip = new Set(["compilation","playlist","broadcast","bootleg"]);
  const add = (map,id,v) => {
    if (!map.has(id)) map.set(id,new Set());
    map.get(id).add(v);
  };
  function graph(index) {
    if (caches.has(index)) return caches.get(index);
    const byTrack = new Map(), onAlbum = new Map(), works = new Map(), billed = new Map();
    const people = new Map(), members = new Map(root.ListeningAtlas.members.map(m=>[m.id,m]));
    const trackBilling = new Map(), groups = new Map();
    const cards = new Map(index.albums.map(a=>[a.id,a]));
    // Index only the small columns needed to rank candidates. Check the visible
    // edition for the final choice before showing an observation.
    for (const r of index.relations) {
      const {subject:s,object:o,predicate:p}=r;
      if (p==="has_track" && index.documented(r)) add(byTrack,o,index.familyOf(s));
      else if (p==="appears_on" && index.documented(r)) add(byTrack,s,index.familyOf(o));
      else if (p==="primary_artist" && index.documented(r)) {
        if(cards.has(index.familyOf(o))) add(billed,s,index.familyOf(o));
        else if(members.has(s) && index.entity(o)?.type==="recording") add(trackBilling,o,s);
      }
      else if(p==="member_of" && members.has(s) && index.documented(r)) add(groups,o,s);
      else if (p==="performance_of" && index.documented(r)) add(works,s,o);
      else if (index.entity(s)?.type==="person" && index.documentedPerformance(r))
        add(people,o,s);
    }
    const workAlbums = new Map();
    for (const [object,ids] of people) {
      for (const a of byTrack.get(object) || [index.familyOf(object)]) {
        if (cards.has(a)) for(const id of ids) add(onAlbum,id,a);
      }
    }
    for(const [tid,ids] of works) for(const a of byTrack.get(tid)||[])
      for(const id of ids) add(workAlbums,id,a);
    const profiles = new Map();
    function profile(a) {
      if (profiles.has(a.id)) return profiles.get(a.id);
      const persons = new Set(), pieces = new Map(), artists = new Set();
      for(const p of a.releasePerformers)
        if (p.type==="person" && p.credits.some(index.documentedPerformance)) persons.add(p.id);
      for(const t of a.tracks) {
        for(const id of people.get(t.id)||[]) persons.add(id);
        for(const id of works.get(t.id)||[]) if(!pieces.has(id)) pieces.set(id,t);
      }
      for(const p of a.primaryArtists) if(billed.get(p.id)?.has(a.familyId)) artists.add(p.id);
      const result={persons,pieces,artists};
      profiles.set(a.id,result);
      return result;
    }
    const related = new Map();
    function connection(a) {
      if (related.has(a.id)) return related.get(a.id);
      const from=profile(a), ranks=new Map(), band=root.ListeningAtlas.band;
      function vote(ids,score) {
        for(const id of ids||[]) if(id!==a.familyId && cards.has(id))
          ranks.set(id,(ranks.get(id)||0)+score);
      }
      for(const id of from.persons) vote(onAlbum.get(id),members.has(id)?35:9);
      for(const id of from.pieces.keys()) vote(workAlbums.get(id),75);
      for(const id of from.artists) vote(billed.get(id),4);
      for (const [id,score] of ranks) {
        const other=cards.get(id);
        if((skip.has(other.releaseType) && other.releaseType!=="compilation") || titleKey(a)===titleKey(other)) {
          ranks.delete(id);
          continue;
        }
        const crosses=from.artists.has(band)!==Boolean(billed.get(band)?.has(id));
        const outside=from.artists.has(band) && crosses;
        const distance=year(a)&&year(other) ? Math.abs(year(a)-year(other)) : 0;
        ranks.set(id,score+(outside?46:crosses?10:0)+Math.min(12,distance/2)
          +(index.archive.listeningNotes?.[id]?5:0)+(root.albumArtwork?.[id]?.url?14:0)
          -(other.releaseType==="compilation"?1000:0));
      }
      const order=[...ranks].sort(([id,x],[k,y])=>y-x || id.localeCompare(k));
      let choice=null,backup=null;
      for (const [id] of order) {
        const family=index.album(id);
        if(!family) continue;
        // A bonus cut may exist only on another edition. Land on that exact
        // tracklist. Compilations qualify only through a documented work.
        const versions=family.allTracks.filter(t=>!a.allTracks.some(x=>x.id===t.id)
          && [...(works.get(t.id)||[])].some(w=>from.pieces.has(w)));
        const issue=versions.length && !family.tracks.some(t=>versions.some(x=>x.id===t.id))
          && family.editions.find(e=>e.tracks.some(t=>versions.some(x=>x.id===t.id)));
        const other=issue ? index.album(issue.id) : family;
        if(!other?.tracks.length) continue;
        const to=profile(other);
        const shared=[...from.persons].filter(p=>to.persons.has(p))
          .sort((p,q)=>Number(members.has(q))-Number(members.has(p)) || p.localeCompare(q)).slice(0,2);
        const piece=[...from.pieces.keys()].find(w=>to.pieces.has(w)
          && from.pieces.get(w).id!==to.pieces.get(w).id
          && !a.allTracks.some(t=>t.id===to.pieces.get(w).id)
          && !other.allTracks.some(t=>t.id===from.pieces.get(w).id));
        const billing=[...from.artists].find(p=>to.artists.has(p));
        if (piece) choice={other,kind:"work",ids:[piece],
          text:"“"+index.entity(piece).name+"” also appears on"};
        else if (family.releaseType==="compilation") continue;
        else if (shared.length) choice={other,kind:"person",ids:shared,
          text:list.format(shared.map(id=>index.entity(id).name))+(shared.length===1?" appears":" appear")+" on both records"};
        else if (billing) choice={other,kind:"artist",ids:[billing],text:"More from "+index.entity(billing).name};
        if (!choice) continue;
        const art=root.albumArtwork;
        if(!art || art[other.id]?.url || art[other.familyId]?.url) {
          if(backup && choice.kind==="artist" && backup.kind!=="artist") choice=backup;
          break;
        }
        // An unillustrated connection is still useful if there is no comparable
        // alternative. Never borrow a cover from another record.
        backup ||= choice;
        choice=null;
      }
      choice ||= backup;
      related.set(a.id,choice);
      return choice;
    }
    const result={members,profile,connection,works,trackBilling,groups};
    caches.set(index,result);
    return result;
  }
  function creditNote(index,a) {
    const {members,works,trackBilling,groups,profile}=graph(index);
    // Only the selected program counts. A work credit needs a separate,
    // documented performance-of edge, never a title or placement guess.
    const written=new Map(), players=new Map();
    for(const t of a.tracks) {
      for(const p of t.writers) if(p.type==="person" && p.credits.some(r=>index.documented(r)
        && (r.object===t.id || works.get(t.id)?.has(r.object)))) add(written,p.id,t);
      for(const p of t.performers) if(p.type==="person" && p.credits.some(index.documentedPerformance)) add(players,p.id,t);
    }
    const title=t=>"“"+(t.trackTitle||t.name)+"”";
    // When a player also wrote a piece, give the listener a concrete route
    // from that piece to one by a different writer. Both credits must be
    // documented for the actual track on this program.
    for (const id of members.keys()) {
      const plays=players.get(id);
      if (!plays) continue;
      const own=[...(written.get(id)||[])].find(t=>plays.has(t));
      if (!own) continue;
      const name=index.entity(id).name;
      for(const [other, pieces] of written) {
        if(other===id) continue;
        const next=[...pieces].find(t=>plays.has(t) && !written.get(id).has(t) && title(t)!==title(own));
        if(next) return {id,text:`Listen for ${name} on ${title(own)}, which they helped write. Then follow their playing into ${title(next)}, with a writing credit for ${index.entity(other).name}.`};
      }
      return {id,text:`Start with ${title(own)}. ${name} has both a writing and a performance credit here.`};
    }
    // On a sampler, a member's track is a better starting point than an
    // unrelated composer with a long list of credits on the same release.
    for(const memberOnly of [true,false]) {
      for(const [group,action] of [[players,"performance"],[written,"writing"]]) {
        const order=[...group].filter(([id])=>members.has(id)===memberOnly)
          .sort(([,s],[,t])=>t.size-s.size);
        for(const [id,set] of order) {
          if(!memberOnly && action==="performance" && set.size===a.tracks.length) continue;
          const tracks=[...set], name=index.entity(id).name;
          const pair=tracks.length>1 && title(tracks[0])!==title(tracks.at(-1));
          const titles=title(tracks[0])+(pair ? " and "+title(tracks.at(-1)):"");
          if(action==="performance") return {id,text:"Listen for "+name+" on "+titles+"."};
          if(pair) return {id,text:`Compare ${titles}. ${name} has a writing credit on both pieces.`};
          return {id,text:name+" has a writing credit on "+titles+"."};
        }
      }
      // Billing alone establishes no particular instrument or role.
      if(memberOnly) {
        const billed=new Map();
        for(const t of a.tracks) for(const id of trackBilling.get(t.id)||[]) {
          if(!billed.has(id)) billed.set(id,t);
        }
        if(billed.size) {
          const entries=[...billed].slice(0,2);
          const phrases=entries.map(([id,t])=>members.get(id).name+
            (/^\[unknown\]$/i.test(t.trackTitle||t.name) ? " on this release" : " on "+title(t)));
          return {id:entries[0][0],text:"The billing lists "+list.format(phrases)+"."};
        }
      }
    }
    const producer=a.releaseProducers.find(p=>p.type==="person" &&
      p.credits.some(r=>r.predicate==="producer" && index.documented(r)));
    if(producer) return {id:producer.id,text:producer.name+" is credited as a producer on this album."};
    for(const group of profile(a).artists) for(const id of groups.get(group)||[])
      if(group!==root.ListeningAtlas.band) return {id,text:members.get(id).name+" has been a member of "+index.entity(group).name+"."};
    return null;
  }
  function noteForEdition(index,a) {
    const notes=index.archive.listeningNotes;
    // Do not transfer sequencing observations to a different program.
    let note=notes?.[a.id] || notes?.[a.familyId];
    if(note && !notes[a.id] && a.id!==a.familyId) {
      const standard=index.album(a.familyId)?.tracks || [];
      if(standard.length!==a.tracks.length || standard.some((t,i)=>t.id!==a.tracks[i].id)) note=null;
    }
    return note;
  }
  function details(index,a) {
    const note=noteForEdition(index,a);
    return {note,credit:note?null:creditNote(index,a),connection:graph(index).connection(a)};
  }
  const quotedTitle = /“[^”]+”/g;
  const noteTitleKey = title => title.normalize("NFKC").toLowerCase().replace(/[’‘]/g,"'").trim();
  const undotInitials = title => title.replace(/(^|[^\p{L}\p{N}])((?:\p{L}\.[ \t]*){2,})/gu,
    (_, before, initials) => before + initials.replaceAll(".", "")).trim();
  function noteTrack(a, title) {
    const name = noteTitleKey(title);
    const exact = value => a.tracks.filter(t => noteTitleKey(t.trackTitle || t.name) === value);
    let hits = exact(name);
    if (!hits.length && /[,.]$/.test(name)) hits = exact(name.slice(0, -1));
    if (!hits.length) {
      const folded = undotInitials(name).replace(/[,.]$/, "");
      hits = a.tracks.filter(t => undotInitials(noteTitleKey(t.trackTitle || t.name)) === folded);
    }
    return hits.length === 1 ? hits[0] : null;
  }
  function noteBody(a,text,selected) {
    let mentionsSelection = false;
    const html=text.split(/(“[^”]+”)/g).map((chunk,i)=>{
      if(!(i%2)) return esc(chunk);
      const t=noteTrack(a,chunk.slice(1,-1));
      if(!t) return esc(chunk);
      const works=(t.works||[]).filter(w=>w.matchStatus==="documented");
      if(t.id===selected) mentionsSelection=true;
      const href=works.length===1 ? focusLink(works[0].id,{scope:"all",version:t.id}) : focusLink(t.id);
      return `<a class="ln-track" href="${esc(href)}">${esc(chunk)}</a>`;
    }).join("");
    return {html,mentionsSelection};
  }
  function noteSentences(text) {
    const sentences = [];
    let start = 0;
    for (const {0:token, index} of text.matchAll(/“[^”]+”|[.!?]+/g)) {
      const end = index + token.length;
      const follows = text.slice(end);
      if (follows && !/^\s/.test(follows)) continue;
      if (token.startsWith("“")) {
        // A title can supply closing punctuation while keeping a question
        // mark out of the surrounding sentence.
        if (!/[.!?]”$/.test(token) || (follows.trim() && !/^\s*[“\p{Lu}]/u.test(follows))) continue;
      } else if (token === "." && /(?:^|[^\p{L}\p{N}])(?:\p{Lu}|Mr|St)$/u.test(text.slice(start, index))) {
        continue;
      }
      sentences.push(text.slice(start, end).trim());
      start = end;
    }
    if (text.slice(start).trim()) sentences.push(text.slice(start).trim());
    return sentences;
  }
  function sentence(index, t) {
    const release = index.releaseForRecording?.(t) || t.representativeAlbum;
    const a = release && index.album(release.id);
    const note = a && noteForEdition(index, a);
    if (!note) return "";
    const dependent = /^(?:it|its|then|that|this|these|those|they|their|he|his|she|her|both|also|another|there|the other|for the other|in between|try it|try that|listen to it)\b/i;
    return noteSentences(note.note).find(line => {
      if (Array.from(line).length > 140) return false;
      const prose = line.replace(quotedTitle, "“”");
      return !dependent.test(prose) && !/\b(?:here|them)\b|\?/i.test(prose) &&
        [...line.matchAll(quotedTitle)].some(([title]) => noteTrack(a, title.slice(1, -1))?.id === t.id);
    }) || "";
  }
  function nextCover(index, t, resolve) {
    if (!t?.works?.some(work => work.originalArtist && work.matchStatus === "documented")) return null;
    if (!coverLoops.has(index)) coverLoops.set(index, new WeakMap());
    const loops = coverLoops.get(index);
    if (!loops.has(resolve)) loops.set(resolve, coverLoop(index, resolve));
    return loops.get(resolve).get(t.id) || null;
  }
  function coverLoop(index, resolve) {
    const {studio, members, band} = root.ListeningAtlas;
    const memberIds = new Set(members.map(p => p.id));
    const originals = new Map();
    for (const r of index.relations) {
      if (r.predicate === "performance_of" && r.detail?.version_role === "original_artist" && index.documented(r))
        add(originals, r.object, r.subject);
    }
    const seenWorks = new Set(), covers = new Map();
    for (const edition of studio) {
      for (const t of index.album(edition.id)?.tracks || []) {
        for (const work of t.works) {
          if (work.matchStatus !== "documented" || seenWorks.has(work.id)) continue;
          if (!index.compositionIds(work.id).some(id => originals.has(id))) continue;
          const song = index.song(work.id);
          const track = song?.interpretations.find(candidate => {
            if (!candidate.workMatches.some(match => match.matchStatus === "documented" &&
              originals.get(match.id)?.has(candidate.id))) return false;
            if (candidate.bands.some(p => p.id === band) ||
              [...candidate.performers, ...candidate.writers, ...candidate.artists].some(p => memberIds.has(p.id)))
              return false;
            const source = resolve(candidate.id);
            return source?.match === "track" && !source.editionMatch && source.streamable !== false;
          });
          if (!track) continue;
          for (const match of track.workMatches) {
            if (match.matchStatus === "documented") seenWorks.add(match.id);
          }
          seenWorks.add(work.id);
          if (covers.has(track.id)) continue;
          const artist = track.artists.map(p => p.name).join(" & ") || resolve(track.id).artist || "";
          // The recording's dated original issue may predate the catalogued reissue.
          const released = year(track.entity) || year({date:track.releaseDate}) || year(track.representativeAlbum);
          covers.set(track.id, {track:index.track(track.id), title:track.name, artist, year:released,
            album:edition.name === "The Bad Plus (Motel)" ? "their self-titled album" : edition.name});
        }
      }
    }
    const ordered = [...covers.values()];
    return new Map(ordered.length > 1 ? ordered.map(({track}, i) =>
      [track.id, ordered[(i + 1) % ordered.length]]) : []);
  }
  // Album associations come from the artist. A link to the same song on
  // another issue never adds it to the selected edition or its play queue.
  function bonusTracks(index,a,note) {
    const bonus = note?.bonus;
    if (!bonus) return "";
    const onIssue = new Set(a.tracks.map(t => t.id));
    const links = bonus.recordings.filter(id => !onIssue.has(id)).map(id => index.track(id)).filter(Boolean);
    if (!links.length) return "";
    return `<details class="ln-bonus"><summary>iTunes bonus track${links.length === 1 ? "" : "s"} · ${links.length}</summary>
      <p>Find these songs on other releases and editions.</p>
      ${links.map(t => {
        const work = t.works.find(w => w.matchStatus === "documented");
        const href = work ? focusLink(work.id, {scope:"all",version:t.id}) : focusLink(t.id);
        const alternate = t.releases.find(r => index.familyOf(r.id) !== a.familyId && index.familyOf(r.id) !== a.id);
        const where = alternate?.name || [t.representativeAlbum?.name,t.editionHint].filter(Boolean).join(" · ");
        return `<a href="${esc(href)}">${esc(t.name)} ↗<small>${esc(where)}</small></a>`;
      }).join("")}
      <a class="ln-source" href="${esc(bonus.url)}" target="_blank" rel="noopener noreferrer">Source · ${esc(bonus.source)} ↗</a></details>`;
  }
  function album(index,a) {
    const {note,credit,connection:c}=details(index,a);
    const source=note ? '<a class="ln-source" target="_blank" rel="noopener noreferrer" href="'+esc(note.url)+'">Source · '+esc(note.source)+' ↗</a>'
      : credit ? '<a class="ln-source" href="'+esc(focusLink(credit.id))+'">Explore '+esc(index.entity(credit.id).name)+' →</a>' : "";
    const copy=source ? `<div class="ln-copy"><div class="ln-head"><span>${note?"Listening notes":"In the credits"}</span>${source}</div>
      <p>${noteBody(a,note?.note||credit.text.replace(/”\.$/,".”")).html}</p>${bonusTracks(index,a,note)}</div>` : "";
    const link=c ? `<a class="ln-link" href="${esc(focusLink(c.other.id))}">${coverTile(root.albumArtwork?.[c.other.id] ? c.other.id : c.other.familyId,"ln-art")}
      <span><small>${esc(c.text)}</small><strong>${esc(c.other.name)} ↗</strong>
      <span>${esc([index.billing(c.other.id),year(c.other)].filter(Boolean).join(" · "))}</span></span></a>` : "";
    return copy||link ? `<section class="ln-band" aria-label="Album context">${copy}${link}</section>` : "";
  }
  function program(index,row) {
    if(!row.album || row.mixed || !row.tracks.length) return null;
    const a=index.album(row.id), issue=row.edition||a;
    if(!issue || [a,issue].some(x=>x.attributes?.tracklist_partial ||
      Number(x.attributes?.documented_track_count)>issue.tracks.length)) return null;
    const selected=new Set(row.tracks.map(t=>t.id));
    const mask=issue.tracks.map(t=>selected.has(t.id));
    if(selected.size!==row.tracks.length || mask.filter(Boolean).length!==selected.size ||
      new Set(issue.tracks.map(t=>t.id)).size!==issue.tracks.length) return null;
    return mask;
  }
  function together(index,row,players,controls) {
    if(!row.tracks.length) return "";
    const mask=program(index,row);
    const lead=row.tracks.find((_,i)=>controls[i]);
    const count=mask && mask.length!==row.tracks.length
      ? `<div class="ln-program"><b>${row.tracks.length} of ${mask.length} tracks</b>
        ${mask.length<=28 ? '<span aria-hidden="true">'+mask.map(on=>on?'<i class="ln-on"></i>':'<i></i>').join("")+'</span>':""}</div>` : "";
    const parts=lead && players.map(p=>{
      const credits=lead.performers.find(q=>q.id===p.id)?.credits.filter(index.documentedPerformance)||[];
      const instruments=[...new Set(credits.map(c=>c.detail?.instrument).filter(i=>i && i!=="membranophone"))];
      return instruments.length ? p.name+" on "+list.format(instruments) : "";
    });
    const start=lead ? '<span>Start with <a data-tg-start href="'+esc(focusLink(lead.id))+'">“'+esc(lead.name)+'” ↗</a>'+
      (parts.every(Boolean)?' · '+esc(list.format(parts)):"")+'</span>' : "";
    return count||start ? '<div class="ln-together">'+count+start+'</div>' : "";
  }
  function song(index,release,selected) {
    if (!release) return "";
    const notes=index.archive.listeningNotes;
    if(!notes?.[release.id] && !notes?.[index.familyOf(release.id)]) return "";
    const a=index.album(release.id);
    const item=a && noteForEdition(index,a);
    if (!item) return "";
    const {html,mentionsSelection}=noteBody(a,item.note,selected);
    return `<details class="ln-song"${mentionsSelection?" open":""}><summary>Listening notes · ${esc(release.name)}</summary>
      <p>${html}</p><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">Source · ${esc(item.source)} ↗</a></details>`;
  }
  function pair(index,tracks,players) {
    const rows=new Map();
    for(const t of tracks) {
      if(!players.every(id=>t.performers.some(p=>p.id===id && p.credits.some(index.documentedPerformance)))) continue;
      const a=t.representativeAlbum;
      if(a && !skip.has(a.releaseType)) add(rows,a.id,t.id);
    }
    if(!rows.size) return "";
    // Keep the preview inside the pair and period being viewed. Use only a
    // program that actually contains the selected recording, even for reissues.
    const candidates=[...rows].sort(([a],[b])=> (year(index.albumCard(a))||"9999").localeCompare(year(index.albumCard(b))||"9999"));
    const links=[];
    for(const [id,items] of candidates) {
      const a=index.album(id);
      const t=a.tracks.find(t=>items.has(t.id));
      if(!t) continue;
      links.push(`<a href="${esc(focusLink(t.id))}">“${esc(t.trackTitle||t.name)}”</a> on <a href="${esc(focusLink(a.id))}">${esc(a.name)}</a>${year(a)?" ("+year(a)+")":""}`);
    }
    if(!links.length) return "";
    const text=links.length===1 ? "Start with "+links[0] : "Compare "+links[0]+" with "+links.at(-1);
    return '<p class="ln-pair">'+text+'.</p>';
  }
  const api={graph,details,album,program,together,song,pair,sentence,nextCover};
  root.AtlasLiner=api;
  if(typeof module!=="undefined" && module.exports) module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
