(function (root) {
  "use strict";

  const endpoints = new Map([
    ["us", "https://us.i.posthog.com/i/v0/e/"],
    ["eu", "https://eu.i.posthog.com/i/v0/e/"],
  ]);
  const optOutKey = "listening-atlas.analytics.opt-out";
  const tokenPattern = /^phc_[A-Za-z0-9]{43,44}$/;
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  const sessionUuidPattern = /^([0-9a-f]{8})-([0-9a-f]{4})-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  const sessionIdleLimit = 30 * 60 * 1000;
  const sessionAgeLimit = 24 * 60 * 60 * 1000;
  const hostnamePattern = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;
  const localDomainPattern = /\.(?:localhost|local|test|invalid|example|onion)$/;
  const views = new Set([
    "home", "band", "artist", "album", "recording", "composition", "search", "saved", "other",
    "discover", "ticket", "catalog", "pathways",
  ]);
  const origins = new Set(["suggestion", "version", "album", "recording", "other", "discovery", "ticket"]);
  const reasons = new Set(["version", "performer", "composer", "band"]);
  const flags = new Set([true, false]);
  const schemas = new Map([
    ["page_view", { view: views }],
    ["suggestion_seen", {}],
    ["suggestion_followed", {
      reason: reasons,
      position: new Set([1, 2, 3]),
      musician: new Set(["reid","dave","ethan","orrin","ben","chris"]),
      destination: new Set(["band", "outside", "original", "other"]),
    }],
    ["recording_selected", { origin: origins, reason: reasons, different: flags }],
    ["preview_started", { origin: origins }],
    ["service_opened", { service: new Set(["apple", "spotify", "bandcamp"]) }],
    ["version_compared", { origin: origins }],
    ["saved_track", { origin: origins }],
    ["search_used", { found: flags }],
  ]);

  function createAnalytics(browser) {
    let initialized = false;
    let config;
    let temporaryOptOut = false;
    let distinctId;
    let session;
    const firstEvents = new Set();

    function init() {
      if (initialized) return enabled();
      initialized = true;
      const { document, location } = browser;
      if (location?.protocol !== "https:" || location.port || typeof browser.fetch !== "function") return false;
      if (typeof document?.querySelector !== "function") return false;
      const token = document.querySelector('meta[name="posthog-project-token"]')?.content?.trim();
      const region = document.querySelector('meta[name="posthog-region"]')?.content?.trim().toLowerCase();
      const hostname = document.querySelector('meta[name="analytics-hostname"]')?.content?.trim().toLowerCase();
      const endpoint = endpoints.get(region);
      if (!tokenPattern.test(token) || !endpoint || !hostnamePattern.test(hostname) || localDomainPattern.test(hostname)) return false;
      if (hostname !== location.hostname) return false;
      config = { token, endpoint, hostname, sessionPrefix: `listening-atlas.analytics.${region}.${token}.` };
      return true;
    }

    function enabled() {
      return Boolean(config);
    }

    function optedOut() {
      const { navigator, doNotTrack } = browser;
      if (navigator?.globalPrivacyControl === true) return true;
      if ([navigator?.doNotTrack, navigator?.msDoNotTrack, doNotTrack].some((value) => value === "1" || value === 1 || value === "yes")) return true;
      try {
        return browser.localStorage?.getItem(optOutKey) === "1" || temporaryOptOut;
      } catch {
        return temporaryOptOut;
      }
    }

    function setOptOut(value) {
      if (typeof value !== "boolean") return optedOut();
      temporaryOptOut = value;
      try {
        if (value) browser.localStorage.setItem(optOutKey, "1");
        else browser.localStorage.removeItem(optOutKey);
        temporaryOptOut = false;
      } catch {
        // Where storage is blocked, remember the choice for this page.
      }
      return optedOut();
    }

    function eventData(name, props) {
      const schema = schemas.get(name);
      if (!schema) return null;
      const data = {};
      for (const [key, allowed] of Object.entries(schema)) {
        const field = props && typeof props === "object" ? Object.getOwnPropertyDescriptor(props, key) : undefined;
        const value = field?.value;
        if (value === undefined && ((name === "recording_selected" && key === "reason") ||
            (name === "suggestion_followed" && key === "musician"))) continue;
        if (!allowed.has(value)) return null;
        data[key] = value;
      }
      return data;
    }

    function hasFirst(name) {
      if (firstEvents.has(name)) return true;
      try {
        return browser.sessionStorage?.getItem(config.sessionPrefix + name) === "1";
      } catch {
        return false;
      }
    }

    function tabId() {
      if (distinctId) return distinctId;
      const key = config.sessionPrefix + "id";
      try {
        const storedId = browser.sessionStorage?.getItem(key);
        if (uuidPattern.test(storedId)) distinctId = storedId;
      } catch {
        // Use an in-memory ID where session storage is blocked.
      }
      if (distinctId) return distinctId;
      const id = browser.crypto?.randomUUID?.();
      if (!uuidPattern.test(id)) return null;
      distinctId = id;
      try {
        browser.sessionStorage?.setItem(key, id);
      } catch {
        // The ID still covers this page.
      }
      return distinctId;
    }

    function sessionId(now) {
      const key = config.sessionPrefix + "session";
      if (!session) {
        try {
          session = JSON.parse(browser.sessionStorage?.getItem(key) ?? "null");
        } catch {
          // An unavailable or unreadable record starts a fresh session.
        }
      }
      let id = session?.id;
      const lastSeen = session?.lastSeen;
      const match = typeof id === "string" && sessionUuidPattern.exec(id);
      const startedAt = match ? Number.parseInt(match[1] + match[2], 16) : NaN;
      const isActive = Number.isSafeInteger(lastSeen) && startedAt <= lastSeen && lastSeen <= now &&
        now - lastSeen < sessionIdleLimit && now - startedAt < sessionAgeLimit;
      if (!isActive) {
        const randomId = browser.crypto?.randomUUID?.();
        if (!uuidPattern.test(randomId)) return null;
        // Use the UUIDv7 timestamp and version with the v4 UUID's random tail and variant.
        const timestamp = now.toString(16).padStart(12, "0");
        id = `${timestamp.slice(0, 8)}-${timestamp.slice(8)}-7${randomId.slice(15)}`;
      }
      session = { id, lastSeen: now };
      try {
        browser.sessionStorage?.setItem(key, JSON.stringify(session));
      } catch {
        // The session still covers this page.
      }
      return id;
    }

    function send(name, props, once) {
      try {
        if (!enabled() || optedOut()) return false;
        const data = eventData(name, props);
        if (!data) return false;
        if (once) {
          if (name === "recording_selected") {
            if (data.origin !== "suggestion" || !data.reason || !data.different || !hasFirst("suggestion_seen")) return false;
          } else if (name !== "suggestion_seen") {
            return false;
          }
          if (hasFirst(name)) return false;
          data.first = true;
        }
        const id = tabId();
        if (!id) return false;
        const sessionIdentifier = sessionId(Date.now());
        if (!sessionIdentifier) return false;
        const pageView = name === "page_view";
        if (pageView) {
          data.$host = config.hostname;
          data.$pathname = `/tbp/view/${data.view}`;
          data.$current_url = `https://${data.$host}${data.$pathname}`;
        }
        const payload = {
          api_key: config.token,
          event: pageView ? "$pageview" : name,
          distinct_id: id,
          properties: { ...data, $session_id: sessionIdentifier, $process_person_profile: false, $geoip_disable: true },
        };
        Promise.resolve(browser.fetch(config.endpoint, {
          method: "POST",
          // The capture endpoint parses raw JSON bodies. This content type avoids preflight.
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          credentials: "omit",
          referrerPolicy: "no-referrer",
          redirect: "error",
          keepalive: true,
          body: JSON.stringify(payload),
        })).catch(() => {});
        return true;
      } catch {
        return false;
      }
    }

    function track(name, props) {
      return send(name, props, false);
    }

    function trackOnce(name, props) {
      if (!send(name, props, true)) return false;
      firstEvents.add(name);
      try {
        browser.sessionStorage?.setItem(config.sessionPrefix + name, "1");
      } catch {
        // The in-memory flags still cover this page.
      }
      return true;
    }

    return { init, enabled, track, trackOnce, optedOut, setOptOut };
  }

  const analytics = createAnalytics(root);
  if (typeof module === "object" && module.exports) {
    module.exports = { ...analytics, createAnalytics };
  } else {
    root.AtlasAnalytics = analytics;
  }
})(typeof window === "undefined" ? globalThis : window);
