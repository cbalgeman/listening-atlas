/* A shared discovery is a pair of catalog IDs, never a saved browser session.
   Resolve titles, roles, artwork and current listening options on the recipient's device. */
(function (root) {
  "use strict";
  const prefix = "#discover?";
  function fragment({pair, id}) {
    const [from, to] = pair;
    if (!to) return "#" + new URLSearchParams({focus:from});
    const params = new URLSearchParams({from, to});
    if (id === to) params.set("side", "2");
    return prefix + params;
  }
  function address(href, selection) {
    const {origin, pathname} = new URL(href);
    return origin + pathname + fragment(selection);
  }
  function create(index, engine) {
    const known = id => typeof id === "string" && index.entity(id)?.type === "recording";
    function parse(hash) {
      if (!hash.startsWith(prefix)) return null;
      const p = new URLSearchParams(hash.slice(prefix.length));
      const pair = [p.get("from"), p.get("to")];
      const side = p.get("side") ?? "1";
      if ([...p.keys()].some(key => !["from","to","side"].includes(key) || p.getAll(key).length !== 1)
          || !["1","2"].includes(side) || !pair.every(known) || !engine.connection(...pair))
        return {unavailable:true, remaining:[...new Set(pair.filter(known))]};
      return {pair, id:pair[Number(side)-1]};
    }
    function connections(from, candidates) {
      if (!known(from)) return [];
      return [...new Set(candidates)].filter(id => known(id) && engine.connection(from, id));
    }
    // Compare the actual credits, including a musician who plays on both
    // recordings but has a writing credit on only one of them.
    function describe(a, b, link = engine.connection(a,b)) {
      if (!link) return "";
      if (link.version) return "Two recordings of the same composition";
      const writer = link.writing.find(w => w.onA !== w.onB) || link.writing[0];
      if (writer) {
        const {person, onA, onB} = writer;
        if (onA && onB) return person.name + " wrote both pieces";
        const played = onA ? b : a, wrote = onA ? a : b;
        const role = engine.recordingCredits(played).find(c => c.person.id === person.id)?.role;
        const part = !role || role === "performer" ? "played" :
          role === "conductor" ? "conducted" : role === "vocals" ? "sang" : "played " + role;
        const preposition = role === "conductor" ? " " : " on ";
        return person.name + " " + part + preposition + "“" + index.track(played).name + "” and wrote “" + index.track(wrote).name + "”";
      }
      const names = link.players.slice(0,3).map(p => p.name).join(", ");
      return "Playing on both · " + names + (link.players.length > 3 ? " and " + (link.players.length - 3) + " more" : "");
    }
    return {parse, connections, describe};
  }

  function button(id, choices = [], active = "") {
    const pair = Boolean(active && choices.length);
    return `<button class="as-trigger" type="button" aria-haspopup="dialog" data-share-track="${esc(id)}"
      data-share-choices="${esc(JSON.stringify(choices))}" data-share-active="${esc(active)}">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/></svg>Share${pair ? " pair" : ""}</button>`;
  }
  function init(index, engine) {
    const model = create(index, engine), listening = root.AtlasListening;
    const dialog = document.querySelector("#share-dialog");
    const find = selector => dialog.querySelector(selector);
    const select = find("select"), field = find("input"), message = find("[role=status]");
    const native = find("[data-native-share]");
    native.hidden = typeof navigator.share !== "function";
    let data, from, active;
    const label = id => [index.track(id).name, listening.label(index.track(id))].filter(Boolean).join(" · ");
    function preview() {
      const to = select.value;
      const pair = to ? [from,to] : [from];
      const selection = {pair, id:to && to === active ? to : from};
      const link = to && engine.connection(from, to);
      const people = link && [...new Set([...link.players, ...link.composers])];
      const reason = link ? model.describe(from, to, link) : "";
      const title = pair.map(id => index.track(id).name).join(" → ") + " · Listening Atlas";
      data = {title, text:reason || label(from), url:address(location.href, selection)};
      const card = id => {
        const t = index.track(id);
        return `<div>${listening.artwork(id,"as-cover")}<b>${esc(t.name)}</b><small>${esc(listening.label(t))}</small></div>`;
      };
      find(".as-preview").innerHTML = `<div class="as-cards">${link ? root.AtlasJourney.strands(people) : ""}${pair.map(card).join("")}</div>
        ${reason ? `<p>${esc(reason)}</p>` : ""}`;
      field.value = data.url;
      message.textContent = "";
      field.hidden = true;
      const jump = find("[data-view-share]");
      jump.hidden = !to || location.hash === fragment(selection);
      jump.dataset.viewShare = fragment(selection);
    }
    function open(b) {
      const picker = b.closest(".av-picker");
      from = b.dataset.shareTrack;
      active = b.dataset.shareActive;
      const current = picker?.dataset.avCurrent === from && !active;
      const candidates = JSON.parse(b.dataset.shareChoices);
      if (current) {
        candidates.unshift(picker.dataset.avPrevious);
        candidates.push(...Array.from(picker.querySelectorAll("[data-av-select]"), b => b.dataset.avSelect));
      }
      const others = model.connections(from, candidates);
      select.replaceChildren(...others.map(id => new Option(label(id),id)), new Option("This recording only",""));
      select.closest("label").hidden = !others.length || Boolean(active);
      preview();
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    function manual(value) {
      if (data !== value || !dialog.open) return;
      field.hidden = false;
      field.focus();
      field.select();
      message.textContent = "Select and copy the link above.";
    }
    select.addEventListener("change", preview);
    find("[data-copy-share]").addEventListener("click", async () => {
      const value = data;
      try {
        await navigator.clipboard.writeText(value.url);
        if (data === value) message.textContent = "Link copied";
      } catch { manual(value); }
    });
    native.addEventListener("click", async () => {
      const value = data;
      try { await navigator.share(value); }
      catch (error) { if (error.name !== "AbortError") manual(value); }
    });
    find("[data-view-share]").addEventListener("click", e => {
      dialog.close();
      location.hash = e.currentTarget.dataset.viewShare;
    });
    document.addEventListener("click", e => {
      const trigger = e.target.closest("[data-share-track]");
      if (trigger) open(trigger);
    });
    root.addEventListener("hashchange", () => { if (dialog.open) dialog.close(); });
    return model;
  }
  const api = {create, fragment, address, init, button};
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AtlasSharing = api;
})(globalThis);
