/* The sleeve and the map share six colors, three lineups and sixteen studio
   albums. Stable short links point to graph identities, never to title guesses. */
(function (root) {
  "use strict";
  const band = "mb:b9bede5d-89b6-4c43-9c45-ca3930cf4db8";
  const members = [
    [
      "reid",
      "Reid Anderson",
      "Bass",
      "#f6cf7e",
      -59,
      312,
      10,
      "9c2b04fd-0ba6-4fe1-88a1-988104a45b9f",
    ],
    [
      "dave",
      "Dave King",
      "Drums",
      "#c3b0f4",
      121,
      312,
      10,
      "bf3349eb-c793-489e-92f1-b93d76b78560",
    ],
    [
      "ethan",
      "Ethan Iverson",
      "Piano",
      "#fa9196",
      61,
      204,
      7,
      "bd6637bd-38bf-491e-8036-3044c139aec1",
    ],
    [
      "orrin",
      "Orrin Evans",
      "Piano",
      "#8bbffa",
      1.5,
      39,
      3,
      "7a0855b4-d090-4571-a2a6-1063bb4e58df",
    ],
    [
      "ben",
      "Ben Monder",
      "Guitar",
      "#ff986b",
      181,
      65,
      4,
      "aea9b5e5-baa1-4abd-8481-a5b85a735b4a",
    ],
    [
      "chris",
      "Chris Speed",
      "Tenor sax & clarinet",
      "#74e2ce",
      241,
      65,
      4,
      "6dc88fe0-ed51-41e8-95a0-5252ad326019",
    ],
  ].map(([key, name, part, color, angle, span, lines, uuid]) => ({
    key,
    name,
    part,
    color,
    angle,
    span,
    lines,
    id: "mb:" + uuid,
  }));
  function voiceDot(id) {
    const member = members.find(m => m.id === id);
    const fill = member ? ` style="background-color:${member.color}"` : "";
    return `<i class="atlas-voice-dot" aria-hidden="true"${fill}></i>`;
  }
  const lineups = [
    [0, 1, 2],
    [0, 1, 3],
    [0, 1, 4, 5],
  ];
  // Release-group identities from docs/core-inventory.md. Years follow the sleeve.
  const studio = [
    [2001, "e6fc8245-932f-3c34-b002-18719eaeac8d", "The Bad Plus (Motel)"],
    [2003, "a3ce07b4-fb8d-3413-ad8d-de15977cc5e2", "These Are the Vistas"],
    [2004, "9980bd05-f20f-3690-abca-0f3fc6182931", "Give"],
    [2005, "9acccd5f-7c39-3769-aa54-c38ddf8cdb83", "Suspicious Activity?"],
    [2007, "2855fbba-9d3b-3aea-bec1-186d6f689e11", "Prog"],
    [2009, "968e2cb4-c4e8-3867-ac61-985a026732b7", "For All I Care"],
    [2010, "ae5dbeac-2830-4470-8150-d491b83f57d4", "Never Stop"],
    [2012, "64e3d262-0265-4fc8-bf86-7766045b0bbf", "Made Possible"],
    [2014, "d50424c7-4c06-4bc7-b271-5991a6cbed87", "The Rite of Spring"],
    [2014, "c41d997c-0909-4c1a-9269-dc15b518f5d2", "Inevitable Western"],
    [2015, "82d8a913-f56f-4aec-9447-0bfe86c8b04b", "The Bad Plus Joshua Redman"],
    [2016, "8d7ed6d5-9835-4108-b34f-1a4a12e2c91e", "It’s Hard"],
    [2018, "42d530d2-81a6-4f84-a316-17bf725e5ddf", "Never Stop II"],
    [2019, "94072d76-78a9-47d5-b768-951a0cef6764", "Activate Infinity"],
    [2022, "f11f682c-87a3-4cca-81dd-91271a8734da", "The Bad Plus"],
    [2024, "a8aa1416-ef62-42c6-be11-824ae56cafa9", "Complex Emotions"],
  ].map(([year, uuid, name], i) => ({
    name,
    year,
    id: "mb:" + uuid,
    era: i < 12 ? 0 : i < 14 ? 1 : 2,
  }));
  const routes = new Map([
    ["band", band],
    ...members.map((m) => [m.key, m.id]),
    ["street-woman", "mb:07e53103-cabc-3dc3-bbd1-a475ccb76cf0"],
    ["knowing-me", "mb:5a39694e-ec79-3ac5-988c-33b2913a6402"],
    ["silence", "mb:d5971daf-f257-4ac2-998d-dbeb07a48e03"],
    ["teen-spirit", "mb:9840e142-269d-3fa3-9805-041a9235c18a"],
    ["sun-wall", "work:edn1208-2"],
    ...studio.map(({ id }, i) => ["album-" + (i + 1), id]),
  ]);
  function displayEntity(e) {
    // FSNT-107 and its family carry the reviewed alias. The 2022 album does not.
    if (["release", "release_group"].includes(e.type) && e.name === "The Bad Plus"
        && e.attributes?.aliases?.includes("Motel")) return { ...e, name: "The Bad Plus (Motel)" };
    return e.attributes?.display_name_en ? { ...e, name: e.attributes.display_name_en } : e;
  }
  function destination(hash) {
    return routes.get(hash.slice(1).toLowerCase());
  }

  // The opposed sectors in the print artwork alternate which ring is visible
  // above the other. These are seam angles, in degrees clockwise from the top.
  const seams = [
    [0, 1, 98.4, 289.4],
    [0, 2, 81.5, 231.7],
    [3, 0, 187, 416.3],
    [0, 4, 137.2, 313.8],
    [5, 0, 144.5, 374.3],
    [2, 1, 190.8, 323.6],
    [3, 1, 136.6, 305.5],
    [1, 4, 237.7, 373.3],
    [1, 5, 267.7, 399.2],
    [2, 3, 123.3, 270],
    [2, 4, 213.4, 352.6],
    [2, 5, 256.5, 404.6],
    [3, 4, 188.6, 372.6],
    [3, 5, 185.9, 390.8],
    [5, 4, 94.1, 295],
  ];
  const rad = Math.PI / 180;
  const pt = (a, r) =>
    [r * Math.sin(a), -r * Math.cos(a)].map((x) => +x.toFixed(2)).join(" ");
  function contour(i, f) {
    const m = members[i],
      phase = i * 0.82 + f * 0.74;
    return (
      Array.from({ length: 288 }, (_, j) => {
        const a = j * 1.25 * rad;
        const radius =
          121 +
          34 * Math.cos(a) +
          9.5 * Math.sin(2 * a) +
          4.5 * Math.sin(3 * a - 0.66);
        const span = Math.min(
          radius - 56,
          6 +
            (radius - 64) *
              (0.375 +
                0.145 * Math.sin(a + 0.6) +
                0.045 * Math.sin(3 * a - 0.4)),
        );
        const ripple =
          0.448 *
          (Math.sin(5 * a + phase) +
            0.44 * Math.sin(9 * a + phase * 2) +
            0.22 * Math.cos(17 * a - phase * 3));
        return (
          (j ? "L" : "M") +
          pt(
            a + m.angle * rad,
            radius - f * (0.2 + (0.8 * m.span) / 312) * span + ripple,
          )
        );
      }).join("") + "Z"
    );
  }
  // The web mark is centered on the drum. Only the folding jacket has leads
  // to the back panel, a city and a date. The offline renderer shares this frame.
  const markSize = 360;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { seams, markSize };
  }
  // Bring the selected musician to the front as on their own jacket.
  // Cache the interior lines only when that ring is first explored.
  const grooves = [];
  function interior(i) {
    const steps = members[i].lines;
    return grooves[i] ??= Array.from({ length: steps - 1 }, (_, n) =>
      contour(i, (n + 1) / steps),
    ).join("");
  }
  // Reuse the six jacket contours without duplicating the home SVG's IDs.
  const badges = new Map();
  function artistMark(id) {
    const i = members.findIndex(m => m.id === id);
    if (i === -1) return "";
    if (!badges.has(id)) {
      const span = markSize / 2;
      badges.set(id, `<div class="ar-mark" aria-hidden="true"><img src="atlas-cover.webp?rings" alt="">
        <svg viewBox="${-span} ${-span} ${markSize} ${markSize}" fill="none" stroke="${members[i].color}">
        <path d="${contour(i,0)}${contour(i,1)}" fill="#101414" fill-rule="evenodd" stroke-width="1.5"/>
        <path d="${interior(i)}" stroke-width="1.3"/></svg></div>`);
    }
    return badges.get(id);
  }
  let cachedArt;
  function weave() {
    if (cachedArt) return cachedArt;
    const frame = `${-markSize / 2} ${-markSize / 2} ${markSize} ${markSize}`;
    const shapes = members.map((m, i) =>
      `<g id="ink-${i}" data-ring="${m.key}" stroke="${m.color}">
        <path id="shape-${i}" fill="#101414" fill-rule="evenodd" stroke-width="1.2"
          d="${contour(i, 0)}${contour(i, 1)}"/>
        <path id="grooves-${i}" fill="none" stroke-width=".96"/>
      </g>`,
    ).join("");
    cachedArt = `<img src="atlas-cover.webp?rings" width="1080" height="1080" fetchpriority="high"
        alt="Six interlocking rings around The Bad Plus, one for each musician.">
      <svg class="at-weave" viewBox="${frame}"
        aria-label="Choose a ring to explore a musician.">
        <defs>${shapes}</defs>
        <use class="at-highlight" pointer-events="none"/>
        <a class="at-hit" tabindex="-1" aria-hidden="true">
          <rect x="${-markSize / 2}" y="${-markSize / 2}" width="${markSize}" height="${markSize}" fill="transparent"/>
        </a>
        <a class="at-band" href="#band" aria-label="Explore The Bad Plus">
          <circle r="54" fill="transparent"/>
        </a>
      </svg>`;
    return cachedArt;
  }
  function hero(ready = false, failed = false) {
    return `<section class="at-hero" aria-labelledby="atlas-title">
      <div class="at-print">${weave()}</div>
      <div class="at-title"><p class="at-kicker">An independent fan guide</p>
      <h1 id="atlas-title">The Bad <em>Plus</em></h1>
      <p>Original tunes, plus Nirvana, ABBA and Ornette Coleman.</p></div>
      <div class="at-actions">
        <div class="at-tunes">${heroTunes.map(tune => heroTune(tune, ready, failed)).join("")}</div>
        <button type="button" class="at-enter" aria-controls="at-studio-title">Studio albums <span aria-hidden="true">↓</span></button>
      </div>
      <div class="at-people"><div class="at-choose"><span>Choose a ring or name</span>
        <a href="#together">Played together <span aria-hidden="true">→</span></a></div>
      <nav class="at-roster" aria-label="Explore the six musicians">${members.map((m) => `<a href="#${m.key}" data-voice="${m.key}" style="--voice:${m.color}"><i></i><span><strong>${m.name}</strong><small>${m.part}</small></span><b aria-hidden="true">↗</b></a>`).join("")}</nav>
      </div>
    </section>`;
  }
  // The sleeve is available before the larger graph. Its titles and short
  // links are checked against the release families in check_atlas_catalog.cjs.
  function releaseLink() {
    return `<a class="at-more" href="${esc(focusLink(band, { releaseType: "all" }))}">All releases, live recordings and singles →</a>`;
  }
  function studioShelf(ready = true, failed = false) {
    return `<section class="at-studio" aria-labelledby="at-studio-title"><div class="at-section"><h2 id="at-studio-title" tabindex="-1">Studio albums</h2><span class="at-count" aria-live="polite">${studio.length} albums</span></div>
      <p class="at-byline"><a href="#band">The Bad Plus ↗</a> · filter by lineup</p>
      <div class="at-filter" role="group" aria-label="Filter studio albums by lineup">${["All lineups", "With Iverson", "With Evans", "With Speed & Monder"].map((label, i) => `<button data-era="${i - 1}" aria-pressed="${i === 0}">${label}</button>`).join("")}</div>
      <ol class="at-list">${studio.map((entry, i) => {
          const { year, id, era } = entry;
          const album = ready && entity(id);
          const players = lineups[era].map((j) => members[j]);
          const link = failed ? 'aria-disabled="true"' : `href="#album-${i + 1}"`;
          return `<li data-lineup="${era}"><a ${link}>${root.coverTile?.(id, "ar-studio-art", false, entry) || ""}<time>${year}</time><span>${album ? esc(album.name) : entry.name}</span><span class="at-dots" aria-label="${players.map((m) => m.name).join(", ")}">${players.map((m) => `<i style="--voice:${m.color}"></i>`).join("")}</span>${failed ? "" : '<b aria-hidden="true">↗</b>'}</a></li>`;
        }).join("")}</ol>
      ${ready ? releaseLink() : ""}</section>`;
  }
  // Keep these destinations independent of the graph and audio index. The
  // release check verifies each against the recording and performer credits.
  const tracks = [
    ["primary:vast:recording:9", "Reid Anderson", "The Vastness of Space", 2000,
      "https://freshsoundrecords1.bandcamp.com/track/silence-is-the-question"],
    ["mb:73318707-a0fe-421d-8951-67b387bec992", "The Bad Plus", "These Are the Vistas", 2003,
      "https://music.apple.com/us/album/silence-is-the-question/193535775?i=193536783"],
    ["mb:34249bc6-62b1-482f-8c83-4974328e2d4b", "The Bad Plus", "Blunt Object: Live in Tokyo", 2005,
      "https://music.apple.com/us/album/silence-is-the-question/191021799?i=191022378"],
    ["mb:2b6b4740-c9c9-4719-a67b-49d6637b9b60", "The Bad Plus & Joshua Redman", "The Bad Plus Joshua Redman", 2015,
      "https://music.apple.com/us/album/silence-is-the-question/982088556?i=982088568"],
  ];
  const anthemWork = "work:anthem-for-the-earnest-dave-king";
  const anthemTrio = "mb:1d012f5e-1034-4472-b1f9-335c95067cc0";
  const heroTunes = [
    { title: "Anthem for the Earnest", subtitle: "Dave King’s tune, from trio to quartet",
      id: anthemTrio, work: anthemWork, next: "mb:665f6b6a-eae6-4272-a4ee-aebf1ff6aab1",
      href: `#focus=${encodeURIComponent(anthemWork)}&amp;scope=all&amp;version=${encodeURIComponent(anthemTrio)}`,
      directUrl: "https://music.apple.com/us/album/anthem-for-the-earnest/159382510?i=159382555", service: "Apple Music" },
    { title: "Silence Is the Question", subtitle: "Reid Anderson’s original, then three more",
      id: tracks[0][0], href: "#silence", directUrl: tracks[0][4], service: "Bandcamp" },
  ];
  const headphones = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16v-4a9 9 0 0 1 18 0v4M3 16a3 3 0 0 1 3-3h2v8H6a3 3 0 0 1-3-3zM21 16a3 3 0 0 0-3-3h-2v8h2a3 3 0 0 0 3-3z"/></svg>';
  function heroTuneControl(tune, ready, failed) {
    if (failed) return `<a class="at-direct" href="${tune.directUrl}" target="_blank" rel="noopener noreferrer"
      aria-label="Listen to ${tune.title} on ${tune.service}">${tune.service} <span aria-hidden="true">↗</span></a>`;
    if (!ready) return "";
    const action = root.MusicPlayback?.listenAction?.(tune.id);
    return `<button type="button" class="at-tune-button" data-music-listen="${tune.id}" data-version-listen aria-pressed="false"
      aria-controls="music-player" aria-label="${action?.description || "Open player for"} ${tune.title}">${headphones}</button>
      ${tune.next ? `<button type="button" hidden data-version-listen data-music-listen="${tune.next}"></button>` : ""}`;
  }
  function heroTune(tune, ready, failed) {
    return `<div class="at-tune"${tune.work ? ` data-composition-id="${tune.work}"` : ""}>
      <div class="at-tune-control">${heroTuneControl(tune, ready, failed)}</div>
      <a class="at-tune-title" href="${tune.href}"><strong>${tune.title}</strong><small>${tune.subtitle}</small></a>
    </div>`;
  }
  const firstListen = {
    reid: ["Love Is the Answer", "https://freshsoundrecords1.bandcamp.com/track/love-is-the-answer"],
    dave: ["1972 Bronze Medalist", "https://freshsoundrecords1.bandcamp.com/track/1972-bronze-medalist"],
    ethan: ["Labyrinth", "https://freshsoundrecords1.bandcamp.com/track/labyrinth"],
    orrin: ["Boffadem", "https://music.apple.com/us/album/boffadem/1330856784?i=1330856900"],
    ben: ["Li Po", "https://music.apple.com/us/album/li-po/1850059800?i=1850059822"],
    chris: ["Cupcakes One", "https://music.apple.com/us/album/cupcakes-one/1850059800?i=1850059818"],
  };
  const direct = (label, href) => `<a class="at-direct" href="${href}" target="_blank" rel="noopener noreferrer">
    <span>${label}</span><small>${href.includes(".bandcamp.com/") ? "Bandcamp" : "Apple Music"} ↗</small></a>`;
  const memberLinks = (picks = members) => picks.map(m => {
    const [song, href] = firstListen[m.key];
    return direct((picks.length === 1 ? "" : m.name + " · ") + song, href);
  }).join("");
  function opening(hash, failed) {
    const id = destination(hash) || new URLSearchParams(hash.slice(1)).get("focus");
    const selected = members.find(m => m.id === id);
    const album = studio.find(a => a.id === id);
    const title = /^#together(?:\?|$)/.test(hash) ? "Played together" : selected?.name || album?.name || "The Bad Plus";
    const status = failed ? "The catalog couldn’t load. You can still listen on Apple Music or Bandcamp." : "Opening the full catalog…";
    const progress = `<div class="at-progress"><span role="status">${status}</span>
      ${failed ? '<button class="button" data-atlas-retry>Try again ↻</button>' : ""}</div>`;
    if (!hash || hash === "#opportunities") {
      const backup = failed ? `<details class="at-backup"><summary>More direct links · one track per musician</summary>${memberLinks()}</details>` : "";
      return hero(false, failed) + `<div class="at-sides" data-opening-home>
        ${studioShelf(false, failed)}
        <section class="at-play" aria-labelledby="at-tune">${featured(false, failed)}${backup}</section>
        ${failed ? progress : `<span class="at-loading" role="status">${status}</span>`}</div>`;
    }
    if (album && !failed) return `<section class="at-opening"><h1>${title}</h1>${progress}</section>`;
    if (!selected && !failed) return `<section class="at-opening">${progress}</section>`;
    const roster = `<nav class="at-roster" aria-label="Choose a musician">${members.map(m =>
      `<a href="#${m.key}" style="--voice:${m.color}"${selected === m ? ' aria-current="page"' : ""}><i></i>${m.name}</a>`).join("")}</nav>`;
    return `<section class="at-opening${failed ? " error" : ""}">
      <h1>${title}</h1>${progress}
      ${roster}
      <h2>${selected ? "With " + selected.name : "One track from each musician"}</h2>
      ${memberLinks(selected ? [selected] : members)}
      <h2>Silence Is the Question</h2>
      ${tracks.map(([, , album, year, href]) => direct(year + " · " + album, href)).join("")}
    </section>`;
  }
  function morePaths() {
    const p = pathwayIds;
    const paths = [
      ["#street-woman", "Street Woman", "Ornette Coleman, The Bad Plus and Broken Shadows"],
      ["#knowing-me", "Knowing Me, Knowing You", "ABBA and The Bad Plus"],
      ["#teen-spirit", "Smells Like Teen Spirit", "Nirvana and The Bad Plus"],
      [
        "#sun-wall",
        "Sun Wall",
        "The quartet and a possible solo piano version",
      ],
      [
        focusLink(p.reid, { lens: "collaborators", pairId: p.dave }),
        "Anderson & King",
        "Their shared recording timeline",
      ],
      [
        focusLink(p.quartet, {
          personId: p.reid,
          role: "composer",
          bandId: p.band,
        }),
        "Reid’s quartet compositions",
        "The Bad Plus · 2022",
      ],
      [focusLink(p.ringing), "I’ve Been Ringing You", "Dave King’s trio"],
      [
        "#pathways",
        "Discovery pathways",
        "More recordings, bands and connections",
      ],
    ];
    return `<div class="at-paths"><h3>More ways in</h3>
      ${paths.map(([href, title, subtitle]) => `<a class="at-path" href="${esc(href)}"><span><strong>${title}</strong><small>${subtitle}</small></span><b aria-hidden="true">↗</b></a>`).join("")}</div>`;
  }
  function featured(ready, failed = false, graph) {
    return `<div class="at-feature"><p class="at-kicker">One tune &nbsp; / &nbsp; Four recordings</p>
      <h2 id="at-tune" tabindex="-1"><a href="#silence">Silence Is the Question</a></h2>
      <p class="at-byline">Hear Reid Anderson’s original, then follow the tune through three Bad Plus recordings.</p>
      <div class="at-tracks" data-composition-id="${destination("#silence")}">${tracks
        .map(([id, artist, title, date, href]) => {
          if (!ready && !failed) return `<div><a class="at-pending" href="#focus=${encodeURIComponent(id)}"><strong>${artist}</strong><small>${title} · ${date}</small></a></div>`;
          if (failed) return `<div>${direct(`<strong>${artist}</strong><small>${title} · ${date}</small>`, href)}</div>`;
          const song = graph?.songForRecording(id);
          const trackLink = song ? focusLink(song, {scope:"all", version:id}) : focusLink(id);
          const label = esc(artist + " · " + title);
          const action = root.MusicPlayback?.listenAction?.(id) || {description:"Open player for", label:"Open player", icon:"♫"};
          return `<div><button type="button" data-music-listen="${id}" data-version-listen aria-pressed="false" data-version-caption="${label} · ${date}" title="${action.label}" aria-label="${action.description} Silence Is the Question by ${esc(artist)} on ${esc(title)}" aria-controls="music-player"><span aria-hidden="true">${action.icon}</span></button><a href="${esc(trackLink)}">${root.AtlasListening?.artwork?.(id,"ar-home-art") || ""}<span><strong>${esc(artist)}</strong><small>${esc(title)} · ${date}</small></span></a>${root.AtlasListening?.saveButton({id, name:artist + " · " + title}) || ""}</div>`;
        })
        .join(
          "",
        )}</div><a class="at-more" href="#silence">Compare the recordings →</a></div>`;
  }
  function home(graph) {
    return hero(true) + `<div class="at-sides">${studioShelf()}
      <section class="at-play" aria-labelledby="at-tune">${featured(true, false, graph)}${morePaths()}</section></div>`;
  }
  // A completed download is not a new navigation. Preserve the shelf, filter,
  // heading and scroll position even when a visitor is already reading a row.
  function finishOpening(container, graph) {
    const sides = container.querySelector("[data-opening-home]");
    if (!sides) return false;
    const rows = [...sides.querySelectorAll(".at-tracks > div")];
    const focused = rows.find(row => row.contains(document.activeElement));
    const anchor = focused || [...sides.querySelectorAll(".at-list li, .at-tracks > div")]
      .find(row => row.getBoundingClientRect().bottom > 0) || sides;
    const top = anchor.getBoundingClientRect().top;
    const template = document.createElement("template");
    template.innerHTML = featured(true, false, graph);
    const live = template.content.querySelectorAll(".at-tracks > div");
    rows.forEach((row, i) => row.replaceChildren(...live[i].childNodes));
    container.querySelectorAll(".at-tune-control").forEach((control, i) => {
      control.innerHTML = heroTuneControl(heroTunes[i], true, false);
    });
    sides.querySelector(".at-loading").remove();
    sides.removeAttribute("data-opening-home");
    sides.querySelector(".at-play").insertAdjacentHTML("beforeend", morePaths());
    sides.querySelector(".at-studio").insertAdjacentHTML("beforeend", releaseLink());
    focused?.querySelector("[data-version-listen]").focus({preventScroll:true});
    if (window.scrollY > 0 && anchor.isConnected)
      window.scrollBy(0, anchor.getBoundingClientRect().top - top);
    return true;
  }
  function wire(container) {
    const area = container.querySelector(".at-hero");
    if (!area) return;
    if (!area.dataset.bound) wireHero(area, container);
    const list = container.querySelector(".at-studio");
    if (!list || list.dataset.bound) return;
    list.dataset.bound = "true";
    window.MusicPlayback?.syncComposition();
    list.addEventListener("click", (e) => {
      const filter = e.target.closest("[data-era]");
      if (!filter) return;
      let count = 0;
      for (const row of list.querySelectorAll("[data-lineup]")) {
        row.hidden =
          filter.dataset.era !== "-1" &&
          row.dataset.lineup !== filter.dataset.era;
        if (!row.hidden) count++;
      }
      for (const button of list.querySelectorAll("[data-era]"))
        button.setAttribute("aria-pressed", button === filter);
      list.querySelector(".at-count").textContent = count + " albums";
    });
  }
  function wireHero(area, container) {
    area.dataset.bound = "true";
    area.addEventListener("click", event => {
      const action = event.target.closest(".at-enter");
      if (!action) return;
      const heading = container.querySelector("#" + action.getAttribute("aria-controls"));
      heading.focus({preventScroll:true});
      heading.closest(".at-feature, .at-studio").scrollIntoView({block:"start"});
    });
    function cue(key) {
      if (area.dataset.cue === key) return;
      area.dataset.cue = key;
      const ink = area.querySelector(".at-highlight");
      const i = members.findIndex((m) => m.key === key);
      if (i < 0) ink.removeAttribute("href");
      else {
        const lines = area.querySelector("#grooves-" + i);
        if (!lines.hasAttribute("d")) lines.setAttribute("d", interior(i));
        ink.setAttribute("href", "#ink-" + i);
      }
      area
        .querySelectorAll("[data-voice]")
        .forEach((link) =>
          link.classList.toggle("is-cued", link.dataset.voice === key),
        );
    }
    const svg = area.querySelector(".at-weave");
    const hit = svg.querySelector(".at-hit");
    const contours = members.map((_, i) => svg.querySelector("#shape-" + i));
    function selectRing(event) {
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(
        matrix.inverse(),
      );
      const bearing = (Math.atan2(local.x, -local.y) / rad + 360) % 360;
      const choices = contours.map((path) => path.isPointInFill(local));
      const visible = choices.slice();
      for (const [i, j, a, b] of seams) {
        if (choices[i] && choices[j])
          visible[(bearing - a + 360) % 360 < b - a ? j : i] = false;
      }
      const i = visible.indexOf(true);
      if (i < 0) {
        hit.removeAttribute("href");
        cue("");
      } else {
        hit.setAttribute("href", "#" + members[i].key);
        cue(members[i].key);
      }
    }
    for (const event of ["pointermove", "pointerdown", "click"])
      hit.addEventListener(event, selectRing);
    for (const event of ["pointerover", "focusin"])
      area.addEventListener(event, (e) =>
        cue(e.target.closest("[data-voice]")?.dataset.voice || ""),
      );
    for (const event of ["pointerleave", "focusout"])
      area.addEventListener(event, () => cue(""));
  }
  root.ListeningAtlas = {
    artistMark,
    voiceDot,
    members,
    band,
    studio,
    lineups,
    destination,
    displayEntity,
    opening,
    finishOpening,
    hero,
    home,
    wire,
  };
})(typeof window !== "undefined" ? window : globalThis);
