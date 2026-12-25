// Only Apple's hosted MusicKit plays songs. No music or Apple user tokens pass
// through our signing service. Loading, authorization and Play are separate.
(function (root) {
  "use strict";
  const cdn = "https://js-cdn.music.apple.com/musickit/v3/musickit.js";
  const idOf = item => String(item?.playParams?.id ?? item?.attributes?.playParams?.id ?? item?.id ?? "");
  function endpoint(origin, domain) {
    if (origin !== "https://cbalgeman.github.io" ||
        !/^https:\/\/[a-z0-9][a-z0-9-]*\.vercel\.app\/?$/.test(domain)) return "";
    return domain.replace(/\/$/,"") + "/api/music-token";
  }
  function timed(promise, ms = 15000) {
    let timer;
    return Promise.race([promise,new Promise((_,reject) => {
      timer = setTimeout(() => reject(new Error("timeout")),ms);
    })]).finally(()=>clearTimeout(timer));
  }
  let loading;
  function sdk() {
    if (root.MusicKit?.configure) return Promise.resolve(root.MusicKit);
    if (loading) return loading;
    const script = root.document.createElement("script");
    script.src = cdn;
    script.async = true;
    loading = timed(new Promise((resolve,reject) => {
      script.onload = () => root.MusicKit?.configure ? resolve(root.MusicKit) : reject(new Error("sdk"));
      script.onerror = () => reject(new Error("sdk"));
      root.document.head.append(script);
    })).catch(err => { script.remove(); loading = null; throw err; });
    return loading;
  }
  async function credentials(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await root.fetch(url, {credentials:"omit",cache:"no-store",
        redirect:"error",referrerPolicy:"no-referrer",signal:controller.signal});
      if (!response.ok) throw new Error("configuration");
      const value = await response.json();
      if (!value || typeof value.token !== "string" || !value.token ||
          !Number.isInteger(value.expiresAt) || value.expiresAt < Date.now()/1000+90)
        throw new Error("configuration");
      return value;
    } finally { clearTimeout(timeout); }
  }
  // Reconfiguration replaces MusicKit's singleton. Reuse it while it has
  // time left, and refresh only between programs, never midway through audio.
  function create({url,load=sdk,issue=credentials,change,failed}) {
    let api, music, validUntil=0, preparing, denied=false, checked=false;
    let serial=Promise.resolve(), generation=0, transport=null, unbind=[];
    const connected = () => Boolean(music?.isAuthorized && checked && !denied);
    function enqueue(work) {
      const task = serial.then(work);
      serial = task.catch(()=>{});
      return task;
    }
    function observe(name, handler) {
      const instance=music, type=api.Events[name] || name;
      const listener=e=>{ if (music===instance) handler(e); };
      instance.addEventListener(type,listener);
      unbind.push(()=>instance.removeEventListener(type,listener));
    }
    function detach() {
      unbind.splice(0).forEach(remove=>remove());
    }
    function prepare() {
      if (music && validUntil > Date.now()/1000+300) return Promise.resolve();
      if (preparing) return preparing;
      preparing = (async () => {
        const [kit, auth] = await Promise.all([load(),issue(url)]);
        detach();
        checked=false;
        music=null;
        api=kit;
        const instance=await timed(kit.configure({developerToken:auth.token,
          app:{name:"Listening Atlas",build:"1.0.0"}}));
        music=instance || kit.getInstance();
        if (!music || typeof music.hasMusicSubscription!=="function" ||
            kit.PlaybackMode?.FULL_PLAYBACK_ONLY == null || !kit.Events || !kit.PlaybackStates) {
          music=null;
          throw new Error("unsupported");
        }
        validUntil=auth.expiresAt;
        denied=false;
        observe("drmUnsupported",()=>{denied=true; fail("unsupported");});
        observe("authorizationStatusDidChange",()=>{
          if (!music.isAuthorized) { checked=false; fail("authorization"); }
        });
        observe("mediaPlaybackError",()=>fail("unavailable"));
        observe("nowPlayingItemDidChange",e=>update(e.item));
        observe("playbackStateDidChange",e=>update(music.nowPlayingItem,e.state));
        observe("playbackTimeDidChange",()=>update(music.nowPlayingItem));
      })().finally(()=>{preparing=null;});
      return preparing;
    }
    async function check() {
      checked=false;
      const instance=music;
      if (!instance?.isAuthorized) return false;
      const active=await timed(instance.hasMusicSubscription());
      if (music!==instance || !instance.isAuthorized) throw new Error("authorization");
      if (denied) throw new Error("unsupported");
      checked=active===true;
      if (!checked) throw new Error("subscription");
      return true;
    }
    // Called directly on a click so the sign-in window has a user gesture.
    async function authorize() {
      if (!music) throw new Error("authorization");
      if (!music.isAuthorized) await music.authorize();
      if (!await check()) throw new Error("authorization");
    }
    function halt() {
      ++generation;
      const hadSession=Boolean(transport);
      transport=null;
      if (!hadSession || !music) return;
      const previous=music;
      try { Promise.resolve(previous.pause()).catch(()=>{}); } catch {}
      return enqueue(()=>timed(previous.stop(),5000)).catch(()=>{});
    }
    function fail(reason) {
      if (!transport) return;
      halt();
      failed(reason);
    }
    function update(item,state) {
      const t=transport;
      if (!t?.ready) return;
      const states=api.PlaybackStates;
      if (state===states.completed) t.done=true;
      if (state===states.playing) t.done=false;
      const id=idOf(item);
      if (id && !t.done) {
        const i=t.list.findIndex(entry=>entry.providerId===id);
        if (i<0) return fail("unavailable");
        t.position=i;
      }
      if (state===states.playing) t.blocked=false;
      change({...t, playing:!t.done && (state===states.playing || music.isPlaying===true),
        time:music.currentPlaybackTime, duration:music.currentPlaybackDuration});
    }
    function play(action) {
      const t=transport, instance=music;
      if (!t?.ready) return;
      if (!connected()) return fail("authorization");
      t.blocked=false;
      const error=err=>{
        if(t!==transport) return;
        if (err?.name==="NotAllowedError" || err?.reason==="USER_INTERACTION_REQUIRED") {
          t.blocked=true;
          update(instance.nowPlayingItem);
        } else fail("unavailable");
      };
      try {
        Promise.resolve(action(instance)).then(()=>{
          if (t===transport) update(instance.nowPlayingItem);
          else if (!transport) return instance.stop();
        }).catch(error);
      } catch (err) { error(err); }
    }
    function start(list) {
      halt();
      const ticket=++generation;
      transport={list,position:0,ready:false,done:false,blocked:false};
      const stale=()=>ticket!==generation;
      return enqueue(async()=>{
        if (stale()) return;
        await prepare();
        if (stale()) return;
        if (!connected() && !await check()) throw new Error("authorization");
        if (stale()) return;
        const songs=list.map(entry=>entry.providerId);
        if (!songs.length || songs.some(s=>!/^[1-9]\d*$/.test(s)) ||
            new Set(songs).size!==songs.length) throw new Error("unavailable");
        music.playbackMode=api.PlaybackMode.FULL_PLAYBACK_ONLY;
        music.autoplayEnabled=false; // Apple's endless radio is separate from our finite list.
        const shuffleMode=api.PlayerShuffleMode.off, repeatMode=api.PlayerRepeatMode.none;
        const result=await timed(music.setQueue({songs,startPlaying:false,shuffleMode,repeatMode}),25000);
        if (stale()) return;
        music.shuffleMode=shuffleMode;
        music.repeatMode=repeatMode;
        const items=result?.items ?? music.queue?.items;
        // Apple can drop unavailable songs in a different storefront. Never
        // substitute another recording, or skip the listener's starting song.
        if (!Array.isArray(items) || items.length!==songs.length ||
            items.some((item,i)=>idOf(item)!==songs[i]) ||
            music.playbackMode!==api.PlaybackMode.FULL_PLAYBACK_ONLY)
          throw new Error("availability");
        transport.ready=true;
        update(items[0]);
        play(instance=>instance.play());
      }).catch(err=>{if(!stale()) fail(err.message);});
    }
    function command(name) {
      const t=transport;
      if (!t?.ready) return;
      if (name==="toggle" && !t.done && music.isPlaying) return play(instance=>instance.pause());
      if (name==="toggle" && !t.done) return play(instance=>instance.play());
      const i=name==="toggle" ? 0 : t.position + (name==="next" ? 1 : -1);
      if (i<0 || i>=t.list.length) return;
      t.done=false;
      play(instance=>instance.changeToMediaAtIndex(i));
    }
    async function disconnect() {
      const stopping=halt();
      checked=false;
      if(stopping) await stopping;
      if(music?.isAuthorized) await music.unauthorize();
    }
    return {prepare,authorize,check,start,command,halt,disconnect,connected,
      authorized:()=>Boolean(music?.isAuthorized)};
  }
  root.AtlasKit={create,endpoint};
  if (typeof module!=="undefined" && module.exports) module.exports=root.AtlasKit;
})(typeof window!=="undefined"?window:globalThis);
