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
  const lineups = [
    [0, 1, 2],
    [0, 1, 3],
    [0, 1, 4, 5],
  ];
  // Release-group identities from docs/core-inventory.md. Years follow the sleeve.
  const studio = [
    [2001, "e6fc8245-932f-3c34-b002-18719eaeac8d"],
    [2003, "a3ce07b4-fb8d-3413-ad8d-de15977cc5e2"],
    [2004, "9980bd05-f20f-3690-abca-0f3fc6182931"],
    [2005, "9acccd5f-7c39-3769-aa54-c38ddf8cdb83"],
    [2007, "2855fbba-9d3b-3aea-bec1-186d6f689e11"],
    [2009, "968e2cb4-c4e8-3867-ac61-985a026732b7"],
    [2010, "ae5dbeac-2830-4470-8150-d491b83f57d4"],
    [2012, "64e3d262-0265-4fc8-bf86-7766045b0bbf"],
    [2014, "d50424c7-4c06-4bc7-b271-5991a6cbed87"],
    [2014, "c41d997c-0909-4c1a-9269-dc15b518f5d2"],
    [2015, "82d8a913-f56f-4aec-9447-0bfe86c8b04b"],
    [2016, "8d7ed6d5-9835-4108-b34f-1a4a12e2c91e"],
    [2018, "42d530d2-81a6-4f84-a316-17bf725e5ddf"],
    [2019, "94072d76-78a9-47d5-b768-951a0cef6764"],
    [2022, "f11f682c-87a3-4cca-81dd-91271a8734da"],
    [2024, "a8aa1416-ef62-42c6-be11-824ae56cafa9"],
  ].map(([year, uuid], i) => ({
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
      Array.from({ length: 180 }, (_, j) => {
        const a = j * 2 * rad;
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
  let cachedArt;
  function weave() {
    if (cachedArt) return cachedArt;
    let defs = "",
      artwork = "";
    const holes = members.map(() => "");
    function cross(over, under, a, b) {
      const id = "seam-" + over + "-" + under;
      defs +=
        '<clipPath id="' +
        id +
        '"><path d="M0 0L' +
        pt(a * rad, 200) +
        "A200 200 0 " +
        (b - a > 180 ? 1 : 0) +
        " 1 " +
        pt(b * rad, 200) +
        'Z"/></clipPath>';
      holes[under] +=
        '<g clip-path="url(#' +
        id +
        ')"><use href="#shape-' +
        over +
        '" fill="black" stroke="black" stroke-width="2.5"/></g>';
    }
    seams.forEach(([i, j, a, b]) => {
      cross(i, j, a, b);
      cross(j, i, b, a + 360);
    });
    members.forEach((m, i) => {
      const lines = Array.from({ length: m.lines + 1 }, (_, j) =>
        contour(i, j / m.lines),
      );
      defs +=
        '<path id="shape-' +
        i +
        '" fill-rule="evenodd" d="' +
        lines[0] +
        lines.at(-1) +
        '"/>' +
        '<mask id="mask-' +
        i +
        '" maskUnits="userSpaceOnUse" x="-180" y="-180" width="360" height="360"><rect x="-180" y="-180" width="360" height="360" fill="white"/>' +
        holes[i] +
        "</mask>" +
        '<g id="ink-' +
        i +
        '"><use href="#shape-' +
        i +
        '" fill="#101515"/><path d="' +
        lines.join("") +
        '" stroke="' +
        m.color +
        '" stroke-width=".95" fill="none"/></g>';
      artwork +=
        '<g data-ring="' +
        m.key +
        '" mask="url(#mask-' +
        i +
        ')"><use href="#ink-' +
        i +
        '"/></g>';
    });
    // SVG masks affect paint, but a masked-out ring still intercepts taps.
    // Find the visible face at the pointer using the same outlines and seams.
    const targets =
      '<a class="at-hit" tabindex="-1" aria-hidden="true"><circle r="165" fill="transparent"/></a>';
    cachedArt =
      '<svg class="at-weave" viewBox="-170 -170 340 340" aria-label="The Bad Plus. Choose a ring to explore a musician."><defs>' +
      defs +
      "</defs>" +
      artwork +
      '<use class="at-highlight" pointer-events="none"/>' +
      targets +
      '<a class="at-band" href="#band" aria-label="Explore The Bad Plus"><g stroke="#f6cf7e" stroke-width=".55" fill="none">' +
      [13, 71, 126]
        .map(
          (a) => '<ellipse rx="50" ry="47.5" transform="rotate(' + a + ')"/>',
        )
        .join("") +
      '</g><circle r="45" fill="#f4ead3"/><text text-anchor="middle" fill="#101515" y="-3">the<tspan x="0" y="16">bad plus</tspan></text></a></svg>';
    return cachedArt;
  }
  function hero() {
    return `<section class="at-hero" aria-labelledby="atlas-title">
      <div class="at-print">${weave()}</div>
      <div class="at-title"><p class="at-kicker">Minneapolis &nbsp; / &nbsp; 2000 – 2026</p>
      <h1 id="atlas-title">The Bad <em>Plus</em></h1>
      <p>An independent fan guide to six musicians and their collaborators.</p></div>
      <nav class="at-roster" aria-label="Explore the six musicians">${members.map((m) => `<a href="#${m.key}" data-voice="${m.key}" style="--voice:${m.color}"><i></i><span><strong>${m.name}</strong><small>${m.part}</small></span><b aria-hidden="true">↗</b></a>`).join("")}</nav>
      <a class="at-enter" href="#band">Explore the band <span aria-hidden="true">→</span></a>
    </section>`;
  }
  function studioShelf() {
    return `<section class="at-studio" aria-labelledby="at-studio-title"><div class="at-section"><h2 id="at-studio-title">Studio albums</h2><span class="at-count" aria-live="polite">16 albums</span></div>
      <p class="at-byline">The Bad Plus · filter by lineup</p>
      <div class="at-filter" role="group" aria-label="Filter studio albums by lineup">${["All lineups", "With Iverson", "With Evans", "With Speed & Monder"].map((label, i) => `<button data-era="${i - 1}" aria-pressed="${i === 0}">${label}</button>`).join("")}</div>
      <ol class="at-list">${studio
        .map(({ year, id, era }, i) => {
          const album = entity(id);
          if (!album) return "";
          const players = lineups[era].map((j) => members[j]);
          return `<li data-lineup="${era}"><a href="#album-${i + 1}"><time>${year}</time><span>${esc(album.name)}</span><span class="at-dots" aria-label="${players.map((m) => m.name).join(", ")}">${players.map((m) => `<i style="--voice:${m.color}"></i>`).join("")}</span><b aria-hidden="true">↗</b></a></li>`;
        })
        .join("")}</ol>
      <a class="at-more" href="${esc(focusLink(band, { releaseType: "all" }))}">All releases, live recordings and singles →</a></section>`;
  }
  function startListening() {
    const p = pathwayIds;
    const tracks = [
      ["primary:vast:recording:9", "Reid Anderson", "The Vastness of Space", 2000],
      ["mb:73318707-a0fe-421d-8951-67b387bec992", "The Bad Plus", "These Are the Vistas", 2003],
      ["mb:34249bc6-62b1-482f-8c83-4974328e2d4b", "The Bad Plus", "Blunt Object: Live in Tokyo", 2005],
      ["mb:2b6b4740-c9c9-4719-a67b-49d6637b9b60", "The Bad Plus & Joshua Redman", "The Bad Plus Joshua Redman", 2015],
    ];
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
    return `<section class="at-play" aria-labelledby="at-tune"><p class="at-kicker">One tune &nbsp; / &nbsp; Four recordings</p>
      <h2 id="at-tune"><a href="#silence">Silence Is the Question</a></h2>
      <p class="at-byline">Hear Reid Anderson’s original, then follow the tune through three Bad Plus recordings.</p>
      <div class="at-tracks" data-composition-id="${destination("#silence")}">${tracks
        .map(([id, artist, title, date]) => {
          const label = esc(artist + " · " + title);
          return `<div><button type="button" data-music-listen="${id}" data-version-listen aria-pressed="false" data-version-caption="${label} · ${date}" aria-label="Listen to Silence Is the Question by ${esc(artist)} on ${esc(title)}" aria-controls="music-player"><span aria-hidden="true">▶</span></button><a href="${focusLink(id)}"><strong>${esc(artist)}</strong><small>${esc(title)} · ${date}</small></a>${root.AtlasListening?.saveButton({id, name:artist + " · " + title}) || ""}</div>`;
        })
        .join(
          "",
        )}</div><a class="at-more" href="#silence">Compare the recordings →</a>
      <h3>More ways in</h3>
      ${paths.map(([href, title, subtitle]) => `<a class="at-path" href="${esc(href)}"><span><strong>${title}</strong><small>${subtitle}</small></span><b aria-hidden="true">↗</b></a>`).join("")}</section>`;
  }
  function home() {
    return (
      hero() +
      '<div class="at-sides">' +
      startListening() +
      studioShelf() +
      "</div>"
    );
  }
  function wire(container) {
    const area = container.querySelector(".at-hero");
    if (!area || area.dataset.bound) return;
    area.dataset.bound = "true";
    function cue(key) {
      if (area.dataset.cue === key) return;
      area.dataset.cue = key;
      const ink = area.querySelector(".at-highlight");
      const i = members.findIndex((m) => m.key === key);
      if (i < 0) ink.removeAttribute("href");
      else ink.setAttribute("href", "#ink-" + i);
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
    const list = container.querySelector(".at-studio");
    if (!list) return;
    window.MusicPlayback.syncComposition();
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
  root.ListeningAtlas = {
    members,
    band,
    studio,
    lineups,
    destination,
    displayEntity,
    hero,
    home,
    wire,
  };
})(typeof window !== "undefined" ? window : globalThis);
