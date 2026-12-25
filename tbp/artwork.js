"use strict";
// Linked album thumbnails for the Atlas. No artwork files are bundled.
// Exact entity IDs are the keys. Shared edition entries show representative
// album-family artwork; they do not prove edition-specific jacket identity.
// Artwork is copyrighted, not covered by the MusicBrainz metadata license.
// Source, availability checks, exclusions, and reuse limits: docs/artwork.md.
(() => {
  const artwork = {
  // Apple US catalog captures in data/raw/apple, joined by explicit album ID.
  "apple:album:1622190078": {
    url: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/d8/9d/4b/d89d4b85-d449-e8b1-fea1-7fa62bb406de/196626859044.jpg/100x100bb.jpg",
    source: "https://music.apple.com/us/album/sun-wall-single/1622190078",
    credit: "Sun Wall · single cover from Apple Music"
  },
  "apple:album:1622194493": {
    url: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/38/f1/56/38f156c0-56ff-5a77-9941-bb534e9ac80d/196626898036.jpg/100x100bb.jpg",
    source: "https://music.apple.com/us/album/motivations-ii-single/1622194493",
    credit: "Motivations II · single cover from Apple Music"
  },
  "mb:ea6f8b31-a398-4ddf-888d-80b92ebc4800": {
    url: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/58/4d/92/584d920e-b6b4-2069-aa6c-d80b497095db/8712474139125.png/100x100bb.jpg",
    source: "https://music.apple.com/us/album/the-purity-of-the-turf-feat-ron-carter-nasheet-waits/1718787022",
    credit: "The Purity of the Turf · representative album cover from Apple Music"
  },
  "release:apple-1440820126": {
    url: "https://coverartarchive.org/release/0b271f81-2f25-4bb3-b362-272961f878e1/11317068876-250.jpg",
    source: "https://musicbrainz.org/release/0b271f81-2f25-4bb3-b362-272961f878e1",
    credit: "Arrival (Bonus Track Version) · Cover Art Archive"
  },
  "mb:90ea0f64-e4cb-3e07-a260-0c52bfe503bf": {
    url: "https://coverartarchive.org/release/de908491-1fad-405e-936b-6876b8e0a6ec/front-250",
    source: "https://musicbrainz.org/release/de908491-1fad-405e-936b-6876b8e0a6ec",
    credit: "Blunt Object: Live in Tokyo · Cover Art Archive"
  },
  "release:apple-1440783617": {
    url: "https://coverartarchive.org/release-group/1b022e01-4da6-387b-8658-8678046e4cef/front-250",
    source: "https://musicbrainz.org/release-group/1b022e01-4da6-387b-8658-8678046e4cef",
    credit: "Nevermind · representative album cover from the Cover Art Archive"
  },
  "primary:dave-king-ringing:family": {
    url: "https://f4.bcbits.com/img/a0181355548_5.jpg",
    source: "https://davekingdrums.bandcamp.com/album/ive-been-ringing-you",
    credit: "Album cover from Dave King’s Bandcamp"
  },
  "mb:705c372a-b045-40a4-93e0-72954d24ccdd": {
    url: "https://coverartarchive.org/release/705c372a-b045-40a4-93e0-72954d24ccdd/front-250",
    source: "https://musicbrainz.org/release/705c372a-b045-40a4-93e0-72954d24ccdd",
    credit: "Cover Art Archive · Columbia US LP"
  },
  "mb:e6fc8245-932f-3c34-b002-18719eaeac8d": {
    "url": "https://coverartarchive.org/release/ddd76ffa-c710-4e77-9ec7-f31761da14b0/15200181989-500.jpg",
    "source": "https://musicbrainz.org/release/ddd76ffa-c710-4e77-9ec7-f31761da14b0",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:ddd76ffa-c710-4e77-9ec7-f31761da14b0": {
    "url": "https://coverartarchive.org/release/ddd76ffa-c710-4e77-9ec7-f31761da14b0/15200181989-500.jpg",
    "source": "https://musicbrainz.org/release/ddd76ffa-c710-4e77-9ec7-f31761da14b0",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:a3ce07b4-fb8d-3413-ad8d-de15977cc5e2": {
    "url": "https://coverartarchive.org/release/787c1e82-4327-4272-bd3f-835938715c9f/16411459833-500.jpg",
    "source": "https://musicbrainz.org/release/787c1e82-4327-4272-bd3f-835938715c9f",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:be39e6bb-7e23-4fb1-bb92-83aa2ff64b52": {
    "url": "https://coverartarchive.org/release/787c1e82-4327-4272-bd3f-835938715c9f/16411459833-500.jpg",
    "source": "https://musicbrainz.org/release/787c1e82-4327-4272-bd3f-835938715c9f",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:d2e316e5-e593-4407-9c92-bda6bd4df134": {
    "url": "https://coverartarchive.org/release/787c1e82-4327-4272-bd3f-835938715c9f/16411459833-500.jpg",
    "source": "https://musicbrainz.org/release/787c1e82-4327-4272-bd3f-835938715c9f",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:787c1e82-4327-4272-bd3f-835938715c9f": {
    "url": "https://coverartarchive.org/release/787c1e82-4327-4272-bd3f-835938715c9f/16411459833-500.jpg",
    "source": "https://musicbrainz.org/release/787c1e82-4327-4272-bd3f-835938715c9f",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:6fbd3550-2d14-49e2-bd91-6481911fbc6b": {
    "url": "https://coverartarchive.org/release/787c1e82-4327-4272-bd3f-835938715c9f/16411459833-500.jpg",
    "source": "https://musicbrainz.org/release/787c1e82-4327-4272-bd3f-835938715c9f",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:9980bd05-f20f-3690-abca-0f3fc6182931": {
    "url": "https://coverartarchive.org/release/6219a1bc-bcef-4886-8057-8ce92d029bf5/15200177488-500.jpg",
    "source": "https://musicbrainz.org/release/6219a1bc-bcef-4886-8057-8ce92d029bf5",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:649ef9fc-a37e-4e30-ac3d-22a0e61992f0": {
    "url": "https://coverartarchive.org/release/6219a1bc-bcef-4886-8057-8ce92d029bf5/15200177488-500.jpg",
    "source": "https://musicbrainz.org/release/6219a1bc-bcef-4886-8057-8ce92d029bf5",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:962136fa-6b72-42a0-9425-c5e216d3e86e": {
    "url": "https://coverartarchive.org/release/6219a1bc-bcef-4886-8057-8ce92d029bf5/15200177488-500.jpg",
    "source": "https://musicbrainz.org/release/6219a1bc-bcef-4886-8057-8ce92d029bf5",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:6219a1bc-bcef-4886-8057-8ce92d029bf5": {
    "url": "https://coverartarchive.org/release/6219a1bc-bcef-4886-8057-8ce92d029bf5/15200177488-500.jpg",
    "source": "https://musicbrainz.org/release/6219a1bc-bcef-4886-8057-8ce92d029bf5",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:9acccd5f-7c39-3769-aa54-c38ddf8cdb83": {
    "url": "https://coverartarchive.org/release/5176db04-db71-4c4f-95b8-1d459a367461/16467383189-500.jpg",
    "source": "https://musicbrainz.org/release/5176db04-db71-4c4f-95b8-1d459a367461",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:9ce6a2cf-cccc-4f4c-b89c-6f1e296a84ed": {
    "url": "https://coverartarchive.org/release/5176db04-db71-4c4f-95b8-1d459a367461/16467383189-500.jpg",
    "source": "https://musicbrainz.org/release/5176db04-db71-4c4f-95b8-1d459a367461",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:5176db04-db71-4c4f-95b8-1d459a367461": {
    "url": "https://coverartarchive.org/release/5176db04-db71-4c4f-95b8-1d459a367461/16467383189-500.jpg",
    "source": "https://musicbrainz.org/release/5176db04-db71-4c4f-95b8-1d459a367461",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:f030a6aa-8b0d-4c0d-963d-783ee0d8ddb0": {
    "url": "https://coverartarchive.org/release/5176db04-db71-4c4f-95b8-1d459a367461/16467383189-500.jpg",
    "source": "https://musicbrainz.org/release/5176db04-db71-4c4f-95b8-1d459a367461",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:b2109a7d-f921-4593-a8b8-f0db8b16da9f": {
    "url": "https://coverartarchive.org/release/5176db04-db71-4c4f-95b8-1d459a367461/16467383189-500.jpg",
    "source": "https://musicbrainz.org/release/5176db04-db71-4c4f-95b8-1d459a367461",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:2855fbba-9d3b-3aea-bec1-186d6f689e11": {
    "url": "https://coverartarchive.org/release/7085bc6a-4802-455a-abc1-e765bc33183a/4124195979-500.jpg",
    "source": "https://musicbrainz.org/release/7085bc6a-4802-455a-abc1-e765bc33183a",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:518702b3-de30-4b41-86b2-124139a2efaa": {
    "url": "https://coverartarchive.org/release/7085bc6a-4802-455a-abc1-e765bc33183a/4124195979-500.jpg",
    "source": "https://musicbrainz.org/release/7085bc6a-4802-455a-abc1-e765bc33183a",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:7085bc6a-4802-455a-abc1-e765bc33183a": {
    "url": "https://coverartarchive.org/release/7085bc6a-4802-455a-abc1-e765bc33183a/4124195979-500.jpg",
    "source": "https://musicbrainz.org/release/7085bc6a-4802-455a-abc1-e765bc33183a",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:968e2cb4-c4e8-3867-ac61-985a026732b7": {
    "url": "https://coverartarchive.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c/34356537584-500.jpg",
    "source": "https://musicbrainz.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:b602d007-fa9e-4724-bb92-d1993abf7a2e": {
    "url": "https://coverartarchive.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c/34356537584-500.jpg",
    "source": "https://musicbrainz.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:1253263c-4c2d-425e-bcd9-75db1045d10c": {
    "url": "https://coverartarchive.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c/34356537584-500.jpg",
    "source": "https://musicbrainz.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:0bd1647d-f280-3373-8065-7213ecf107a2": {
    "url": "https://coverartarchive.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c/34356537584-500.jpg",
    "source": "https://musicbrainz.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:ad926426-19c5-4626-be65-fc3ee3dacfd7": {
    "url": "https://coverartarchive.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c/34356537584-500.jpg",
    "source": "https://musicbrainz.org/release/1253263c-4c2d-425e-bcd9-75db1045d10c",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:ae5dbeac-2830-4470-8150-d491b83f57d4": {
    "url": "https://coverartarchive.org/release/4ab53229-218f-43be-9f77-1126cbb79c15/24651481874-500.jpg",
    "source": "https://musicbrainz.org/release/4ab53229-218f-43be-9f77-1126cbb79c15",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:4ab53229-218f-43be-9f77-1126cbb79c15": {
    "url": "https://coverartarchive.org/release/4ab53229-218f-43be-9f77-1126cbb79c15/24651481874-500.jpg",
    "source": "https://musicbrainz.org/release/4ab53229-218f-43be-9f77-1126cbb79c15",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:6ae9b66a-0929-408a-96c6-707b25bc55f6": {
    "url": "https://coverartarchive.org/release/4ab53229-218f-43be-9f77-1126cbb79c15/24651481874-500.jpg",
    "source": "https://musicbrainz.org/release/4ab53229-218f-43be-9f77-1126cbb79c15",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:0f0de343-9609-457e-a75c-1e84813b1abc": {
    "url": "https://coverartarchive.org/release/4ab53229-218f-43be-9f77-1126cbb79c15/24651481874-500.jpg",
    "source": "https://musicbrainz.org/release/4ab53229-218f-43be-9f77-1126cbb79c15",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:64e3d262-0265-4fc8-bf86-7766045b0bbf": {
    "url": "https://coverartarchive.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe/39493378329-500.jpg",
    "source": "https://musicbrainz.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:f173ed83-6161-44ec-a786-c95748714b85": {
    "url": "https://coverartarchive.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe/39493378329-500.jpg",
    "source": "https://musicbrainz.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:1d31185b-f14c-45db-9961-29b3da7bb2ff": {
    "url": "https://coverartarchive.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe/39493378329-500.jpg",
    "source": "https://musicbrainz.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:5a1d7a5c-bed9-4d47-999b-aa5712152cfe": {
    "url": "https://coverartarchive.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe/39493378329-500.jpg",
    "source": "https://musicbrainz.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:b15f95a8-8cad-4f12-8736-ac4b2c40165d": {
    "url": "https://coverartarchive.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe/39493378329-500.jpg",
    "source": "https://musicbrainz.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:34525731-4933-4d8f-a5c7-6f5fd5aacc2a": {
    "url": "https://coverartarchive.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe/39493378329-500.jpg",
    "source": "https://musicbrainz.org/release/5a1d7a5c-bed9-4d47-999b-aa5712152cfe",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:d50424c7-4c06-4bc7-b271-5991a6cbed87": {
    "url": "https://coverartarchive.org/release/ec785b13-b136-49f7-acfc-1a39462189e0/7559724090-500.jpg",
    "source": "https://musicbrainz.org/release/ec785b13-b136-49f7-acfc-1a39462189e0",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:ec785b13-b136-49f7-acfc-1a39462189e0": {
    "url": "https://coverartarchive.org/release/ec785b13-b136-49f7-acfc-1a39462189e0/7559724090-500.jpg",
    "source": "https://musicbrainz.org/release/ec785b13-b136-49f7-acfc-1a39462189e0",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:c41d997c-0909-4c1a-9269-dc15b518f5d2": {
    "url": "https://coverartarchive.org/release/a62144f7-6bfb-49fa-a210-30dcbeb6676d/32467891197-500.jpg",
    "source": "https://musicbrainz.org/release/a62144f7-6bfb-49fa-a210-30dcbeb6676d",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:a62144f7-6bfb-49fa-a210-30dcbeb6676d": {
    "url": "https://coverartarchive.org/release/a62144f7-6bfb-49fa-a210-30dcbeb6676d/32467891197-500.jpg",
    "source": "https://musicbrainz.org/release/a62144f7-6bfb-49fa-a210-30dcbeb6676d",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:82d8a913-f56f-4aec-9447-0bfe86c8b04b": {
    "url": "https://coverartarchive.org/release/ee3bcf1a-03d9-427a-a1c5-c531cb9be9fd/22903649075-500.jpg",
    "source": "https://musicbrainz.org/release/ee3bcf1a-03d9-427a-a1c5-c531cb9be9fd",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:ee3bcf1a-03d9-427a-a1c5-c531cb9be9fd": {
    "url": "https://coverartarchive.org/release/ee3bcf1a-03d9-427a-a1c5-c531cb9be9fd/22903649075-500.jpg",
    "source": "https://musicbrainz.org/release/ee3bcf1a-03d9-427a-a1c5-c531cb9be9fd",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:cccfb5e6-c5ea-4ffd-996a-dd00cd9605bd": {
    "url": "https://coverartarchive.org/release/ee3bcf1a-03d9-427a-a1c5-c531cb9be9fd/22903649075-500.jpg",
    "source": "https://musicbrainz.org/release/ee3bcf1a-03d9-427a-a1c5-c531cb9be9fd",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:8d7ed6d5-9835-4108-b34f-1a4a12e2c91e": {
    "url": "https://coverartarchive.org/release/d2785630-56c6-433b-b0e9-1be66b823590/14517471005-500.jpg",
    "source": "https://musicbrainz.org/release/d2785630-56c6-433b-b0e9-1be66b823590",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:e713717d-98f5-4c57-b83d-b5e1fded109a": {
    "url": "https://coverartarchive.org/release/d2785630-56c6-433b-b0e9-1be66b823590/14517471005-500.jpg",
    "source": "https://musicbrainz.org/release/d2785630-56c6-433b-b0e9-1be66b823590",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:d2785630-56c6-433b-b0e9-1be66b823590": {
    "url": "https://coverartarchive.org/release/d2785630-56c6-433b-b0e9-1be66b823590/14517471005-500.jpg",
    "source": "https://musicbrainz.org/release/d2785630-56c6-433b-b0e9-1be66b823590",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:42d530d2-81a6-4f84-a316-17bf725e5ddf": {
    "url": "https://coverartarchive.org/release/5cce1080-53e6-4f8e-88d3-66ceca479e14/32695751313-500.jpg",
    "source": "https://musicbrainz.org/release/5cce1080-53e6-4f8e-88d3-66ceca479e14",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:52ff1e40-6606-465f-a388-634670386575": {
    "url": "https://coverartarchive.org/release/5cce1080-53e6-4f8e-88d3-66ceca479e14/32695751313-500.jpg",
    "source": "https://musicbrainz.org/release/5cce1080-53e6-4f8e-88d3-66ceca479e14",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:5cce1080-53e6-4f8e-88d3-66ceca479e14": {
    "url": "https://coverartarchive.org/release/5cce1080-53e6-4f8e-88d3-66ceca479e14/32695751313-500.jpg",
    "source": "https://musicbrainz.org/release/5cce1080-53e6-4f8e-88d3-66ceca479e14",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:7ce1c121-d296-4164-9a2e-570c580dbc6e": {
    "url": "https://coverartarchive.org/release/5cce1080-53e6-4f8e-88d3-66ceca479e14/32695751313-500.jpg",
    "source": "https://musicbrainz.org/release/5cce1080-53e6-4f8e-88d3-66ceca479e14",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:94072d76-78a9-47d5-b768-951a0cef6764": {
    "url": "https://coverartarchive.org/release/08e31b2f-38eb-4081-bc28-f7f64d6507ef/24516062424-500.jpg",
    "source": "https://musicbrainz.org/release/08e31b2f-38eb-4081-bc28-f7f64d6507ef",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:08e31b2f-38eb-4081-bc28-f7f64d6507ef": {
    "url": "https://coverartarchive.org/release/08e31b2f-38eb-4081-bc28-f7f64d6507ef/24516062424-500.jpg",
    "source": "https://musicbrainz.org/release/08e31b2f-38eb-4081-bc28-f7f64d6507ef",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:2c0c8637-2d4f-432a-a9b5-1722353610a3": {
    "url": "https://coverartarchive.org/release/08e31b2f-38eb-4081-bc28-f7f64d6507ef/24516062424-500.jpg",
    "source": "https://musicbrainz.org/release/08e31b2f-38eb-4081-bc28-f7f64d6507ef",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:e3160646-682e-468b-b83f-15e58371b12a": {
    "url": "https://coverartarchive.org/release/08e31b2f-38eb-4081-bc28-f7f64d6507ef/24516062424-500.jpg",
    "source": "https://musicbrainz.org/release/08e31b2f-38eb-4081-bc28-f7f64d6507ef",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:f11f682c-87a3-4cca-81dd-91271a8734da": {
    "url": "https://coverartarchive.org/release/2545d5eb-11c8-4544-8bc9-3be26d9f1db3/33700648669-500.jpg",
    "source": "https://musicbrainz.org/release/2545d5eb-11c8-4544-8bc9-3be26d9f1db3",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:2545d5eb-11c8-4544-8bc9-3be26d9f1db3": {
    "url": "https://coverartarchive.org/release/2545d5eb-11c8-4544-8bc9-3be26d9f1db3/33700648669-500.jpg",
    "source": "https://musicbrainz.org/release/2545d5eb-11c8-4544-8bc9-3be26d9f1db3",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:6cf5e0ee-4a4e-4a91-8a1c-76fd9d7fbc5e": {
    "url": "https://coverartarchive.org/release/2545d5eb-11c8-4544-8bc9-3be26d9f1db3/33700648669-500.jpg",
    "source": "https://musicbrainz.org/release/2545d5eb-11c8-4544-8bc9-3be26d9f1db3",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:a8aa1416-ef62-42c6-be11-824ae56cafa9": {
    "url": "https://coverartarchive.org/release/46fea466-53b8-4aec-a50d-0100fa21d7c5/40835786741-500.jpg",
    "source": "https://musicbrainz.org/release/46fea466-53b8-4aec-a50d-0100fa21d7c5",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:46fea466-53b8-4aec-a50d-0100fa21d7c5": {
    "url": "https://coverartarchive.org/release/46fea466-53b8-4aec-a50d-0100fa21d7c5/40835786741-500.jpg",
    "source": "https://musicbrainz.org/release/46fea466-53b8-4aec-a50d-0100fa21d7c5",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:d5a63c6c-b6aa-491d-9296-f2bdca706faf": {
    "url": "https://coverartarchive.org/release/46fea466-53b8-4aec-a50d-0100fa21d7c5/40835786741-500.jpg",
    "source": "https://musicbrainz.org/release/46fea466-53b8-4aec-a50d-0100fa21d7c5",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:06e332b5-e3bc-44fc-a266-eaaf4adc8403": {
    "url": "https://coverartarchive.org/release/7f32c01f-b2f6-492f-b0c0-f8545b7ff782/44155364778-500.jpg",
    "source": "https://musicbrainz.org/release/7f32c01f-b2f6-492f-b0c0-f8545b7ff782",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:7f32c01f-b2f6-492f-b0c0-f8545b7ff782": {
    "url": "https://coverartarchive.org/release/7f32c01f-b2f6-492f-b0c0-f8545b7ff782/44155364778-500.jpg",
    "source": "https://musicbrainz.org/release/7f32c01f-b2f6-492f-b0c0-f8545b7ff782",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:6f0edc0d-d1d0-4823-8751-3e1dc69499ed": {
    "url": "https://coverartarchive.org/release/4a8cdfd1-80a0-443c-ac76-1503e8bcfee7/37458230017-500.jpg",
    "source": "https://musicbrainz.org/release/4a8cdfd1-80a0-443c-ac76-1503e8bcfee7",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:4a8cdfd1-80a0-443c-ac76-1503e8bcfee7": {
    "url": "https://coverartarchive.org/release/4a8cdfd1-80a0-443c-ac76-1503e8bcfee7/37458230017-500.jpg",
    "source": "https://musicbrainz.org/release/4a8cdfd1-80a0-443c-ac76-1503e8bcfee7",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:958f8c54-71fb-47e8-91bf-59bd1a2309e9": {
    "url": "https://coverartarchive.org/release/4a8cdfd1-80a0-443c-ac76-1503e8bcfee7/37458230017-500.jpg",
    "source": "https://musicbrainz.org/release/4a8cdfd1-80a0-443c-ac76-1503e8bcfee7",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:6a60325a-1a85-41a4-b5a0-565e69801e8f": {
    "url": "https://coverartarchive.org/release/977239d6-bc4e-465a-9251-be4b426b5034/27111733860-500.jpg",
    "source": "https://musicbrainz.org/release/977239d6-bc4e-465a-9251-be4b426b5034",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:15a3736f-ad94-43b7-b137-78b9faf91882": {
    "url": "https://coverartarchive.org/release/977239d6-bc4e-465a-9251-be4b426b5034/27111733860-500.jpg",
    "source": "https://musicbrainz.org/release/977239d6-bc4e-465a-9251-be4b426b5034",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:977239d6-bc4e-465a-9251-be4b426b5034": {
    "url": "https://coverartarchive.org/release/977239d6-bc4e-465a-9251-be4b426b5034/27111733860-500.jpg",
    "source": "https://musicbrainz.org/release/977239d6-bc4e-465a-9251-be4b426b5034",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:453d7089-201d-4000-a0d5-d1f33fd88edc": {
    "url": "https://coverartarchive.org/release/0a2bf484-5934-409e-9923-ca01110ca5ca/45212007682-500.jpg",
    "source": "https://musicbrainz.org/release/0a2bf484-5934-409e-9923-ca01110ca5ca",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:0a2bf484-5934-409e-9923-ca01110ca5ca": {
    "url": "https://coverartarchive.org/release/0a2bf484-5934-409e-9923-ca01110ca5ca/45212007682-500.jpg",
    "source": "https://musicbrainz.org/release/0a2bf484-5934-409e-9923-ca01110ca5ca",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:16dc3cf5-d109-421b-a142-aab8daedb386": {
    "url": "https://coverartarchive.org/release/60f8b765-817e-4b06-ac5b-e16dbe7b0b79/45202920543-500.jpg",
    "source": "https://musicbrainz.org/release/60f8b765-817e-4b06-ac5b-e16dbe7b0b79",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:60f8b765-817e-4b06-ac5b-e16dbe7b0b79": {
    "url": "https://coverartarchive.org/release/60f8b765-817e-4b06-ac5b-e16dbe7b0b79/45202920543-500.jpg",
    "source": "https://musicbrainz.org/release/60f8b765-817e-4b06-ac5b-e16dbe7b0b79",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:a50989b6-14ef-4c1c-b627-1eb6b4277e21": {
    "url": "https://coverartarchive.org/release/49904842-fec3-4b16-ade2-b986cf0a93f5/44175356225-500.jpg",
    "source": "https://musicbrainz.org/release/49904842-fec3-4b16-ade2-b986cf0a93f5",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:49904842-fec3-4b16-ade2-b986cf0a93f5": {
    "url": "https://coverartarchive.org/release/49904842-fec3-4b16-ade2-b986cf0a93f5/44175356225-500.jpg",
    "source": "https://musicbrainz.org/release/49904842-fec3-4b16-ade2-b986cf0a93f5",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:7141624c-8b9c-4781-a867-635ed0ada99d": {
    "url": "https://coverartarchive.org/release/9761b4d8-f1d7-4cd1-ad69-61882f931eda/44175433942-500.jpg",
    "source": "https://musicbrainz.org/release/9761b4d8-f1d7-4cd1-ad69-61882f931eda",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:9761b4d8-f1d7-4cd1-ad69-61882f931eda": {
    "url": "https://coverartarchive.org/release/9761b4d8-f1d7-4cd1-ad69-61882f931eda/44175433942-500.jpg",
    "source": "https://musicbrainz.org/release/9761b4d8-f1d7-4cd1-ad69-61882f931eda",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:30432757-1c07-4750-b4b2-86998ac954e1": {
    "url": "https://coverartarchive.org/release/fa52abdc-6300-43db-891e-d6ddc45ea542/44175456976-500.jpg",
    "source": "https://musicbrainz.org/release/fa52abdc-6300-43db-891e-d6ddc45ea542",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:fa52abdc-6300-43db-891e-d6ddc45ea542": {
    "url": "https://coverartarchive.org/release/fa52abdc-6300-43db-891e-d6ddc45ea542/44175456976-500.jpg",
    "source": "https://musicbrainz.org/release/fa52abdc-6300-43db-891e-d6ddc45ea542",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:b1a7c9c1-5ce1-467d-baab-426b16b054c3": {
    "url": "https://coverartarchive.org/release/836c75e7-0d30-4e75-990d-4739adc7c232/44175185039-500.jpg",
    "source": "https://musicbrainz.org/release/836c75e7-0d30-4e75-990d-4739adc7c232",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:836c75e7-0d30-4e75-990d-4739adc7c232": {
    "url": "https://coverartarchive.org/release/836c75e7-0d30-4e75-990d-4739adc7c232/44175185039-500.jpg",
    "source": "https://musicbrainz.org/release/836c75e7-0d30-4e75-990d-4739adc7c232",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:b7f8b008-93f6-4eba-a703-c93483041e96": {
    "url": "https://coverartarchive.org/release/efcbea3a-3024-46b9-b4b6-4ec8d3d36925/46469825382-500.jpg",
    "source": "https://musicbrainz.org/release/efcbea3a-3024-46b9-b4b6-4ec8d3d36925",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:efcbea3a-3024-46b9-b4b6-4ec8d3d36925": {
    "url": "https://coverartarchive.org/release/efcbea3a-3024-46b9-b4b6-4ec8d3d36925/46469825382-500.jpg",
    "source": "https://musicbrainz.org/release/efcbea3a-3024-46b9-b4b6-4ec8d3d36925",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "mb:bcfcd17d-27d3-4c03-9956-32f8c414fb98": {
    "url": "https://coverartarchive.org/release/bcfcd17d-27d3-4c03-9956-32f8c414fb98/30714045634-500.jpg",
    "source": "https://musicbrainz.org/release/bcfcd17d-27d3-4c03-9956-32f8c414fb98",
    "credit": "Cover art and graphic design: Stephen Byram / Intakt Records. Image via Cover Art Archive."
  },
  "primary:prog:release": {
    "url": "https://coverartarchive.org/release/7085bc6a-4802-455a-abc1-e765bc33183a/4124195979-500.jpg",
    "source": "https://musicbrainz.org/release/7085bc6a-4802-455a-abc1-e765bc33183a",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "primary:abolish:release": {
    "url": "https://coverartarchive.org/release/836c75e7-0d30-4e75-990d-4739adc7c232/44175185039-500.jpg",
    "source": "https://musicbrainz.org/release/836c75e7-0d30-4e75-990d-4739adc7c232",
    "credit": "Cover Art Archive / MusicBrainz; artwork rights remain with the respective rights holders."
  },
  "release:ok-piano-digital": {
    "url": "https://f4.bcbits.com/img/a1186190272_5.jpg",
    "source": "https://daveking.bandcamp.com/album/ok-piano",
    "credit": "Cover photo: Dave King. All rights reserved. Artist-hosted public thumbnail."
  },
  "mb:c840549d-a271-40c3-8e14-295fb430f73a": {
    "url": "https://f4.bcbits.com/img/a4215778093_5.jpg",
    "source": "https://goldenvalleyisnow-intakt.bandcamp.com/album/golden-valley-is-now",
    "credit": "Cover photo: Dave King; graphic design: Jonas Schoder / Intakt Records. All rights reserved."
  },
  "mb:4ecaf2b7-b809-4d02-825b-77dd70e09f11": {
    "url": "https://f4.bcbits.com/img/a4215778093_5.jpg",
    "source": "https://goldenvalleyisnow-intakt.bandcamp.com/album/golden-valley-is-now",
    "credit": "Cover photo: Dave King; graphic design: Jonas Schoder / Intakt Records. All rights reserved."
  },
  "mb:cd695bb7-701a-4908-a934-1354b25141fb": {
    "url": "https://f4.bcbits.com/img/a4215778093_5.jpg",
    "source": "https://goldenvalleyisnow-intakt.bandcamp.com/album/golden-valley-is-now",
    "credit": "Cover photo: Dave King; graphic design: Jonas Schoder / Intakt Records. All rights reserved."
  },
  "primary:dirty:release": {
    "url": "https://d1esuhdk2480pn.cloudfront.net/65807-medium_zoomcrop/dirty-show-tunes.jpg",
    "source": "https://www.freshsoundrecords.com/reid-anderson-albums/49-dirty-show-tunes.html",
    "credit": "Album cover via Fresh Sound Records. Artwork rights remain with the respective rights holders."
  },
  "primary:vast:release": {
    "url": "https://d1esuhdk2480pn.cloudfront.net/11219-medium_zoomcrop/the-vastness-of-space.jpg",
    "source": "https://www.freshsoundrecords.com/reid-anderson-albums/111-the-vastness-of-space.html",
    "credit": "Album cover via Fresh Sound Records. Artwork rights remain with the respective rights holders."
  }
};
  artwork["primary:dave-king-ringing:release"] = artwork["primary:dave-king-ringing:family"];
  Object.values(artwork).forEach(Object.freeze);
  window.albumArtwork = Object.freeze(artwork);

  // The Intakt product page and jacket document the 2021 Broken Shadows
  // edition. The 2019 Newvelle issue has a different jacket.
  const intaktShadows = "mb:bcfcd17d-27d3-4c03-9956-32f8c414fb98";
  const intaktCD = "mb:ea412f5e-59e3-4813-a6f9-9496ed38ef2a";
  const intaktProduct = "https://intaktrec.bandcamp.com/album/broken-shadows";
  const blockedStatuses = new Set([
    "rejected", "candidate", "unresolved", "suspected", "pending",
    "unknown", "disputed", "conflicting", "probable", "inferred"
  ]);

  window.loadCatalogArtwork = function (catalog) {
    const entries = {...artwork};
    for (const [id, entry] of Object.entries(window.AtlasLabelCovers || {})) {
      if (id === intaktShadows || entry.source !== intaktProduct) entries[id] = entry;
    }
    const entities = new Map(catalog.entities.map(e => [e.id, e]));
    const evidence = new Map((catalog.evidence || []).map(e => [e.id, e.status]));
    const candidates = new Map();
    for (const {predicate, subject, object, detail, evidence: refs} of catalog.relations) {
      if (predicate !== "edition_of" ||
          entities.get(subject)?.type !== "release" ||
          entities.get(object)?.type !== "release_group") continue;
      const statuses = [detail?.identity_status, detail?.match_status, detail?.status, ...(refs || []).map(id => evidence.get(id))];
      if (statuses.some(status => blockedStatuses.has(status))) continue;
      if (!candidates.has(subject)) candidates.set(subject, new Set());
      candidates.get(subject).add(object);
    }
    const family = new Map();
    for (const [id, groups] of candidates)
      if (groups.size === 1) family.set(id, [...groups][0]);

    for (const edition of catalog.entities) {
      if (edition.type !== "release" || edition.attributes?.cover_art_front !== true) continue;
      const mbid = /^mb:([a-f0-9-]{36})$/.exec(edition.id)?.[1];
      if (!mbid) continue;
      const entry = entries[edition.id] ||= {
        url: `https://coverartarchive.org/release/${mbid}/front-250`,
        source: `https://musicbrainz.org/release/${mbid}`,
        credit: "Front cover from the Cover Art Archive"
      };
      const group = entities.get(family.get(edition.id));
      if (edition.id !== intaktShadows && group?.date && edition.date?.slice(0, 4) === group.date.slice(0, 4))
        entries[group.id] ||= {...entry, representative: edition.id};
    }
    for (const [id, entry] of Object.entries(entries)) {
      if (!entities.has(id)) continue;
      const url = window.AtlasThumbnails?.[entry.url];
      if (url) entries[id] = {...entry, url, fallback:entry.url};
    }
    // An edition is often the *only* catalog object with a verified front.
    // Reuse jackets strictly within its release group, never by title. Prefer
    // the group's own artwork and then its earliest illustrated edition.
    const editions = [...family].filter(([id]) => entries[id] && id !== intaktShadows && id !== intaktCD).sort(([a], [b]) =>
      (entities.get(a)?.date || "9999").localeCompare(entities.get(b)?.date || "9999") || a.localeCompare(b));
    for (const [id, group] of editions)
      if (entities.has(group)) entries[group] ||= {...entries[id], representative: id};
    // Storefront artwork can fill an otherwise empty release family. Preserve
    // each known pressing and ignore stale IDs that left the exported catalog.
    for (const [id, entry] of Object.entries(window.AtlasProviderCovers || {}))
      if (["release", "release_group"].includes(entities.get(id)?.type)) entries[id] ||= entry;
    for (const [id, group] of family)
      if (entries[group] && entities.has(id) && id !== intaktCD && id !== intaktShadows)
        entries[id] ||= {...entries[group], representative: entries[group].representative || group};
    window.albumArtwork = entries;
  };
  // Compositions, recommendations, Recent and shared comparisons must all
  // use the jacket for the same release. Family inheritance happens above.
  window.coverForRecording = (track, release) => release?.id || track.representativeAlbum?.id || track.id;
})();
