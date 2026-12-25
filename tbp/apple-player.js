// One optional session per dock. A reader can always browse or use an embed
// without initializing Apple, granting access or starting an Atlas queue.
(function(root) {
  "use strict";
  const escape = s => String(s ?? "").replace(/[&<>"']/g, c =>
    ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
  const messages = {
    authorization:"Sign-in didn’t finish. Allow the Apple sign-in window and try again.",
    subscription:"Full songs require an active Apple Music subscription.",
    unsupported:"Full Apple Music playback isn’t supported in this browser.",
    availability:"Apple Music couldn’t match the whole queue in your region. Try the original player.",
    unavailable:"Apple Music couldn’t play this selection. Try the original player.",
    timeout:"Apple Music took too long to respond."
  };
  function exactApple(sources) {
    return sources?.find(s=>s.provider==="apple" && s.kind==="track" && s.match==="track" &&
      !s.editionMatch && s.streamable!==false && /^[1-9]\d*$/.test(s.providerId));
  }
  const clock = seconds => Number.isFinite(seconds) && seconds>=0 ?
    Math.floor(seconds/60)+":"+String(Math.floor(seconds)%60).padStart(2,"0") : "–:––";
  function create({host,choices,current,plan,activate,restore,track}) {
    const service=root.document.querySelector('meta[name="atlas-music-service"]')?.content.trim();
    const url=root.AtlasKit?.endpoint(root.location.origin, service);
    if (!url) return;
    const exact = id => id ? exactApple(choices(id)) : undefined;
    const $=s=>host.querySelector(s);
    let mode="", session=0, position=-1, preferred="", notice="", busy=false;
    const kit=root.AtlasKit.create({url,change,failed});
    const banner=()=>$(".am-offer");
    const active=()=>Boolean(mode);
    const prefers=id=>Boolean(preferred && kit.connected() && exact(id));
    const pick=(action,label,detail="",disabled=false)=>`<button type="button" data-am="${action}"${disabled?" disabled":""}>${label}${detail ? "<small>"+escape(detail)+"</small>":""}</button>`;
    function offer(id) {
      if (!exact(id) && !kit.authorized()) return "";
      return '<div class="am-offer"></div>';
    }
    function paintOffer(state="",focus=false) {
      const pane=banner();
      if (!pane) return;
      const canPlay=exact(current());
      const link=$("[data-follow-current]");
      if (link) link.textContent=state==="ready" ? "Explore connections" : "Follow the music";
      let content="";
      const signout=kit.authorized() ? pick("disconnect","Disconnect") : "";
      if (busy) content='<span role="status">Checking Apple Music…</span>';
      else if (state==="signin") content=pick("authorize","Sign in with Apple Music","An active subscription is required.");
      else if (state==="ready" && canPlay) {
        const ordered=plan("continue"), count=ordered.length;
        const hops=plan("follow").length;
        const scope={album:"On this album",versions:"Versions in order",together:"Played together",saved:"Listen later",pair:"This pair"};
        content=`<strong>Play from this song</strong><div class="am-modes">
          ${pick("continue","Continue listening",count>1 ? (scope[ordered[1].kind] || "In order")+" · "+count+" songs" : "Play this song only")}
          ${pick("follow","Follow the music",hops>1 ? hops+" songs linked by credits or versions" : "No linked Apple Music tracks",hops<2)}
          </div><div class="am-links">${pick("cancel","Keep original player")}${signout}</div>`;
      } else {
        if (canPlay) content=pick("connect",kit.connected() ? "Choose an Apple Music queue" : "Connect Apple Music",
          kit.connected() ? "Play full songs in order or follow a connection." : "Continuous play for subscribers");
        content+=signout;
      }
      pane.innerHTML=(notice ? '<p role="status">'+escape(notice)+'</p>' : "")+content;
      if(focus) pane.querySelector("button")?.focus({preventScroll:true});
    }
    async function connect(signIn) {
      if(busy) return;
      const ticket=++session;
      busy=true; notice=""; paintOffer();
      let state="";
      try {
        if(signIn) {
          await kit.authorize();
          state="ready";
        } else {
          await kit.prepare();
          if(ticket!==session) return;
          state=await kit.check() ? "ready" : "signin";
        }
      } catch(e) {
        if(ticket!==session) return;
        notice=messages[e.message] || (signIn ? messages.authorization :
          "Can’t connect to Apple Music. You can still use the player below.");
      } finally {
        if(ticket===session) {busy=false;paintOffer(state,true);}
      }
    }
    function controls() {
      return `<section id="music-player-embed" class="am-player" tabindex="-1" aria-label="Apple Music controls">
        <div class="am-transport">${pick("previous","Previous")}${pick("toggle","Play")}${pick("next","Next")}
          <span class="am-clock" aria-hidden="true"></span></div>
        <progress max="1" value="0" aria-label="Song progress"></progress>
        <div class="am-info" role="status">Preparing full songs…</div>
        <div class="am-line music-up-line"></div>
        <div class="am-links">${pick("modes","Change queue")}${pick("original","Original player")}${pick("disconnect","Disconnect")}</div>
        <div class="am-alternate" hidden></div>
      </section>`;
    }
    function stop() {
      ++session;
      busy=false; preferred=""; mode=""; position=-1; notice="";
      kit.halt();
    }
    function failed(reason) {
      if(!active()) return;
      const id=current();
      stop();
      notice=messages[reason] || messages.unavailable;
      restore(id,notice);
    }
    function begin(chosen) {
      const list=plan(chosen);
      mode=preferred=chosen;
      position=-1;
      if (!list.length) return failed("unavailable");
      for(const b of host.querySelectorAll(".am-transport button")) b.disabled=true;
      kit.start(list);
    }
    function change({position:i, list, playing, time, duration, blocked,done}) {
      const section=$(".am-player");
      if (!mode || !section) return;
      if (i!==position) {
        const entry=list[i];
        position=i;
        if (current()!==entry.id) track(entry,exact(entry.id));
        const next=list[i+1], line=$(".am-line");
        line.hidden=!next;
        const detail=next && exact(next.id);
        const credit=detail && [detail.artist,detail.albumTitle].filter(Boolean).join(" · ");
        line.innerHTML=next ? `${root.AtlasListening.artwork(next.id,"music-up-art")}
          <div><small>Up next · ${escape(next.reason)}</small><strong>${escape(next.label)}</strong>
          ${credit ? "<small>"+escape(credit)+"</small>" : ""}</div>` : "";
      }
      const info=$(".am-info");
      const status=blocked ? "Press Play to continue." : done ? "Queue finished." :
        (mode==="follow" ? "Follow the music" : "Continue listening") + " · " + (i+1) + " of " + list.length +
        (list.length===1 ? " · No more matched songs" : "");
      if (info.textContent!==status) info.textContent=status;
      const toggle=$('[data-am="toggle"]');
      toggle.disabled=false;
      const verb=done ? "Replay" : playing ? "Pause" : "Play";
      if(toggle.textContent!==verb) toggle.textContent=verb;
      $('[data-am="next"]').disabled=done || i===list.length-1;
      $('[data-am="previous"]').disabled=i===0;
      const progress=$(".am-player progress");
      progress.value=duration>0 && Number.isFinite(time/duration) ? time/duration : 0;
      $(".am-clock").textContent=clock(time)+" / "+clock(duration);
    }
    async function disconnect() {
      const id=current(), wasActive=active();
      preferred="";
      const ticket=++session;
      busy=true;
      if (!wasActive) paintOffer();
      try {
        await kit.disconnect();
        if(ticket===session) notice="Apple Music disconnected.";
      } catch {
        if(ticket===session) notice="Apple Music couldn’t confirm sign-out. Try Disconnect again.";
      } finally {
        if(ticket===session) {
          busy=false;
          if(wasActive) restore(id,notice);
          else paintOffer("",true);
        }
      }
    }
    host.addEventListener("click",event=>{
      const button=event.target.closest("[data-am]");
      if(!button || !host.contains(button)) return;
      const action=button.dataset.am;
      if(action==="connect" || action==="authorize") connect(action==="authorize");
      else if(action==="cancel") paintOffer("",true);
      else if(action==="original") restore(current(),"");
      else if(action==="disconnect") disconnect();
      else if(action==="modes") {
        const box=$(".am-alternate");
        box.hidden=!box.hidden;
        const other=mode==="follow" ? "continue" : "follow";
        const count=plan(other).length;
        const empty=other==="follow" && count<2;
        box.innerHTML=pick(other,other==="follow" ? "Follow the music" : "Continue listening",
          empty ? "No linked Apple Music tracks" : count>1 ? "Restart here · "+count+" songs" : "Restart this song only",empty);
        button.setAttribute("aria-expanded",String(!box.hidden));
      } else if(action==="continue" || action==="follow") {
        if(!busy) activate(current(),action,button);
      } else kit.command(action);
    });
    return {exact,offer,controls,stop,active,prefers,begin,mode:()=>preferred,
      ordinary(message=""){notice=message;paintOffer();},
      clearPreference(){preferred="";}};
  }
  root.AtlasApple={create,exactApple};
  if(typeof module!=="undefined" && module.exports) module.exports=root.AtlasApple;
})(typeof window!=="undefined"?window:globalThis);
