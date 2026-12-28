/* Provider-owned players, verified 2026-12-10. See docs/listening.md. */
(function (root) {
  "use strict";
  // Exact archive IDs; titles are labels, never identity matching inputs.
  const sources = {
    "mb:f11f682c-87a3-4cca-81dd-91271a8734da": {
      provider: "bandcamp",
      kind: "album",
      providerId: "1784351831",
      title: "The Bad Plus (2022)",
      artist: "The Bad Plus",
      url: "https://thebadplus.bandcamp.com/album/the-bad-plus",
      verified: "2026-12-10",
    },
    "mb:fb960770-b85e-47b8-9a19-c521bed4cb7a": {
      provider: "bandcamp",
      kind: "track",
      providerId: "4237797757",
      title: "Sun Wall",
      artist: "The Bad Plus",
      albumTitle: "The Bad Plus (2022)",
      url: "https://thebadplus.bandcamp.com/track/sun-wall",
      source: "https://thebadplus.bandcamp.com/album/the-bad-plus",
      verified: "2026-12-10",
    },
    "mb:3da68e45-05e7-4ec3-b6c1-98b226438922": {
      provider: "bandcamp",
      kind: "track",
      providerId: "846345939",
      title: "In the Bright Future",
      artist: "The Bad Plus",
      albumTitle: "The Bad Plus (2022)",
      url: "https://thebadplus.bandcamp.com/track/in-the-bright-future",
      source: "https://thebadplus.bandcamp.com/album/the-bad-plus",
      verified: "2026-12-10",
    },
    "mb:c32dae90-346f-4d05-a800-caad2819267f": {
      provider: "bandcamp",
      kind: "track",
      providerId: "648886018",
      title: "You Won't See Me Before I Come Back",
      artist: "The Bad Plus",
      albumTitle: "The Bad Plus (2022)",
      url: "https://thebadplus.bandcamp.com/track/you-wont-see-me-before-i-come-back",
      source: "https://thebadplus.bandcamp.com/album/the-bad-plus",
      verified: "2026-12-10",
    },
    "mb:8408dfb4-2125-4f42-baa5-2f3cc59fa04a": {
      provider: "bandcamp",
      kind: "track",
      providerId: "3494628196",
      title: "Sick Fire",
      artist: "The Bad Plus",
      albumTitle: "The Bad Plus (2022)",
      url: "https://thebadplus.bandcamp.com/track/sick-fire",
      source: "https://thebadplus.bandcamp.com/album/the-bad-plus",
      verified: "2026-12-10",
    },
    "mb:ea29e65b-fb79-4f26-aee6-0a7f0c49221c": {
      provider: "bandcamp",
      kind: "track",
      providerId: "2179248044",
      title: "Not Even Close to Far Off",
      artist: "The Bad Plus",
      albumTitle: "The Bad Plus (2022)",
      url: "https://thebadplus.bandcamp.com/track/not-even-close-to-far-off",
      source: "https://thebadplus.bandcamp.com/album/the-bad-plus",
      verified: "2026-12-10",
    },
    "mb:c647576a-98e0-4b84-9108-bfae6f70683a": {
      provider: "bandcamp",
      kind: "track",
      providerId: "1460536542",
      title: "Stygian Pools",
      artist: "The Bad Plus",
      albumTitle: "The Bad Plus (2022)",
      url: "https://thebadplus.bandcamp.com/track/stygian-pools",
      source: "https://thebadplus.bandcamp.com/album/the-bad-plus",
      verified: "2026-12-10",
    },
    "mb:add20b86-e83f-486b-9b7c-093119785b80": {
      provider: "bandcamp",
      kind: "track",
      providerId: "1379866589",
      title: "The Dandy",
      artist: "The Bad Plus",
      albumTitle: "The Bad Plus (2022)",
      url: "https://thebadplus.bandcamp.com/track/the-dandy",
      source: "https://thebadplus.bandcamp.com/album/the-bad-plus",
      verified: "2026-12-10",
    },
    "mb:17fcf271-5dd4-4e67-8a5c-6710a75fd200": {
      provider: "bandcamp",
      kind: "track",
      providerId: "7747277",
      title: "Motivations II",
      artist: "The Bad Plus",
      albumTitle: "The Bad Plus (2022)",
      url: "https://thebadplus.bandcamp.com/track/motivations-ii",
      source: "https://thebadplus.bandcamp.com/album/the-bad-plus",
      verified: "2026-12-10",
    },
    "release:ok-piano-digital": {
      provider: "bandcamp",
      kind: "album",
      providerId: "2151733550",
      title: "OK Piano",
      artist: "Dave King",
      url: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-10": {
      provider: "bandcamp",
      kind: "track",
      providerId: "1737813483",
      title: "When are you going to miss me?",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/when-are-you-going-to-miss-me",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-4": {
      provider: "bandcamp",
      kind: "track",
      providerId: "2128963479",
      title: "Iron Mecca",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/iron-mecca",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-9": {
      provider: "bandcamp",
      kind: "track",
      providerId: "1386352895",
      title: "Tyrone’s Flamingo (demo)",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/tyrone-s-flamingo-demo",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-7": {
      provider: "bandcamp",
      kind: "track",
      providerId: "3702292981",
      title: "Running On Empty Together",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/running-on-empty-together",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-6": {
      provider: "bandcamp",
      kind: "track",
      providerId: "893400838",
      title: "March Snow",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/march-snow",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-3": {
      provider: "bandcamp",
      kind: "track",
      providerId: "2385540428",
      title: "The Fighting Spirit",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/the-fighting-spirit",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-5": {
      provider: "bandcamp",
      kind: "track",
      providerId: "840089628",
      title: "Unused Disposable Camera",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/unused-disposable-camera",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-2": {
      provider: "bandcamp",
      kind: "track",
      providerId: "2083948800",
      title: "Sun Wall",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/sun-wall",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-8": {
      provider: "bandcamp",
      kind: "track",
      providerId: "504217820",
      title: "Couples",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/couples",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "recording:ok-piano-1": {
      provider: "bandcamp",
      kind: "track",
      providerId: "2284595100",
      title: "Casa Ben",
      artist: "Dave King",
      albumTitle: "OK Piano",
      url: "https://daveking.bandcamp.com/track/casa-ben",
      source: "https://daveking.bandcamp.com/album/ok-piano",
      verified: "2026-12-10",
    },
    "mb:bcfcd17d-27d3-4c03-9956-32f8c414fb98": {
      provider: "bandcamp",
      kind: "album",
      providerId: "2171468903",
      title: "Broken Shadows (2021)",
      artist: "Broken Shadows",
      url: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:6ac04647-b7f5-47de-a277-ccfb4d0e86b8": {
      provider: "bandcamp",
      kind: "track",
      providerId: "4169181855",
      title: "C.O.D.",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/c-o-d",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:9ab27f12-b2ca-45d2-86eb-2ffc31dc65df": {
      provider: "bandcamp",
      kind: "track",
      providerId: "3319185747",
      title: "Dogon A.D.",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/dogon-a-d",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:a7250b52-15c8-471f-b54f-af17a23827bb": {
      provider: "bandcamp",
      kind: "track",
      providerId: "1350056191",
      title: "Walls‐Bridges",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/walls-bridges",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:08fd5eeb-707d-4eda-bf46-0d03bd5e53ee": {
      provider: "bandcamp",
      kind: "track",
      providerId: "1323380633",
      title: "Civilization Day",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/civilization-day",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:73bc8f32-849a-4b5b-b4fb-b753851f2631": {
      provider: "bandcamp",
      kind: "track",
      providerId: "2763494703",
      title: "Ecars",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/ecars",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:e6bd641f-d6f3-4fe8-b1eb-74ec0733ae15": {
      provider: "bandcamp",
      kind: "track",
      providerId: "2552195030",
      title: "Comme il faut",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/comme-il-faut",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:999df5af-a793-4228-880f-eeefe1a29b22": {
      provider: "bandcamp",
      kind: "track",
      providerId: "599080383",
      title: "Toy Dance",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/toy-dance",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:6fd708e7-18dc-484b-a91d-d770f08d987a": {
      provider: "bandcamp",
      kind: "track",
      providerId: "1577793704",
      title: "Song for Ché",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/song-for-ch",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:7106fe59-ac6a-490b-b45d-bcbead640eb3": {
      provider: "bandcamp",
      kind: "track",
      providerId: "3298873653",
      title: "Street Woman",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/street-woman",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:b3531394-5718-46d2-94f5-9bce13b1a527": {
      provider: "bandcamp",
      kind: "track",
      providerId: "2142875935",
      title: "Una Muy Bonita",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/una-muy-bonita-2",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:29724d4d-eacd-4aae-9d8d-88bdc5f7cf6c": {
      provider: "bandcamp",
      kind: "track",
      providerId: "1832435340",
      title: "Body",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/body",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    "mb:adac30db-0744-4ebc-8a48-e59685089331": {
      provider: "bandcamp",
      kind: "track",
      providerId: "1249087188",
      title: "Broken Shadows",
      artist: "Broken Shadows",
      albumTitle: "Broken Shadows (2021)",
      url: "https://intaktrec.bandcamp.com/track/broken-shadows",
      source: "https://intaktrec.bandcamp.com/album/broken-shadows",
      verified: "2026-12-10",
    },
    // Fresh Sound FSNT-096 and Apple UPC 8427328420969, disc 1 track 9.
    // Reviewed by release, slot, title and artist. See docs/listening.md.
    "primary:vast:recording:9": {
      provider: "apple",
      kind: "track",
      providerId: "271243352",
      title: "Silence Is the Question",
      artist: "Reid Anderson",
      albumTitle: "The Vastness of Space",
      url: "https://music.apple.com/us/album/silence-is-the-question/271242883?i=271243352",
      verified: "2026-12-14",
    },
    "mb:9980bd05-f20f-3690-abca-0f3fc6182931": {
      provider: "apple",
      kind: "album",
      providerId: "193532131",
      title: "Give",
      artist: "The Bad Plus",
      url: "https://music.apple.com/us/album/give/193532131",
      verified: "2026-12-10",
    },
    "mb:9acccd5f-7c39-3769-aa54-c38ddf8cdb83": {
      provider: "apple",
      kind: "album",
      providerId: "159382510",
      title: "Suspicious Activity?",
      artist: "The Bad Plus",
      url: "https://music.apple.com/us/album/suspicious-activity/159382510",
      verified: "2026-12-10",
    },
    "mb:9f8a31e5-0aab-4de6-aa9b-983076587626": {
      provider: "apple",
      kind: "track",
      providerId: "193532504",
      title: "Street Woman",
      artist: "The Bad Plus",
      albumTitle: "Give",
      url: "https://music.apple.com/us/album/street-woman/193532131?i=193532504",
      verified: "2026-12-10",
    },
    "mb:1d012f5e-1034-4472-b1f9-335c95067cc0": {
      provider: "apple",
      kind: "track",
      providerId: "159382555",
      title: "Anthem For The Earnest",
      artist: "The Bad Plus",
      albumTitle: "Suspicious Activity?",
      url: "https://music.apple.com/us/album/anthem-for-the-earnest/159382510?i=159382555",
      verified: "2026-12-10",
    },
  };
  sources["mb:665f6b6a-eae6-4272-a4ee-aebf1ff6aab1"] = {
    provider: "bandcamp",
    kind: "track",
    providerId: "1828737314",
    title: "Anthem for the Earnest",
    artist: "The Bad Plus",
    albumTitle: "2022 single",
    url: "https://thebadplus.bandcamp.com/track/anthem-for-the-earnest",
    verified: "2026-12-10",
  };
  sources["mb:a20b36e9-c71d-4af9-949d-77805753f1a6"] = {
    provider: "apple",
    kind: "album",
    providerId: "1656400930",
    title: "Anthem for the Earnest - Single (2022)",
    artist: "The Bad Plus",
    url: "https://music.apple.com/us/album/anthem-for-the-earnest-single/1656400930",
    verified: "2026-12-10",
  };
  // Official page metadata verified in the normal browser; family IDs use a
  // representative album listener. No unverified per-recording mapping here.
  for (const [id, title, artist, providerId, url] of [
    [
      "mb:94072d76-78a9-47d5-b768-951a0cef6764",
      "Activate Infinity",
      "The Bad Plus",
      "599610495",
      "https://thebadplus.bandcamp.com/album/activate-infinity",
    ],
    [
      "mb:a8aa1416-ef62-42c6-be11-824ae56cafa9",
      "Complex Emotions",
      "The Bad Plus",
      "2598115928",
      "https://thebadplus.bandcamp.com/album/complex-emotions",
    ],
    [
      "mb:b7f8b008-93f6-4eba-a703-c93483041e96",
      "old TV",
      "Dave King Trucking Company",
      "2418804306",
      "https://daveking.bandcamp.com/album/old-tv",
    ],
    [
      "mb:6b3b0be2-cab9-4b5b-9c09-a249985c1e78",
      "Despite Obstacles",
      "Chris Speed Trio",
      "2748325033",
      "https://chrisspeedintakt.bandcamp.com/album/despite-obstacles",
    ],
    [
      "mb:4fb1feea-21b2-40e9-b15d-d4bb36c78765",
      "Platinum on Tap",
      "Chris Speed Trio",
      "873483277",
      "https://chrisspeedintakt.bandcamp.com/album/platinum-on-tap",
    ],
    [
      "mb:7b9e07bf-f7cd-451a-88e6-048a80ef305e",
      "Respect for Your Toughness",
      "Chris Speed Trio",
      "3624782801",
      "https://chrisspeedintakt.bandcamp.com/album/respect-for-your-toughness",
    ],
  ])
    sources[id] = {
      provider: "bandcamp",
      kind: "album",
      title,
      artist,
      providerId,
      url,
      verified: "2026-12-10",
    };
  const escape = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const providerName = (source) =>
    ({ apple: "Apple Music", spotify: "Spotify", bandcamp: "Bandcamp" })[source.provider] || source.provider;
  // Localize only the presentation URL. A different storefront may not
  // have the same edition. Keep the catalog ID and provider key intact.
  function applePlayerURL(value, embed = false) {
    const url = new URL(value);
    const storefront = url.pathname.split("/")[1];
    const language = { de:"en-GB", fr:"en-GB", jp:"en-US", mx:"en-US" }[storefront];
    if (language) url.searchParams.set("l", language);
    if (embed) url.hostname = "embed.music.apple.com";
    return url.href;
  }
  function embedURL(source) {
    if (source.provider === "bandcamp")
      return `https://bandcamp.com/EmbeddedPlayer/v=2/${source.kind === "track" ? "track" : "album"}=${source.providerId}/size=large/tracklist=false/artwork=small/`;
    if (source.provider === "spotify")
      return `https://open.spotify.com/embed/${source.kind === "track" ? "track" : "album"}/${source.providerId}`;
    if (source.provider === "apple") return applePlayerURL(source.url, true);
    return "";
  }
  function appleAlbumURL(value) {
    try {
      const url = new URL(value);
      if (
        url.protocol !== "https:" ||
        url.hostname !== "music.apple.com" ||
        url.port ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
      )
        return null;
      const match = url.pathname.match(
        /^\/([a-z]{2})\/album\/(?:[^/]+\/)?([0-9]+)\/?$/,
      );
      return match
        ? { url: url.href, storefront: match[1], providerId: match[2] }
        : null;
    } catch {
      return null;
    }
  }
  function providerURL(value, provider, kind) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.port || url.username || url.password || url.hash) return null;
      if (provider === "spotify") {
        if (url.hostname !== "open.spotify.com" || url.search) return null;
        const match = url.pathname.match(/^\/(track|album)\/([A-Za-z0-9]{22})\/?$/);
        return match && match[1] === kind ? { url: url.href, providerId: match[2] } : null;
      }
      if (provider !== "apple" || url.hostname !== "music.apple.com") return null;
      if (kind === "album") return appleAlbumURL(value);
      const song = url.pathname.match(/^\/([a-z]{2})\/song\/(?:[^/]+\/)?([0-9]+)\/?$/);
      if (song && !url.search) return { url: url.href, storefront: song[1], providerId: song[2] };
      const album = url.pathname.match(/^\/([a-z]{2})\/album\/(?:[^/]+\/)?([0-9]+)\/?$/);
      if (album && [...url.searchParams.keys()].length === 1 && /^[0-9]+$/.test(url.searchParams.get("i") || ""))
        return { url: url.href, storefront: album[1], providerId: url.searchParams.get("i") };
      return null;
    } catch { return null; }
  }
  const sourceKey = source => {
    // Historic manual Apple entries carry the storefront in the URL only.
    const market = source.storefront || (source.provider === "apple" &&
      /^https:\/\/music\.apple\.com\/([a-z]{2})\//.exec(source.url || "")?.[1]);
    return `${source.provider}:${String(market || "").toLowerCase()}:${source.providerId}`;
  };
  const providers = new Set(["apple", "spotify", "bandcamp"]);
  const preferenceKey = "musical-dna-listening-provider";
  let preferredProvider = "";
  try { const saved = root.document && root.localStorage?.getItem(preferenceKey); if (providers.has(saved)) preferredProvider = saved; } catch {}
  function getPreference() { return preferredProvider; }
  function setPreference(value) {
    if (value !== "" && !providers.has(value)) return false;
    preferredProvider = value;
    apple?.clearPreference();
    try { if (value) root.document && root.localStorage?.setItem(preferenceKey, value); else root.document && root.localStorage?.removeItem(preferenceKey); } catch {}
    // Refresh labels without touching the active provider iframe or route.
    root.document?.querySelectorAll?.("[data-music-control]").forEach((element) => { element.outerHTML = control(element.dataset.musicControl); });
    root.document?.querySelectorAll?.("[data-music-preference]").forEach((element) => { element.value = value; });
    syncComposition();
    return true;
  }
  function bandcampProductURL(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && /^[a-z0-9-]+\.bandcamp\.com$/.test(url.hostname) && !url.port && !url.username && !url.password && !url.search && !url.hash && /^\/(album|track)\/[^/]+\/?$/.test(url.pathname) ? url.href.replace(/\/$/, "") : null;
    } catch { return null; }
  }
  const scopeRank = (source) => source.match === "track" ? source.editionMatch ? 1 : 0 : 2;
  function createResolver(index, options = {}) {
    const cache = new Map(), direct = new Map(), families = new Map(), supportDirect = new Map();
    const archive = index?.archive || {};
    const generated = root.MusicAudioCatalog || (typeof module !== "undefined" && module.exports ? require("./audio-catalog.js") : { sources: {} });
    const products = generated.products || [];
    const productByURL = new Map(products.map((p) => [bandcampProductURL(p.url), p]));
    const evidence = new Map((archive.evidence || []).map((e) => [e.id, e]));
    const acceptedStatus = new Set(["source_reported", "agent_source_review", "corroborated"]);
    const unique = (values) => { const seen = new Set(); return values.filter((value) => value && !seen.has(sourceKey(value)) && seen.add(sourceKey(value))); };
    const addSupport = (id, product) => {
      if (!supportDirect.has(id)) supportDirect.set(id, []);
      supportDirect.get(id).push(product);
    };
    const add = (id, source) => {
      if (source.provider === "bandcamp") {
        const product = productByURL.get(bandcampProductURL(source.source)) || productByURL.get(bandcampProductURL(source.url)) || products.find((p) => p.id === source.providerId || [...p.streamable, ...p.unstreamable].includes(source.providerId));
        if (product) {
          source = { ...source, product, streamable: source.kind === "album" ? product.streamable.length > 0 : product.streamable.includes(source.providerId) };
          addSupport(id, { ...product, association: source.kind === "track" ? "recording" : "release" });
        }
      }
      if (!direct.has(id)) direct.set(id, []);
      direct.get(id).push(source);
      if (source.kind === "album") {
        const family = index.familyOf?.(id) || id;
        if (!families.has(family)) families.set(family, []);
        families.get(family).push(source);
      }
    };
    for (const [id, values] of Object.entries(generated.sources || {})) {
      if (!index.entity(id)) continue;
      for (const source of values) add(id, { ...source, acquired: true });
    }
    for (const identifier of archive.identifiers || []) {
      const entity = index.entity(identifier.subject);
      if (!entity || !["recording", "release", "release_group"].includes(entity.type)) continue;
      const kind = entity.type === "recording" ? "track" : "album";
      const productURL = bandcampProductURL(identifier.value);
      if (productURL && (identifier.evidence || []).some((id) => acceptedStatus.has(evidence.get(id)?.status))) {
        const product = productByURL.get(productURL) || { url: productURL, title: entity.name, kind: productURL.includes("/track/") ? "track" : "album", purchaseConfirmed: false };
        addSupport(entity.id, { ...product, association: kind === "track" ? "recording" : "release", evidence: identifier.evidence });
      }
      const provider = identifier.scheme === "spotify" ? "spotify"
        : ["apple_music", "apple_music_album_us", "apple_music_track_url"].includes(identifier.scheme) ? "apple" : null;
      if (!provider) continue;
      const witnesses = (identifier.evidence || []).map((id) => evidence.get(id)).filter((e) => e && acceptedStatus.has(e.status));
      if (!witnesses.length) continue;
      let parsed = providerURL(identifier.value, provider, kind);
      if (!parsed && provider === "apple" && kind === "album" && identifier.scheme === "apple_music_album_us" && /^[0-9]+$/.test(identifier.value))
        parsed = witnesses.map((e) => appleAlbumURL(e.url)).find((url) => url && url.storefront === "us" && url.providerId === identifier.value);
      if (!parsed) continue;
      add(entity.id, { ...parsed, provider, kind, title: entity.name, catalogLinked: true, sourceEntityId: entity.id, evidence: identifier.evidence });
    }
    // Product captures distinguish publicly streamable Bandcamp tracks from
    // purchase-only destinations; a store link is never a playback promise.
    for (const [id, source] of Object.entries(sources))
      if (index.entity(id)) add(id, { ...source, manual: true });
    // Broken Shadows' family starts in 2019; this is the expanded 2021 edition.
    const broken = "mb:c0cb34a4-3eb6-49c7-be3e-6d494e725781";
    if (index.entity(broken)) add(broken, { ...sources["mb:bcfcd17d-27d3-4c03-9956-32f8c414fb98"], manual: true, representative: true, listenerEntityId: "mb:bcfcd17d-27d3-4c03-9956-32f8c414fb98" });
    const rank = (source) => scopeRank(source) * 1000 + (source.streamable === false ? 500 : 0) + (source.provider === "bandcamp" && source.streamable === true ? 0 : source.provider === "apple" ? 10 : source.provider === "spotify" ? 20 : 30) + (source.manual ? 0 : source.acquired ? 1 : 2);
    function albums(id) {
      const family = index.familyOf?.(id) || id;
      const own = (direct.get(id) || []).filter((s) => s.kind === "album");
      const familySources = families.get(family) || [];
      const candidates = own.length ? [...own, ...familySources.filter((s) => s.manual || s.acquired)] : familySources;
      const result = [];
      for (const provider of ["apple", "spotify", "bandcamp"]) {
        const values = candidates.filter((s) => s.provider === provider);
        // Explicit reviewed/acquired representative editions resolve conflicts.
        const reviewed = values.filter((s) => s.manual || s.acquired);
        const safe = reviewed.length ? reviewed : unique(values);
        if (!reviewed.length && safe.length !== 1) continue;
        for (const source of safe) result.push({ ...source, representative: source.representative || source.sourceEntityId !== id, listenerEntityId: source.listenerEntityId || source.sourceEntityId || id });
      }
      return unique(result);
    }
    function choices(id) {
      if (cache.has(id)) return cache.get(id);
      const entity = index?.entity(id);
      if (!entity || !["recording", "release", "release_group"].includes(entity.type)) return [];
      let values = [];
      if (entity.type === "recording") {
        values = (direct.get(id) || []).filter((s) => s.kind === "track").map((s) => ({ ...s, match: "track" }));
        const placements = index.track(id)?.releases || [];
        for (const provider of ["apple", "spotify", "bandcamp"]) {
          if (values.some((s) => s.provider === provider && s.streamable !== false)) continue;
          const all = placements.map((album) => albums(album.id).filter((s) => s.provider === provider));
          const candidates = unique(all.flat());
          // Ambiguous sourced destinations never silently select an edition.
          if (candidates.length === 1) values.push({ ...candidates[0], match: "album", requestedTitle: entity.name, representative: true });
        }
      } else {
        values = albums(id).map((s) => ({ ...s, match: "album" }));
        if (index.releaseType?.(id) === "single") {
          const tracks = [...new Set((index.album(id)?.tracks || []).map((t) => t.id))];
          if (tracks.length === 1) {
            const exact = (direct.get(tracks[0]) || []).filter((s) => s.kind === "track").map((s) => ({ ...s, match: "track", matchedRecordingId: tracks[0] }));
            values = [...exact, ...values.filter((s) => !exact.some((t) => t.provider === s.provider))];
          }
        }
      }
      values = unique(values.sort((a,b) => rank(a)-rank(b))).map((source) => {
        const type = index.releaseType?.(source.sourceEntityId || source.listenerEntityId || id);
        const previewUrl = source.provider === "apple" && source.kind === "track"
          ? generated.previews?.[source.providerId] : undefined;
        return { ...source, previewUrl, entityId: id, key: sourceKey(source), releaseNoun: ({ album: "album", live_album: "live album", single: "single", ep: "EP", compilation: "compilation", playlist: "playlist", broadcast: "broadcast", bootleg: "recording" })[type] || "release" };
      });
      cache.set(id, values);
      return values;
    }
    const resolver = (id, selected) => {
      const values = choices(id).filter((s) => s.streamable !== false);
      if (selected) return values.find((s) => s.key === selected || s.provider === selected) || null;
      if (!values.length) return null;
      const bestScope = Math.min(...values.map(scopeRank));
      const scoped = values.filter((s) => scopeRank(s) === bestScope);
      const preferred = options.preferredProvider === undefined ? getPreference() : options.preferredProvider;
      return scoped.find((s) => s.provider === preferred) || scoped[0];
    };
    resolver.choices = choices;
    resolver.trackIds = () => direct.keys();
    resolver.supportLinks = (id) => {
      const entity = index?.entity(id);
      if (!entity || !["recording", "release", "release_group"].includes(entity.type)) return [];
      const ids = entity.type === "recording" ? [id, ...(index.track(id)?.releases || []).flatMap((r) => [r.id, index.familyOf?.(r.id)])] : [id, index.familyOf?.(id)];
      const values = ids.filter(Boolean).flatMap((key) => supportDirect.get(key) || []);
      if (entity.type !== "recording") {
        const family = index.familyOf?.(id) || id;
        for (const [key, products] of supportDirect) if (index.familyOf?.(key) === family) values.push(...products);
      }
      const seen = new Set();
      return values.filter((p) => bandcampProductURL(p.url) && !seen.has(p.url) && seen.add(p.url)).sort((a,b) => Number(Boolean(b.purchaseConfirmed))-Number(Boolean(a.purchaseConfirmed)));
    };
    resolver.searchLinks = (id) => {
      const entity = index?.entity(id);
      if (!entity || !["recording", "release", "release_group"].includes(entity.type)) return [];
      const track = entity.type === "recording" ? index.track?.(id) : null;
      const album = track ? index.releaseForRecording?.(track) || track.albums?.[0] || track.releases?.[0] : index.albumCard?.(id);
      const artistNames = [track?.artists, album && index.billedArtists?.(album.id), album?.primaryArtists, track?.releaseArtists]
        .map(artists => artists?.map(artist => artist.name).filter(Boolean).join(" "))
        .find(Boolean);
      const term = [artistNames, entity.name, track ? album?.name : ""].filter(Boolean).join(" ");
      return [{ provider: "apple", url: `https://music.apple.com/us/search?term=${encodeURIComponent(term)}` }, { provider: "spotify", url: `https://open.spotify.com/search/${encodeURIComponent(term)}` }];
    };
    return resolver;
  }
  let resolve = () => null,
    versionKey = id => id,
    graph,
    host,
    current = null,
    currentDestination = null,
    currentRecording = null,
    currentListing = null,
    currentCaption = "",
    versionQueue = null,
    program, upcoming, apple, autoplay = false,
    bound = false,
    returnFocus = null,
    minimized = false;
  function playerDestination(source) {
    const service = providerName(source);
    if (source.provider === "bandcamp") {
      const url = bandcampProductURL(source.url);
      if (!url || !new URL(url).pathname.startsWith(`/${source.kind}/`)) return null;
      return { url, label: `Open ${source.kind} on ${service}` };
    }
    const target = providerURL(source.url, source.provider, source.kind);
    if (!target) return null;
    const scope = source.match === "album" ? ` ${source.releaseNoun}` : "";
    return { url: source.provider === "apple" ? applePlayerURL(target.url) : target.url,
      label: `Open${scope} in ${service}` };
  }
  function playerLineup(track) {
    const atlas = root.ListeningAtlas;
    const context = track && atlas && graph.recordingContext?.(track);
    if (!context?.band) return "";
    const credited = new Set(context.members.map(person => person.id));
    const lineup = atlas.lineups.find(slots => slots.length === credited.size &&
      slots.every(slot => credited.has(atlas.members[slot].id)));
    return lineup?.map(slot => {
      const member = atlas.members[slot];
      return `<span>${atlas.voiceDot(member.id)}${escape(member.name.split(" ")[0])}</span>`;
    }).join("") || "";
  }
  function playerIdentity(id, recording, source, caption, kitLabel = "") {
    const track = recording && graph.track?.(recording);
    const info = track && root.AtlasVersions?.playerInfo?.(graph, track, source);
    if (recording) return {
      title: info ? track.name : [kitLabel || source.title, (!caption || kitLabel) && source.albumTitle].filter(Boolean).join(" · "),
      byline: info ? [info.name, info.year].filter(Boolean).join(" · ") : "",
      cover: info?.cover || "",
      lineup: playerLineup(track),
      caption: kitLabel && info ? "" : caption,
    };
    // An album fallback still identifies the provider's release and scope.
    const album = graph.albumCard?.(source.listenerEntityId || source.sourceEntityId || id);
    return {
      title: `${source.requestedTitle ? source.requestedTitle + " · " : ""}${source.releaseNoun} listener · ${source.title}${source.representative ? " · representative edition" : ""}`,
      byline: [source.artist || (album && graph.billing?.(album.id)), album?.date?.slice(0, 4)].filter(Boolean).join(" · "),
      cover: album?.id || "",
      lineup: "",
      caption: "",
    };
  }
  function playerCover(id) {
    return id ? root.coverTile?.(id, "music-player-jacket", true) || "" : "";
  }
  function updatePlayerIdentity({title, byline, cover, lineup, caption}) {
    for (const [selector, value] of [
      ["#music-player-title", title], [".music-player-byline", byline], [".music-recording-caption", caption],
    ]) {
      const element = host.querySelector(selector);
      if (!element) continue;
      element.textContent = value;
      element.hidden = !value;
    }
    const people = host.querySelector(".music-player-lineup");
    if (people) {
      people.innerHTML = lineup;
      people.hidden = !lineup;
    }
    const jacket = host.querySelector(".music-player-cover");
    if (jacket?.dataset && jacket.dataset.playerCover !== cover) {
      const artwork = playerCover(cover);
      jacket.dataset.playerCover = cover;
      jacket.innerHTML = artwork;
      jacket.hidden = !artwork;
    }
  }
  function serviceOptions(id, active, tracksOnly = false) {
    const values = (resolve.choices?.(id) || []).filter(s => !tracksOnly || s.match === "track");
    const services = [...new Map(values.filter((s) => s.streamable !== false).map((s) => [s.provider, values.find((v) => v.provider === s.provider && v.streamable !== false)])).values()];
    const buttons = services.filter((s) => s.key !== active?.key).map((s) => `<button type="button" data-music-listen="${escape(id)}" data-music-source="${escape(s.key)}">${escape(providerName(s))}<small>${s.match === "track" ? s.editionMatch ? escape(s.editionLabel || "publisher digital edition") : "exact recording" : escape(s.releaseNoun + (s.requestedTitle ? " fallback" : " player"))}${s.provider === "apple" ? " · preview / sign-in" : s.provider === "spotify" ? " · service playback" : " · public stream"}${s.catalogLinked ? " · catalog linked" : ""}</small></button>`).join("");
    const searches = (resolve.searchLinks?.(id) || []).filter((s) => !services.some((v) => v.provider === s.provider)).map((s) => `<a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">Search ${escape(providerName(s))}<small>Unverified search results</small></a>`).join("");
    return buttons + searches;
  }
  // Reviewed off-site leads. Keep these out of resolver choices, recommendation
  // queues and playback counts. A related single is not a confirmed promo match.
  function relatedLink(id) {
    if (id === "mb:913644a7-edd1-4a2b-9859-e244faa8f5d4")
      return '<a href="https://www.bridgeboymusic.com/electricbill/index.htm" target="_blank" rel="noopener noreferrer">Bill Carrothers’ album page ↗</a>';
    if (id === "mb:7f41be57-a3e8-4f3e-956e-1472edd49367")
      return '<a href="https://music.apple.com/us/album/stacks-of-cash-bonus-track/192862865?i=192863008" target="_blank" rel="noopener noreferrer">Related single · Stacks of Cash on Apple Music ↗</a>';
    return "";
  }
  function control(id) {
    const source = listenSource(id, undefined, true);
    const options = serviceOptions(id, source);
    if (!source) {
      const support = relatedLink(id) + supportControl(id);
      return options || support ? `<span class="music-listen-group music-without-player" data-music-control="${escape(id)}">${options ? `<details class="music-service-options music-search-fallback"><summary aria-label="Find audio services">Find audio</summary><div>${options}</div></details>` : ""}${support}</span>` : `<span class="listen-unavailable">Listening link unavailable</span>`;
    }
    const action = listenAction(id);
    const label = action.direct ? "Play preview"
      : source.match === "album" ? `Open ${source.releaseNoun} player`
      : source.editionMatch ? "Open digital edition" : "Open player";
    const detail = `${source.title}${source.albumTitle ? " · " + source.albumTitle : ""} · ${providerName(source)}`;
    const choice = options ? `<details class="music-service-options"><summary aria-label="Choose a listening service">Services</summary><div>${options}</div></details>` : "";
    return `<span class="music-listen-group" data-music-control="${escape(id)}"><button type="button" class="music-listen" data-music-listen="${escape(id)}" aria-controls="music-player" aria-label="${escape(label + ": " + detail)}"><span aria-hidden="true">${action.icon}</span> ${label}<small>${escape(source.match === "album" ? source.title : providerName(source))}</small></button>${choice}</span>`;
  }
  function supportControl(id) {
    const product = resolve.supportLinks?.(id)?.[0];
    if (!product) return "";
    const label = product.purchaseConfirmed ? product.sellerType === "institutional_archive" ? "Buy from Jazz Club Ferrara" : `Buy ${product.kind === "track" ? "track" : "album"} on Bandcamp` : "View on Bandcamp";
    const detail = product.purchaseConfirmed ? product.sellerType === "institutional_archive" ? "Venue archive · seller sets terms" : "Artist / label store · seller sets terms" : "Purchase availability unverified";
    return `<div class="music-player-support"><span>${escape(detail)}</span><a href="${escape(product.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(label + ": " + product.title)}">${escape(label)} ↗</a></div>`;
  }
  function preferenceControl() {
    return `<label class="music-player-preference">Preferred service for next selections<select data-music-preference aria-label="Preferred listening service"><option value="">Artist streams first</option>${["bandcamp", "apple", "spotify"].map((provider) => `<option value="${provider}"${getPreference() === provider ? " selected" : ""}>${providerName({ provider })}</option>`).join("")}</select><small>Remembered on this device. Exact recordings come first.</small></label>`;
  }
  function listenSource(id, selected, gesture) {
    const source = resolve(id, selected);
    // Every Listen gesture, including a queue step, follows the same service rules.
    if (!gesture || selected || getPreference() || source?.match !== "track") return source;
    return resolve.choices(id).find(choice => choice.match === "track" && choice.streamable !== false
      && scopeRank(choice) === scopeRank(source) && choice.previewUrl) || source;
  }
  const headphones = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16v-4a9 9 0 0 1 18 0v4M3 16a3 3 0 0 1 3-3h2v8H6a3 3 0 0 1-3-3zM21 16a3 3 0 0 0-3-3h-2v8h2a3 3 0 0 0 3-3z"/></svg>';
  function listenAction(id) {
    if (apple?.prefers(id)) return {direct:true,icon:"▶",label:"Play",description:"Play on Apple Music ·"};
    const source = listenSource(id, undefined, true);
    if (source?.match === "track" && source.previewUrl && current !== "track|" + sourceKey(source) + "|provider")
      return { direct:true, icon:"▶", label:"Play", description:"Play preview of" };
    return { direct:false, icon:headphones, label:"Open player", description:"Open player for" };
  }
  function compositionState(trigger = returnFocus) {
    // A filtered timeline or the home listening feature owns the queue.
    // Map controls duplicate recordings and never establish a stale queue.
    const local = "details[open] [data-local-versions][data-composition-id]";
    // A featured tune may have its own sequence alongside the four Silence rows.
    const home = trigger?.isConnected !== false && trigger?.closest?.(".at-tune[data-composition-id]");
    const timeline = home || root.document?.querySelector?.(".mf-versions[data-composition-id]")
      || root.document?.querySelector?.(".at-tracks[data-composition-id]")
      || (trigger?.isConnected !== false && trigger?.closest?.(local))
      || root.document?.querySelector?.(local);
    const compositionId = timeline?.dataset?.compositionId;
    if (!compositionId) return { buttons: [], timelineButtons: [], compositionId: null };
    const map = Array.from(root.document?.querySelectorAll?.(".mf-map[data-composition-id]") || [])
      .find(element => element.dataset.compositionId === compositionId);
    const selector = "[data-version-listen][data-music-listen]";
    const timelineButtons = Array.from(timeline.querySelectorAll?.(selector) || [])
      .filter(button => !button.closest?.(".av-picker"));
    const mapButtons = Array.from(map?.querySelectorAll?.(selector) || []);
    const pickerButtons = Array.from(root.document?.querySelectorAll?.(".av-picker [data-version-listen][data-music-listen]") || [])
      .filter(button => button.closest("[data-composition-id]")?.dataset.compositionId === compositionId);
    const featured = Array.from(root.document?.querySelectorAll?.(".at-tune [data-version-listen][data-music-listen]") || [])
      .filter(button => !timelineButtons.includes(button) &&
        timelineButtons.some(row => row.dataset.musicListen === button.dataset.musicListen));
    const buttons = [...timelineButtons, ...mapButtons, ...pickerButtons, ...featured];
    const original = timelineButtons.find(button => button.hasAttribute?.("data-original-version"))
      || mapButtons.find(button => button.closest?.(".mf-center"));
    return { buttons, timelineButtons, originalId: original?.dataset.musicListen, compositionId };
  }
  function activeQueue(state) {
    // Only the originating timeline may revise its filters/order. Keep shallow,
    // detached controls so stepping off-page never touches a removed view, and
    // resolve the current provider preference again for every explicit step.
    if (currentRecording && state.compositionId && (versionQueue
      ? versionQueue.compositionId === state.compositionId
      : state.timelineButtons.some(button => button.dataset.musicListen === currentRecording))) {
      versionQueue = {
        compositionId: state.compositionId,
        timelineButtons: state.timelineButtons.map(button => button.cloneNode(false)),
        originalId: state.originalId,
      };
    }
    const { timelineButtons, originalId } = versionQueue && versionQueue.compositionId !== state.compositionId
      ? versionQueue : state;
    if (!currentRecording) return { queue: [], index: -1 };
    const queue = [];
    const seen = new Set(), keysById = new Map();
    const activeGroup = versionKey(currentRecording);
    const groups = new Set();
    for (const button of timelineButtons) {
      const { musicListen: id, musicSource: selected } = button.dataset;
      const source = listenSource(id, selected, true);
      if (source?.match !== "track") continue;
      const key = sourceKey(source);
      // A deliberately selected edition remains the anchor. Do not swap
      // in its parent when a filter removes that exact recording.
      const group = versionKey(id);
      if (group === activeGroup && id !== currentRecording || groups.has(group)) continue;
      groups.add(group);
      keysById.set(id, key);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ button, key });
    }
    const originalKey = keysById.get(originalId);
    const originalIndex = queue.findIndex(entry => entry.key === originalKey);
    if (originalIndex > 0) queue.unshift(...queue.splice(originalIndex, 1));
    const anchor = keysById.get(currentRecording);
    // An explicit service choice can use a destination another listing opens by default.
    const stops = queue.filter(entry => entry.key === anchor || entry.key !== currentDestination);
    return { queue: stops, index: stops.findIndex(entry => entry.key === anchor) };
  }
  function syncComposition() {
    if (!host) return;
    const state = compositionState();
    const { queue, index } = activeQueue(state);
    const { buttons, compositionId } = state;
    host.setAttribute("data-in-composition", String(Boolean(compositionId)));
    // Featured and standalone buttons can be visible outside the active queue.
    const visible = root.document?.querySelectorAll?.(".at-tune [data-version-listen], .at-tracks [data-version-listen], .av-picker [data-version-listen]") || [];
    for (const button of new Set([...buttons,...visible])) {
      button.setAttribute("aria-pressed", String(button.dataset.musicListen === currentRecording));
    }
    // A highlighted version is the one being read. Mark the independent
    // player location even if the listener has switched to another jacket.
    for (const tab of root.document?.querySelectorAll?.(".av-rack [data-av-select]") || []) {
      const active = tab.dataset.avSelect === currentRecording;
      tab.dataset.inPlayer = String(active);
      const title = tab.getAttribute("title");
      if (title) tab.setAttribute("aria-label", title + (active ? " · In player" : ""));
    }
    const steps = host.querySelector(".music-version-steps");
    if (steps) steps.hidden = !!apple?.active() || index < 0 || queue.length < 2;
    updateNext(queue, index);
  }
  function appleProgram(mode) {
    if (!program || !currentRecording) return [];
    const {queue,index}=activeQueue(compositionState());
    return program.appleSequence(currentRecording,{
      mode, versions:{ids:queue.map(item=>item.button.dataset.musicListen),index},
      resolve:id=>apple.exact(id)?.providerId
    });
  }
  // A real SDK item change updates the dock and Recently played without
  // replacing the album, comparison, scroll position or keyboard focus.
  function appleTrack(entry,source) {
    if (!source || source.providerId!==entry.providerId) return;
    currentListing=currentRecording=entry.id;
    currentDestination=sourceKey(source);
    current="track|"+currentDestination+"|kit";
    currentCaption="";
    program.select(entry.id);
    updatePlayerIdentity(playerIdentity(entry.id, entry.id, source, source.artist || entry.reason, entry.label));
    const link=host.querySelector("[data-music-destination]");
    const target=playerDestination(source);
    if(link) {
      link.hidden=!target;
      if(target) link.href=target.url;
    }
    updateListingOptions(entry.id,source,false);
    syncComposition();
    root.AtlasListening?.refresh();
    root.AtlasJourney?.browsed?.(entry.id);
    root.AtlasJourney?.sync?.();
  }
  function updateNext(queue, index) {
    if (!program) return;
    const bar = host.querySelector(".music-up-next");
    upcoming = null;
    if (!bar) return;
    const ids = queue.map(entry=>entry.button.dataset.musicListen);
    const item = currentRecording && program.next(currentRecording, {ids,index});
    bar.hidden = !item;
    if (!item) {
      bar.replaceChildren();
      delete bar.dataset.signature;
      return;
    }
    const source = listenSource(item.id, undefined, true);
    const canAuto = !!(host.querySelector("audio") && source?.previewUrl && !source.editionMatch);
    upcoming = {...item,canAuto};
    const signature = JSON.stringify(upcoming);
    if (bar.dataset.signature === signature) return;
    bar.dataset.signature = signature;
    const auto = canAuto ? `<label><input type="checkbox" data-queue-auto ${autoplay ? "checked" : ""}>Autoplay previews</label>` : "";
    const version = item.kind === "versions";
    const title = escape(item.label);
    const action = source?.previewUrl ? "Play next preview" : "Open next player";
    bar.innerHTML = `<div class="music-up-line">
      ${root.AtlasListening.artwork(item.id,"music-up-art")}
      <div aria-live="polite" aria-atomic="true"><small>Up next · ${escape(item.reason)}</small><strong title="${title}">${title}</strong></div>
      ${version ? "" : `<button type="button" data-queue-next aria-label="${action} · ${title}" title="${action}">Next →</button>`}
      </div>${auto}`;
  }
  function advance(automatic) {
    if (!upcoming || !currentRecording) return false;
    const {id,canAuto} = upcoming;
    const source = listenSource(id, undefined, true);
    if (source?.match !== "track" || source.editionMatch || source.streamable === false ||
        sourceKey(source) === currentDestination || (automatic && (!canAuto || !source.previewUrl))) return false;
    const button = host.querySelector("[data-queue-next]") || host.querySelector("[data-queue-auto]");
    if (!button) return false;
    open(id, button, undefined, {advance:true,automatic});
    return currentRecording === id;
  }
  function releasePreview() {
    const audio = host?.querySelector("audio");
    if (!audio) return;
    audio.onerror = audio.onplaying = audio.onended = audio.onemptied = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
  function close() {
    if (!host) return;
    apple?.stop();
    // Removing the one provider frame stops its stream, including after a route hop.
    releasePreview();
    program?.reset();
    upcoming = null;
    autoplay = false;
    host.replaceChildren();
    host.hidden = true;
    root.document.body.classList.remove("has-music-player");
    root.document.body.classList.remove("music-player-minimized");
    minimized = false;
    current = null;
    currentDestination = null;
    currentRecording = null;
    currentListing = null;
    currentCaption = "";
    versionQueue = null;
    syncComposition();
    root.AtlasListening?.refresh();
    root.AtlasJourney?.sync?.();
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    else {
      const replacement = compositionState().buttons.find(button => button.dataset.musicListen === returnFocus?.dataset?.musicListen);
      (replacement || root.document.querySelector("#focus-stage h1, #content h1, #content h2, main"))?.focus?.({ preventScroll: true });
    }
  }
  function minimize(value = !minimized) {
    if (!host || !current) return;
    minimized = Boolean(value);
    host.setAttribute("data-minimized", String(minimized));
    const toggle = host.querySelector("[data-music-minimize]");
    toggle.textContent = minimized ? "Expand" : "Minimize";
    toggle.setAttribute("aria-expanded", String(!minimized));
    toggle.setAttribute(
      "aria-label",
      minimized ? "Expand player" : "Minimize player while listening",
    );
    const frame = host.querySelector("iframe") || host.querySelector("audio");
    // Hide only the existing frame's presentation: never replace or reload it.
    frame?.setAttribute("aria-hidden", String(minimized));
    frame?.setAttribute("tabindex", minimized ? "-1" : "0");
    if (minimized) root.document.body.classList.add("music-player-minimized");
    else root.document.body.classList.remove("music-player-minimized");
  }
  function revealCompositionControls(trigger, keyboard) {
    const { buttons, compositionId } = compositionState(trigger);
    if (!compositionId || !buttons.includes(trigger)) return;
    const selection = current;
    const recording = currentRecording;
    const frame = host.querySelector("iframe") || host.querySelector("audio");
    const reveal = () => {
      // A rerender, navigation or another selection cancels this user gesture.
      if (host.hidden || minimized || current !== selection || currentRecording !== recording || (host.querySelector("iframe") || host.querySelector("audio")) !== frame
        || trigger.isConnected === false || !compositionState().buttons.includes(trigger)) return;
      if (keyboard && root.document.activeElement === trigger) frame?.focus?.({ preventScroll: true });
    };
    if (typeof root.requestAnimationFrame === "function") root.requestAnimationFrame(reveal);
    else reveal();
  }
  const journeyOrigins = new Set(["discovery", "ticket"]);
  function previewOrigin(trigger) {
    const origin = trigger?.dataset?.journeyOrigin;
    if (journeyOrigins.has(origin)) return origin;
    if (trigger?.closest?.("[data-suggestion]")) return "suggestion";
    if (trigger?.closest?.("[data-version-listen], .mf-versions, .mf-listening-compare, .at-tracks")) return "version";
    if (trigger?.closest?.(".la-album-row")) return "album";
    if (trigger?.closest?.(".mf-center, .mf-recording-details")) return "recording";
    return "other";
  }
  function watchPreview(origin) {
    const audio = host.querySelector("audio");
    const status = host.querySelector("[data-preview-status]");
    const ending = host.querySelector("[data-preview-ending]");
    const active = () => !host.hidden && host.querySelector("audio") === audio;
    let started = false;
    audio.onerror = () => {
      if (active()) status.textContent = "Preview unavailable. Try the Apple Music player.";
    };
    audio.onplaying = () => {
      if (!active()) return;
      status.textContent = "";
      if (started) return;
      started = true;
      ending.innerHTML = "";
      root.AtlasAnalytics?.track?.("preview_started", { origin });
    };
    audio.onended = () => {
      if (!active() || !started) return;
      started = false;
      if (autoplay && upcoming?.canAuto && root.AtlasQueue?.finished(audio) && advance(true)) return;
      if (!upcoming) ending.innerHTML = root.AtlasJourney?.ending?.(currentRecording) || "";
    };
    audio.onemptied = () => {
      if (!active()) return;
      started = false;
      ending.innerHTML = "";
    };
  }
  function startPreview() {
    const audio = host.querySelector("audio");
    if (!audio || !audio.paused) return;
    const status = host.querySelector("[data-preview-status]");
    audio.play().catch(error => {
      if (host.querySelector("audio") !== audio || error.name === "AbortError") return;
      if (error.name === "NotAllowedError") status.textContent = "Press Play in the dock to hear the preview.";
      else audio.onerror?.();
    });
  }
  function retryPlayer() {
    const frame = host.querySelector("iframe");
    if (frame) {
      // Reassign the provider URL only on an explicit retry. The dock and its controls stay mounted.
      frame.src = frame.src;
      return;
    }
    const audio = host.querySelector("audio");
    if (audio) {
      host.querySelector("[data-preview-status]").textContent = "";
      audio.load();
      startPreview();
    }
  }
  function notifySelection(trigger, previousId, details, notifyJourney) {
    const id = currentRecording;
    if (id) {
      root.AtlasListening?.selected(id, trigger, previousId, details);
      if (notifyJourney) root.AtlasJourney?.selected?.(id, trigger, previousId, details);
    } else {
      root.AtlasListening?.refresh();
      root.AtlasJourney?.sync?.();
    }
  }
  function open(id, trigger, selected, options = {}) {
    const kitMode = options.appleMode || (trigger && !selected && !options.fullPlayer &&
      !options.advance && apple?.prefers(id) ? apple.mode() : "");
    const source = kitMode ? apple.exact(id) : listenSource(id, selected, Boolean(trigger));
    if (!source || !host) return;
    const recording = source.match === "track" ? source.matchedRecordingId || id : null;
    const inlineButton = compositionState(trigger).buttons.find(button => button.dataset.musicListen === (recording || id));
    const destination = source.match === "track" ? sourceKey(source) : null;
    const selectionKey = destination ? `track|${destination}` : `album|${id}|${sourceKey(source)}`;
    const keepFullPlayer = !selected && current === selectionKey + "|provider";
    const preview = Boolean(!kitMode && source.previewUrl && source.match === "track" && !options.fullPlayer && !keepFullPlayer
      && (trigger || current === selectionKey + "|preview"));
    const playerTrigger = Boolean(trigger && host.contains(trigger));
    const journeyTrigger = journeyOrigins.has(trigger?.dataset?.journeyOrigin);
    const keepMinimized = minimized && playerTrigger && (journeyTrigger || options.automatic);
    const notifyJourney = !playerTrigger || journeyTrigger || options.advance;
    // Retain the exact map/timeline trigger, including when duplicate controls
    // point at one recording. Service changes inside the player keep it too.
    returnFocus = playerTrigger
      ? returnFocus || inlineButton || root.document.activeElement
      : trigger || inlineButton || root.document.activeElement;
    const caption = recording
      ? trigger?.dataset?.versionCaption || inlineButton?.dataset?.versionCaption || (playerTrigger && currentRecording === recording ? currentCaption : "")
      : "";
    const identity = playerIdentity(id, recording, source, caption);
    const selection = `${selectionKey}|${kitMode ? "kit" : preview ? "preview" : "provider"}`;
    if (kitMode && current===selection && !options.appleMode && currentRecording===recording) {
      minimize(false);
      host.querySelector('[data-am="toggle"]')?.focus({preventScroll:true});
      return;
    }
    currentCaption = caption;
    const direct = playerDestination(source);
    const previousId = currentRecording;
    const listingChanged = currentListing !== id;
    const sameDestination = destination !== null && destination === currentDestination;
    if (!options.versionStep && !options.advance && (recording !== previousId || inlineButton && !playerTrigger)) versionQueue = null;
    currentDestination = destination;
    currentRecording = recording;
    currentListing = id;
    if (program && (!playerTrigger || options.advance || !recording || recording !== previousId)) {
      const origin = options.advance ? null : root.AtlasQueue.context(trigger);
      program.select(recording, origin);
    }
    if (current === selection && !kitMode) {
      if (preview && trigger) startPreview();
      updatePlayerIdentity(identity);
      const link = host.querySelector("[data-music-destination]");
      if (link && direct) link.href = direct.url;
      if (listingChanged) updateListingOptions(id, source, Boolean(inlineButton));
      minimize(keepMinimized);
      syncComposition();
      notifySelection(trigger, previousId, { sameDestination }, notifyJourney);
      if (!journeyTrigger && !inlineButton) host.querySelector("[data-music-close]")?.focus({ preventScroll: true });
      if (options.reveal && !journeyTrigger) revealCompositionControls(trigger, options.keyboard);
      return;
    }
    apple?.stop();
    current = selection;
    if (!preview) autoplay = false;
    const provider = preview ? "Apple Music preview" : providerName(source);
    const help = preview || kitMode ? "" : ' <span class="music-play-hint">Press play below</span>';
    const limits = kitMode ? "Apple Music subscription required. Only exact Apple Music matches are queued." : (source.editionNote ? source.editionNote + " " : "") + (
      source.provider === "apple"
        ? `${source.catalogLinked ? "Catalog-linked preview. " : ""}Preview length varies. Full tracks require Apple Music sign-in and subscription.`
        : source.provider === "spotify"
          ? `${source.catalogLinked ? "Catalog-linked player. " : ""}Spotify service playback may be a preview. Spotify controls sign-in, subscription and regional availability.`
          : "Official stream when available. Bandcamp controls access and replay limits.");
    const media = kitMode ? apple.controls() : preview
      ? `<audio id="music-player-embed" controls preload="none" aria-label="Apple Music preview of ${escape(source.title)}" src="${escape(source.previewUrl)}"></audio><span class="music-preview-status" role="status" data-preview-status></span><div data-preview-ending aria-live="polite"></div>`
      : `<iframe id="music-player-embed" class="${source.provider}-${source.kind}" title="${escape(provider + " player: " + source.title)}" src="${escape(embedURL(source))}" allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write" referrerpolicy="strict-origin-when-cross-origin" loading="eager"></iframe>`;
    // Cross-origin embeds cannot report whether the browser permitted playback.
    const access = source.provider === "bandcamp"
      ? '<p class="music-bandcamp-access">Private tabs may block cookies this player needs.</p>' : "";
    const externalLink = direct
      ? `<a data-music-destination href="${escape(direct.url)}" target="_blank" rel="noopener noreferrer">${escape(direct.label)} ↗</a>`
      : "";
    const fullPlayer = preview
      ? `<button type="button" data-music-listen="${escape(id)}" data-music-source="${escape(source.key)}" data-full-player>Open full player</button>`
      : "";
    const follow = source.match === "track" && root.AtlasJourney?.follow
      ? '<button type="button" data-follow-current>Follow the music</button>' : "";
    const retry=kitMode ? "" : '<button type="button" data-music-retry aria-controls="music-player-embed">Retry player</button>';
    const recovery = `<div class="music-player-recovery">${follow}${externalLink}${retry}${fullPlayer}</div>`;
    const offer = !kitMode && apple && program ? apple.offer(recording) : "";
    releasePreview();
    // Put the actual provider controls within reach on phones. Choose the
    // order before mounting the iframe, since moving it would restart playback.
    const embedFirst = !preview && !kitMode && root.matchMedia?.("(max-width:540px)")?.matches;
    const playerBody = embedFirst ? access + media + recovery + offer : recovery + access + offer + media;
    const artwork = playerCover(identity.cover);
    const record = `<div class="music-player-record"><span class="music-player-cover" data-player-cover="${escape(identity.cover)}" aria-hidden="true"${artwork ? "" : " hidden"}>${artwork}</span><div class="music-player-identity"><span class="music-provider">${provider}${help}</span><strong id="music-player-title">${escape(identity.title)}</strong><span class="music-player-byline"${identity.byline ? "" : " hidden"}>${escape(identity.byline)}</span><span class="music-recording-caption"${caption ? "" : " hidden"}>${escape(caption)}</span><span class="music-player-lineup"${identity.lineup ? "" : " hidden"}>${identity.lineup}</span></div></div>`;
    host.scrollTop = 0;
    host.innerHTML = `<div class="music-player-top">${record}<div class="music-player-actions"><button type="button" data-music-minimize aria-controls="music-player-embed" aria-expanded="true" aria-label="Minimize player while listening">Minimize</button><button type="button" data-music-close aria-label="Close player and stop listening">Close ×</button></div></div>${playerBody}<details class="music-player-options"><summary>Services &amp; listening preferences</summary><div class="music-player-services" role="group" aria-label="Other listening services">${serviceOptions(id, source, Boolean(inlineButton))}</div>${supportControl(id)}${preferenceControl()}<p class="music-player-bottom">${escape(limits)}</p></details>`;
    host.insertAdjacentHTML?.("afterbegin", '<nav class="music-version-steps" aria-label="Switch recordings" hidden><button type="button" data-version-step="-1" aria-label="Previous recording">← Previous</button><button type="button" data-version-step="1" aria-label="Next recording">Next →</button></nav>');
    if (!kitMode && program && recording) host.querySelector(embedFirst ? ".music-player-recovery" : ".music-player-options").insertAdjacentHTML("beforebegin",
      '<div class="music-up-next" hidden></div>');
    host.hidden = false;
    if (kitMode) apple.begin(kitMode);
    else apple?.ordinary(options.notice);
    if (preview) {
      watchPreview(previewOrigin(trigger));
      if (trigger) startPreview();
    }
    syncComposition();
    host.setAttribute("aria-labelledby", "music-player-title");
    host.setAttribute("role", "region");
    root.document.body.classList.add("has-music-player");
    minimize(keepMinimized);
    notifySelection(trigger, previousId, { sameDestination }, notifyJourney);
    if (options.notice) {
      if (options.restoreFocus) host.querySelector("[data-am]")?.focus({preventScroll:true});
      return;
    }
    if (kitMode && playerTrigger) {
      host.querySelector(".am-player")?.focus({preventScroll:true});
      return;
    }
    if (options.advance) {
      if (!options.automatic) (host.querySelector("[data-queue-next]") || host.querySelector("[data-music-close]"))?.focus({preventScroll:true});
    } else if (!journeyTrigger) {
      if (playerTrigger) host.querySelector(".music-player-options > summary")?.focus({ preventScroll: true });
      else if (!inlineButton && !trigger?.matches?.(".la-play")) host.querySelector("[data-music-close]")?.focus({ preventScroll: true });
      if (options.reveal) revealCompositionControls(trigger, options.keyboard);
    }
  }
  function updateListingOptions(id, source, tracksOnly) {
    const fullPlayer = host.querySelector("[data-full-player]");
    if (fullPlayer?.dataset) fullPlayer.dataset.musicListen = id;
    const services = host.querySelector(".music-player-services");
    if (!services?.parentElement) return;
    services.innerHTML = serviceOptions(id, source, tracksOnly);
    const support = services.parentElement.querySelector(".music-player-support");
    if (support) support.outerHTML = supportControl(id);
    else services.insertAdjacentHTML("afterend", supportControl(id));
  }
  function init(index) {
    graph = index;
    resolve = createResolver(index);
    versionKey = index.versionKey || (id => id);
    host = root.document?.getElementById("music-player");
    if (!root.document) return;
    syncComposition();
    if (bound) return;
    bound = true;
    // Follow wrapping, text zoom, provider controls and the expanded dock
    // without moving or re-creating the mounted player.
    if (host && root.ResizeObserver) {
      new root.ResizeObserver(() => {
        root.document.documentElement.style.setProperty("--music-player-height", host.offsetHeight + "px");
      }).observe(host, { box: "border-box" });
    }
    if (host && root.AtlasApple) apple=root.AtlasApple.create({
      host, choices:id=>resolve.choices(id), current:()=>currentRecording, plan:appleProgram,
      activate:(id,appleMode,button)=>open(id,button,undefined,{appleMode}),
      restore:(id,notice)=>open(id,host,apple.exact(id)?.key,{
        fullPlayer:true,notice,restoreFocus:host.contains(root.document.activeElement)
      }),
      track:appleTrack
    });
    root.document.addEventListener("click", (event) => {
      const next = event.target.closest?.("[data-queue-next]");
      if (next && host?.contains(next)) {
        event.preventDefault();
        advance(false);
        return;
      }
      const follow = event.target.closest?.("[data-follow-current]");
      if (currentRecording && follow && host?.contains(follow)) {
        event.preventDefault();
        root.AtlasJourney?.follow?.(currentRecording, follow);
        return;
      }
      const step = event.target.closest?.("[data-version-step]");
      if (step) {
        event.preventDefault();
        const { queue, index } = activeQueue(compositionState());
        if (index >= 0 && queue.length > 1) {
          const offset = Number(step.dataset.versionStep);
          const { button } = queue[(index + offset + queue.length) % queue.length];
          open(button.dataset.musicListen, button, button.dataset.musicSource, { versionStep: true });
          host.querySelector(`[data-version-step="${offset}"]`)?.focus({preventScroll:true});
        }
        return;
      }
      const closeButton = event.target.closest?.("[data-music-close]");
      if (closeButton) {
        event.preventDefault();
        close();
        return;
      }
      const minimizeButton = event.target.closest?.("[data-music-minimize]");
      if (minimizeButton) {
        event.preventDefault();
        minimize();
        return;
      }
      const retryButton = event.target.closest?.("[data-music-retry]");
      if (retryButton && host?.contains(retryButton)) {
        event.preventDefault();
        retryPlayer();
        return;
      }
      const button = event.target.closest?.("[data-music-listen]");
      if (button) {
        event.preventDefault();
        open(button.dataset.musicListen, button, button.dataset.musicSource, { reveal: true, keyboard: event.detail === 0, fullPlayer: button.hasAttribute("data-full-player") });
        button.closest?.(".music-service-options")?.removeAttribute("open");
      }
    });
    root.document.addEventListener("change", (event) => {
      if (event.target.matches?.("[data-queue-auto]") && host?.contains(event.target))
        autoplay = Boolean(event.target.checked && upcoming?.canAuto);
      if (event.target.matches?.("[data-music-preference]")) setPreference(event.target.value);
    });
    root.document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.defaultPrevented || minimized || !current || !host?.contains(event.target)) return;
      event.preventDefault();
      minimize(true);
      host.querySelector("[data-music-minimize]")?.focus({ preventScroll: true });
    });
  }
  const api = {
    init,
    attachQueue: queue => { program = queue; },
    currentId: () => currentRecording,
    control,
    listenAction,
    open,
    syncComposition,
    close,
    minimize,
    resolve: (id, selected) => resolve(id, selected),
    choices: (id) => resolve.choices?.(id) || [],
    trackIds: () => resolve.trackIds?.(),
    searchLinks: (id) => resolve.searchLinks?.(id) || [],
    getPreference,
    setPreference,
    supportLinks: (id) => resolve.supportLinks?.(id) || [],
    supportControl,
    relatedLink,
    bandcampProductURL,
    createResolver,
    embedURL,
    appleAlbumURL,
    providerURL,
  };
  root.MusicPlayback = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
