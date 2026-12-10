(() => {
  "use strict";
  const D = window.OFTE;
  const KEY = "ofte-rapport-v1";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const byId = (id) => D.charts.find((c) => c.id === id);
  const plural = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;

  /* ---------- Icônes ---------- */
  const P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
    chev: '<path d="m6 9 6 6 6-6"/>', chevUp: '<path d="m6 15 6-6 6 6"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    report: '<rect x="8" y="3" width="12" height="15" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h9"/>',
    download: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 20h16"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.600 13.500 6.800 4m0-11-6.800 4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    trash: '<path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    grip: '<circle cx="9" cy="6" r="1.200"/><circle cx="15" cy="6" r="1.200"/><circle cx="9" cy="12" r="1.200"/><circle cx="15" cy="12" r="1.200"/><circle cx="9" cy="18" r="1.200"/><circle cx="15" cy="18" r="1.200"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12 5 5 9-10"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    code: '<path d="m8 8-5 4 5 4m8-8 5 4-5 4"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.400-1 .900-1 1.700M12 17v.01"/>',
    bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>', home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
    back: '<path d="M19 12H5m6-6-6 6 6 6"/>', send: '<path d="M4 12 20 4l-4 16-4-6z"/>', ext: '<path d="M7 17 17 7M9 7h8v8"/>', bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 20h4"/>'
  };
  const ic = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

  /* ---------- État (rapport persisté dans localStorage) ---------- */
  let S = { items: [], pf: {}, alert: null };
  try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch (e) { /* stockage indisponible */ }
  let warned = false;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { if (!warned) { warned = true; setTimeout(() => toast("Stockage du navigateur indisponible : votre rapport ne sera pas conservé"), 0); } } };
  // Synchronisation entre onglets du même navigateur
  window.addEventListener("storage", (e) => { if (e.key === KEY && !E) { try { S = { items: [], pf: {}, alert: null, ...JSON.parse(e.newValue || "{}") }; render(); } catch (x) { /* ignoré */ } } });
  const defaults = (c) => Object.fromEntries(c.filters.map((f) => [f.key, f.def]));
  const pageFilters = (c) => ({ ...defaults(c), ...(S.pf[c.id] || {}) });
  const inReport = (id) => S.items.some((i) => i.id === id);
  const ui = { menu: null, fmt: "PDF" };
  let E = null; // état de la modale « Modifier votre rapport »

  /* ---------- Routage ---------- */
  const route = () => {
    const h = location.hash.replace(/^#\/?/, "");
    const [path, qs] = h.split("?");
    const p = path.split("/").filter(Boolean);
    if (p[0] === "indicateur" && p[1]) return { page: "ind", slug: p[1] };
    if (p[0] === "rapport" && p[1] === "partage") return { page: "report", shared: decodeShared(new URLSearchParams(qs || "").get("d")) };
    if (p[0] === "rapport") return { page: "report" };
    return { page: "hub" };
  };
  const encodeShared = (items) => btoa(unescape(encodeURIComponent(JSON.stringify(items.map((i) => [i.id, i.filters])))));
  function decodeShared(d) {
    try { return JSON.parse(decodeURIComponent(escape(atob(d)))).filter(([id]) => byId(id)).map(([id, filters]) => ({ id, filters })); } catch (e) { return []; }
  }
  const shareUrl = () => `${location.href.split("#")[0]}#/rapport/partage?d=${encodeShared(S.items)}`;

  /* ---------- Gabarits communs ---------- */
  const header = () => {
    const n = S.items.length;
    return `<header class="hdr"><div class="hdr-in">
      <a class="logo" href="#/" aria-label="L'Observatoire français de la transition écologique, accueil"><b></b><span>L'Observatoire français de la transition écologique</span></a>
      <button class="place" type="button" aria-label="Territoire : ${esc(D.territory.short)}">${ic("pin")}<span>${esc(D.territory.short)}</span><span class="sep"></span>${ic("search")}<b style="font-weight:600">Rechercher</b></button>
      <nav class="nav" aria-label="Navigation principale"><a href="#/">Graphiques ${ic("chev")}</a><a href="#/" aria-disabled="true">Décryptages</a><a href="#/" aria-disabled="true">Services ${ic("chev")}</a><a href="#/" aria-disabled="true">Open Data ${ic("ext")}</a>
        <a class="rbtn" href="#/rapport" aria-label="Mon rapport personnalisé${n ? `, ${plural(n, "graphique")}` : ""}">${ic("report")}${n ? `<span class="badge" aria-hidden="true">${n > 999 ? "999" : n}</span>` : ""}</a></nav>
    </div></header>`;
  };
  const crumbs = (cur, mid) => `<nav class="crumbs" aria-label="Fil d'Ariane"><a href="#/" aria-label="Accueil">${ic("home")}</a><span>›</span>${mid ? `<a href="#/">${mid}</a><span>›</span>` : ""}<span class="cur">${esc(cur)}</span>
    ${D.territory.crumbs.map((c, i, a) => `<span class="chip${i === a.length - 1 ? " last" : ""}">${esc(c)}</span>`).join('<span style="color:var(--muted)">›</span>')}</nav>`;
  const filterSeg = (c, values, attrs, disabled) => c.filters.map((f) => `<div class="fgroup"><span class="flabel">${esc(f.label)} ${ic("help")}</span>
    <div class="seg" role="group" aria-label="${esc(f.label)}">${f.options.map((o) => `<button type="button" aria-pressed="${values[f.key] === o}" ${disabled ? "disabled" : ""} ${attrs} data-key="${f.key}" data-val="${esc(o)}">${esc(o)}</button>`).join("")}</div></div>`).join("");
  const chartCard = (c, actions = "") => `<article class="card"><div class="card-hd"><h3>${esc(c.title)}</h3>
    <span class="tag">${c.partial ? ic("pin") : ic("bolt")} ${esc(c.network)}</span></div>
    <div class="chart"><img src="${c.img}" alt="Capture du graphique : ${esc(c.title)}"></div>
    <div class="card-ft"><p class="src">${esc(c.source)}</p><div class="card-act">${actions}</div></div></article>`;

  /* ---------- Pages ---------- */
  function hubPage() {
    return `${crumbs("Graphiques")}<div class="pagehead"><h1>Graphiques</h1><a class="btn" href="#/rapport">${ic("report")} Mon rapport personnalisé</a></div>
      <p>Prototype : ${D.charts.length} graphiques issus de ${D.charts.length} indicateurs du site en production. Ouvrez un indicateur pour ajouter son graphique au rapport.</p>
      <div class="hub">${D.charts.map((c) => `<a href="#/indicateur/${c.slug}"><img src="${c.img}" alt=""><div><small>${esc(c.theme)}</small><h3>${esc(c.indicator)}</h3></div></a>`).join("")}</div>`;
  }

  const bmBtn = (c) => {
    const added = inReport(c.id), key = "bm:" + c.id, open = ui.menu === key;
    if (c.unavailable) return `<button class="btn" type="button" disabled title="Graphique indisponible pour ${esc(D.territory.short)}">${ic("bookmark")}<span class="sr">Ajouter au rapport (indisponible)</span></button><span class="note">Indisponible pour ${esc(D.territory.short)}</span>`;
    if (added) return `<div style="position:relative"><button class="btn on" type="button" data-act="bm" data-id="${c.id}" aria-haspopup="true" aria-expanded="${open}">${ic("bookmark")}<span class="sr">Graphique dans votre rapport</span>${ic(open ? "chevUp" : "chev")}</button>
      ${open ? `<div class="drop"><p>Ce graphique est ajouté à votre Rapport personnalisé</p><a class="item" href="#/rapport">${ic("report")} Voir mon Rapport personnalisé</a><button class="item danger" type="button" data-act="bm-remove" data-id="${c.id}">${ic("trash")} Retirer</button></div>` : ""}</div>`;
    return `<div class="bmw" style="position:relative"><button class="btn bm" type="button" data-act="bm-add" data-id="${c.id}" aria-describedby="bmtip-${c.id}">${ic("bookmark")}<span class="sr">Ajouter ce graphique à votre Rapport personnalisé</span></button><span class="tip" id="bmtip-${c.id}" role="tooltip">${ic("report")} Ajoutez ce graphique à votre Rapport personnalisé</span></div>`;
  };

  function indicatorPage(slugv) {
    const c = D.charts.find((x) => x.slug === slugv);
    if (!c) return hubPage();
    const v = pageFilters(c);
    const bm = bmBtn(c);
    const actions = `${bm}<button class="btn" type="button" data-act="todo">${ic("share")} Exporter et partager ${ic("chev")}</button>`;
    return `${crumbs(c.indicator, "Graphiques")}
      <div class="pagehead"><h1>${esc(c.indicator)}</h1></div>
      <p class="flabel" style="margin:0">${plural(c.views.length, "graphique")}</p>
      <div class="views">${c.views.map((t, i) => `<div class="view ${i === 0 ? "act" : "dim"}" ${i ? 'title="Vue non incluse dans le prototype"' : ""}><i ${i === 0 ? `style="background-image:url(${c.img})"` : ""}></i>${esc(t)}</div>`).join("")}</div>
      ${c.filters.length ? `<div class="frow" style="margin-top:0">${filterSeg(c, v, `data-act="pf" data-id="${c.id}"`)}</div>` : ""}
      <div class="chart-wrap">${chartCard(c, actions)}</div>`;
  }

  function reportPage(r) {
    const shared = !!r.shared, items = shared ? r.shared : S.items, n = items.length;
    const first = {}; items.forEach((i) => { const t = byId(i.id).theme; if (!(t in first)) first[t] = i.id; });
    const body = items.map((it, idx) => {
      const c = byId(it.id), isFirst = first[c.theme] === it.id;
      return `<section class="item-blk" data-item="${idx}"><div id="g-${c.id}" style="scroll-margin-top:150px"></div>
        <div class="item-hd"><h2>${ic("bolt")} ${esc(c.indicator)}</h2><button class="btn" type="button" data-act="todo">${ic("help")} Comprendre l'indicateur</button></div>
        ${c.filters.length ? `<div class="frow">${filterSeg(c, it.filters, `data-act="rf" data-idx="${idx}"`, shared)}</div>` : '<div style="height:16px"></div>'}
        ${chartCard(c, `${bmBtn(c)}<button class="btn" type="button" data-act="todo">${ic("share")} Exporter et partager ${ic("chev")}</button>`)}</section>`;
    }).join("");
    const menu = ui.menu === "dl" ? `<div class="drop menu right dl" style="padding:12px"><span class="flabel">Format ${ic("help")}</span>
        <div class="seg" style="margin:8px 0 12px">${["PDF", "PPTX/ODS"].map((f) => `<button type="button" data-act="fmt" data-val="${f}" aria-pressed="${ui.fmt === f}">${f === "PDF" ? "Document PDF" : "Présentation PPTX/ODS"}</button>`).join("")}</div>
        <button class="btn primary lg" type="button" data-act="dl" ${n ? "" : "disabled"}>${ic("download")} ${esc(D.territory.short)} <small style="font-weight:400">${ui.fmt === "PDF" ? "PDF" : "PPTX"} · ${(n * 0.35 + 0.2).toFixed(1).replace(".", ",")} Mo</small></button>
        <p class="note" style="margin:12px 0 0">Les graphiques et leurs filtres actifs actuellement seront conservés.</p></div>`
      : ui.menu === "sh" ? `<div class="drop menu right"><button class="item" type="button" data-act="copylink">${ic("link")} Créer un lien de partage</button><hr>
        <a class="item" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl())}">in&nbsp; LinkedIn<span class="sr"> Nouvel onglet</span></a>
        <a class="item" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl())}">𝕏&nbsp; X / Twitter<span class="sr"> Nouvel onglet</span></a>
        <a class="item" target="_blank" rel="noopener" href="https://bsky.app/intent/compose?text=${encodeURIComponent(shareUrl())}">🦋&nbsp; Bluesky<span class="sr"> Nouvel onglet</span></a><hr>
        <button class="item" type="button" data-act="embed">${ic("code")} Intégrer sur mon site</button></div>` : "";
    const actions = `<div class="actions">
      <button class="btn" type="button" data-act="alert">${ic("mail")} ${S.alert ? "Alertes activées" : "Alertes email"} ${ic("chev")}</button>
      <div style="position:relative"><button class="btn" type="button" data-act="menu" data-val="dl" aria-expanded="${ui.menu === "dl"}">${ic("download")} Télécharger ${ic(ui.menu === "dl" ? "chevUp" : "chev")}</button>${ui.menu === "dl" ? menu : ""}</div>
      <div style="position:relative"><button class="btn" type="button" data-act="menu" data-val="sh" aria-expanded="${ui.menu === "sh"}">${ic("share")} Partager ${ic(ui.menu === "sh" ? "chevUp" : "chev")}</button>${ui.menu === "sh" ? menu : ""}</div></div>`;
    const sommaire = ui.menu === "som" ? `<div class="drop" style="width:360px;left:0;top:calc(100% + 4px)">${items.map((it) => `<a class="item" href="#/rapport" data-act="anchor" data-target="g-${it.id}">${esc(byId(it.id).indicator)}</a>`).join("")}</div>` : "";
    return `${crumbs("Rapport personnalisé")}
      <div class="pagehead"><h1>${shared ? "Rapport personnalisé partagé" : "Mon rapport personnalisé"}</h1>${actions}</div>
      ${shared ? `<div class="sharedbar"><span>Vous consultez un rapport partagé (lecture seule).</span><button class="btn primary" type="button" data-act="import">Ajouter ces graphiques à mon rapport</button></div>` : ""}
      ${n ? `<div class="sticky"><div style="position:relative"><button class="btn" type="button" data-act="menu" data-val="som" aria-expanded="${ui.menu === "som"}">Sommaire ${ic("chev")}</button>${sommaire}</div>
        <nav aria-label="Sommaire du rapport">${items.map((it) => `<a href="#/rapport" data-act="anchor" data-target="g-${it.id}">${esc(byId(it.id).indicator)}</a>`).join("")}</nav>
        ${shared ? "" : `<button class="btn" type="button" data-act="edit">${ic("pencil")} Modifier</button>`}</div><div style="padding-top:24px">${body}</div>`
        : `<div class="empty"><h2>Votre rapport est vide</h2><p>Ajoutez des graphiques depuis les pages Indicateur (bouton marque-page) ou composez votre rapport ici.</p><div style="display:flex;gap:12px;justify-content:center;margin-top:16px"><button class="btn primary lg" type="button" data-act="edit">${ic("pencil")} Ajouter des graphiques</button><a class="btn lg" href="#/">Parcourir les graphiques</a></div></div>`}`;
  }

  /* ---------- Rendu principal ---------- */
  function render() {
    const y = scrollY, r = route();
    $("#app").innerHTML = header() + "<main>" + (r.page === "ind" ? indicatorPage(r.slug) : r.page === "report" ? reportPage(r) : hubPage()) + "</main>";
    document.title = r.page === "report" ? "Mon rapport personnalisé – prototype" : r.page === "ind" ? `${(D.charts.find((c) => c.slug === r.slug) || {}).indicator || "Graphiques"} – prototype` : "Graphiques – prototype";
    scrollTo(0, y);
  }

  function toast(msg, label, href) {
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = `<span>${esc(msg)}</span>${label ? `<button type="button">${esc(label)}</button>` : ""}`;
    if (label) t.querySelector("button").onclick = () => { location.hash = href; t.remove(); };
    $("#toasts").append(t);
    setTimeout(() => t.remove(), 4500);
  }

  /* ---------- Modale « Modifier votre rapport » ---------- */
  const thumb = (c) => `style="background-image:url(${c.img})"`;
  const tIdx = (id) => D.themes.indexOf(byId(id).theme);
  const sortDraft = () => {};
  function openEdit() {
    E = { draft: S.items.map((i) => ({ ...i, filters: { ...i.filters } })), q: "", open: false, ind: null, sel: new Set(), drag: null };
    sortDraft(); E.base = JSON.stringify(E.draft); renderModal();
  }
  const closeConfirm = () => { const c = $("#confirm-root"); if (c) c.remove(); };
  function requestClose() {
    if (!E || JSON.stringify(E.draft) === E.base) { closeModal(); return; }
    if ($("#confirm-root")) return;
    const d = document.createElement("div"); d.id = "confirm-root"; d.className = "ov conf";
    d.innerHTML = `<div class="modal sm" role="alertdialog" aria-modal="true" aria-labelledby="ctitle" aria-describedby="cdesc"><h2 id="ctitle" style="font-size:22px">Abandonner vos modifications ?</h2>
      <p id="cdesc" style="margin:0 0 20px;font-size:14px">Votre rapport a été modifié depuis son dernier enregistrement</p>
      <div style="display:flex;gap:16px;flex-wrap:wrap"><button type="button" class="btn" data-act="cstay">Retour à l'édition</button><button type="button" class="btn primary" data-act="cdrop">Abandonner et fermer</button></div></div>`;
    document.body.appendChild(d); d.querySelector("[data-act=cstay]").focus();
  }
  function closeModal() { closeConfirm(); E = null; $("#modal-root").innerHTML = ""; document.body.style.overflow = ""; }
  function renderModal(focusInput) {
    document.body.style.overflow = "hidden";
    $("#modal-root").innerHTML = `<div class="ov"><button class="xbtn" type="button" data-act="mclose" aria-label="Fermer (Échap)">${ic("x")}</button>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt" tabindex="-1">Modifier votre rapport</h2>
      <label class="lbl" for="msearch">Ajouter un graphique</label>
      <div class="search">${ic("search", "l")}<input id="msearch" type="search" autocomplete="off" placeholder="Rechercher un graphique, une donnée, une vue, un thème…" value="${esc(E.q)}">
      ${E.q ? `<button class="clr" type="button" data-act="mclear" aria-label="Effacer la recherche">${ic("x")}</button>` : ""}</div>
      <div id="mres"></div></div></div>`;
    renderRes();
    if (focusInput) { const i = $("#msearch"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } else $("#mt").focus();
  }
  const chartRow = (c) => {
    const dup = E.draft.some((d) => d.id === c.id), on = dup || E.sel.has(c.id);
    return `<button type="button" class="row ${on ? "sel" : ""}" data-act="tsel" data-id="${c.id}" ${dup ? 'aria-disabled="true"' : ""} aria-pressed="${on}">
      <span class="th" ${thumb(c)}></span><span class="t"><b>${esc(c.title)}</b><small>${ic("pin")} ${esc(D.territory.short)}${dup ? " · déjà dans le rapport" : ""}</small></span>
      <span class="cb">${on ? ic("check") : ""}</span></button>`;
  };
  function panelHtml() {
    const q = norm(E.q.trim()); let h = "";
    const grp = (name, cs) => `<div class="grp-h">${ic("bolt")} ${esc(name)} <span class="n">${cs.length}</span></div>${cs.map(chartRow).join("")}`;
    if (E.ind) {
      const cs = D.charts.filter((c) => c.indicator === E.ind);
      h = `<div class="grp-h"><button type="button" data-act="mback" aria-label="Retour" style="border:0;background:none;color:var(--blue);display:grid;padding:0">${ic("back")}</button><span style="font:700 16px var(--font-title);color:var(--blue-700)">${esc(E.ind)}</span><span class="n">${cs.length}</span></div>${cs.map(chartRow).join("")}`;
    } else if (!q) {
      h = D.themes.map((t) => { const inds = [...new Set(D.charts.filter((c) => c.theme === t).map((c) => c.indicator))];
        return `<div class="grp-h">${esc(t)} <span class="n">${inds.length}</span><span class="help" title="Thématique">${ic("help")}</span></div>${inds.map((ind) => { const n = D.charts.filter((c) => c.indicator === ind).length, un = D.charts.find((c) => c.indicator === ind).unavailable;
          return `<button type="button" class="row ${un ? "off" : ""}" data-act="mind" data-ind="${esc(ind)}" ${un ? 'aria-disabled="true"' : ""}><span class="ic">${ic("bolt")}</span><span class="t"><b>${esc(ind)}</b><small>${plural(n, "graphique")}</small></span>${un ? `<span class="tagd">${ic("pin")} Indisponible</span>` : ""}</button>`; }).join("")}`; }).join("");
    } else {
      const m = D.charts.filter((c) => q.split(/\s+/).every((w) => norm(`${c.title} ${c.indicator} ${c.theme} ${c.views.join(" ")}`).includes(w)));
      const ok = m.filter((c) => !c.unavailable), off = m.filter((c) => c.unavailable);
      h = [...new Set(ok.map((c) => c.indicator))].map((ind) => grp(ind, ok.filter((c) => c.indicator === ind))).join("");
      if (off.length) h += `<div class="grp-h">Indisponibles pour ${esc(D.territory.short)} <span class="n">${off.length}</span><span class="help" title="Ces graphiques ne sont pas disponibles pour ce territoire">${ic("help")}</span></div>
        ${off.map((c) => `<div class="row off"><span class="ic">${ic("bolt")}</span><span class="t"><b>${esc(c.indicator)}</b><small>${plural(1, "graphique")}</small></span><span class="tagd">${ic("pin")} Indisponible</span></div>`).join("")}`;
      if (!m.length) h = `<p style="padding:16px;margin:0">Aucun résultat pour « ${esc(E.q)} ».</p>`;
    }
    const left = D.limit - E.draft.length, over = E.sel.size > left;
    if (E.sel.size) h += `<div class="pbar"><div style="text-align:center"><button type="button" class="btn primary lg" data-act="madd" ${over ? "disabled" : ""}>Ajouter ${E.sel.size} graphique(s)</button>${over ? `<p class="note err" style="margin:6px 0 0">Limite de ${D.limit} graphiques : il reste ${left} place(s).</p>` : ""}</div></div>`;
    return h;
  }
  function renderRes() {
    const el = $("#mres"); if (!el) return;
    if (E.open) { el.innerHTML = `<div class="panel" role="region" aria-label="Résultats">${panelHtml()}</div>`; return; }
    const n = E.draft.length;
    el.innerHTML = `${n ? `<div class="dlist" role="list">${E.draft.map((d, i) => { const c = byId(d.id);
      return `<div class="drow" role="listitem" draggable="true" data-i="${i}"><button type="button" class="grip del" data-act="grip" data-i="${i}" aria-label="Réordonner « ${esc(c.title)} » (flèches haut et bas)">${ic("grip")}</button>
        <div class="box"><span class="th" ${thumb(c)}></span><div><small>${esc(c.indicator)}</small>${esc(c.title)}<em>${ic("pin")} ${esc(D.territory.short)}</em></div></div>
        <button type="button" class="del" data-act="mdel" data-i="${i}" aria-label="Retirer « ${esc(c.title)} »">${ic("trash")}</button></div>`; }).join("")}</div>`
      : `<div class="hint"><h3>Ajoutez des graphiques à votre Rapport personnalisé</h3><p style="margin:0">Obtenez un rapport sur-mesure prêt à partager en ligne ou en PDF</p></div>`}
      <div class="mfoot"><span class="note ${n >= D.limit ? "err" : ""}">${n} / ${D.limit} graphiques${n >= D.limit ? " : limite atteinte" : ""}</span><button type="button" class="btn primary lg" data-act="msave">Enregistrer</button></div>`;
  }

  /* ---------- Autres modales ---------- */
  function simpleModal(html, small) {
    document.body.style.overflow = "hidden";
    $("#modal-root").innerHTML = `<div class="ov"><button class="xbtn" type="button" data-act="mclose" aria-label="Fermer (Échap)">${ic("x")}</button><div class="modal ${small ? "sm" : ""}" role="dialog" aria-modal="true">${html}</div></div>`;
    const f = $("#modal-root input, #modal-root button.btn"); f && f.focus();
  }
  const alertModal = () => simpleModal(`<div class="mi">${ic("mail")}</div><h2>Recevoir des alertes email</h2>
    <p style="margin:0 0 8px;font-size:14px">À chaque mise à jour d'un graphique de votre Rapport, vous recevez une alerte par email.</p>
    <ul><li>Environ 1 mail par mois</li><li>Pas plus d'un email par semaine</li><li>Désinscription en un clic</li></ul>
    <form id="aform" novalidate><label class="lbl" for="aemail">Adresse e-mail</label><input class="fld" id="aemail" type="email" required placeholder="example@domain.tld" value="${esc(S.alert || "")}" aria-describedby="aerr">
    <label style="display:flex;gap:8px;align-items:center;margin:16px 0 8px;font-size:13px"><input type="checkbox" id="aok" checked> J'accepte le traitement de mes données selon les <a href="#/" data-act="todo">conditions d'utilisation</a></label>
    <p id="aerr" class="note err" role="alert" style="min-height:18px;margin:0 0 8px"></p><button class="btn primary lg" type="submit">${ic("send")} Activer les alertes</button></form>`, true);
  const embedModal = () => simpleModal(`<h2>Intégrer sur mon site</h2><p style="font-size:14px;margin:0 0 12px">Copiez ce code pour afficher votre rapport dans une page de votre site.</p>
    <div class="code" id="ecode">${esc(`<iframe src="${shareUrl()}" width="1102" height="800" title="Rapport personnalisé – Observatoire Enedis" loading="lazy"></iframe>`)}</div>
    <div style="margin-top:16px"><button class="btn primary lg" type="button" data-act="copyembed">${ic("code")} Copier le code</button></div>`, true);

  /* ---------- Actions ---------- */
  const copy = (t, msg) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(msg), () => toast("Copie impossible : sélectionnez le texte manuellement"));
  const addChart = (id) => {
    if (S.items.length >= D.limit) return toast(`Votre rapport contient déjà ${D.limit} graphiques. Retirez-en un pour en ajouter.`, "Voir mon rapport", "#/rapport");
    const c = byId(id); S.items.push({ id, filters: pageFilters(c) }); save(); render();
    toast("Graphique ajouté à votre Rapport personnalisé", "Voir mon rapport", "#/rapport");
  };
  const move = (from, to) => { const [x] = E.draft.splice(from, 1); E.draft.splice(to, 0, x); renderRes(); };

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"), a = b && b.dataset.act, d = b ? b.dataset : {};
    if (!b) { if (ui.menu) { ui.menu = null; render(); } return; }
    if (a !== "menu" && a !== "bm" && ui.menu && !["fmt"].includes(a)) { /* fermeture gérée au cas par cas */ }
    switch (a) {
      case "menu": ui.menu = ui.menu === d.val ? null : d.val; render(); break;
      case "fmt": ui.fmt = d.val; render(); break;
      case "bm": ui.menu = ui.menu === "bm:" + d.id ? null : "bm:" + d.id; render(); break;
      case "bm-add": { addChart(d.id); break; }
      case "bm-remove": { S.items = S.items.filter((i) => i.id !== d.id); ui.menu = null; save(); render(); toast("Graphique retiré du rapport"); break; }
      case "pf": { const c = byId(d.id); S.pf[c.id] = { ...pageFilters(c), [d.key]: d.val }; save(); render(); break; }
      case "rf": { const it = S.items[+d.idx]; it.filters[d.key] = d.val; save(); render(); break; }
      case "dl": toast(`Génération simulée du fichier ${ui.fmt === "PDF" ? "PDF" : "PPTX"} (${S.items.length} graphiques, filtres conservés)`); ui.menu = null; render(); break;
      case "copylink": ui.menu = null; render(); copy(shareUrl(), "Lien de partage copié"); break;
      case "embed": ui.menu = null; render(); embedModal(); break;
      case "copyembed": copy($("#ecode").textContent, "Code d'intégration copié"); break;
      case "alert": alertModal(); break;
      case "import": { const r = route(); r.shared.forEach((s) => { if (!inReport(s.id) && S.items.length < D.limit) S.items.push(s); }); save(); location.hash = "#/rapport"; toast("Graphiques ajoutés à votre rapport"); break; }
      case "edit": openEdit(); break;
      case "mclose": requestClose(); break;
      case "cstay": closeConfirm(); { const x = $("#modal-root .xbtn"); x && x.focus(); } break;
      case "cdrop": closeModal(); break;
      case "mclear": E.q = ""; E.ind = null; E.open = true; renderModal(true); break;
      case "mind": if (b.getAttribute("aria-disabled") !== "true") { E.ind = d.ind; renderRes(); } break;
      case "mback": E.ind = null; renderRes(); break;
      case "tsel": if (b.getAttribute("aria-disabled") !== "true") { E.sel.has(d.id) ? E.sel.delete(d.id) : E.sel.add(d.id); renderRes(); } break;
      case "madd": { const left = D.limit - E.draft.length; if (E.sel.size <= left) { E.sel.forEach((id) => E.draft.push({ id, filters: defaults(byId(id)) })); } E.sel.clear(); sortDraft(); E.open = false; E.ind = null; E.q = ""; renderModal(); break; }
      case "mdel": E.draft.splice(+d.i, 1); renderRes(); break;
      case "msave": S.items = E.draft; save(); closeModal(); render(); toast("Rapport enregistré"); break;
      case "todo": e.preventDefault(); toast("Non inclus dans ce prototype"); break;
      case "anchor": { e.preventDefault(); const had = ui.menu; ui.menu = null; if (had) render(); const el = document.getElementById(d.target); el && el.scrollIntoView({ behavior: "smooth", block: "start" }); break; }
    }
  });
  // Recherche et panneau de suggestions
  document.addEventListener("focusin", (e) => { if (E && e.target.id === "msearch" && !E.open) { E.open = true; renderRes(); } });
  document.addEventListener("input", (e) => { if (E && e.target.id === "msearch") { E.q = e.target.value; E.ind = null; E.open = true; renderRes(); const s = $(".search"); const has = !!E.q; const clr = $(".clr", s); if (has && !clr) s.insertAdjacentHTML("beforeend", `<button class="clr" type="button" data-act="mclear" aria-label="Effacer la recherche">${ic("x")}</button>`); if (!has && clr) clr.remove(); } });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if ($("#confirm-root")) { closeConfirm(); const x = $("#modal-root .xbtn"); x && x.focus(); } else if (E) requestClose(); else if ($("#modal-root .ov")) closeModal(); else if (ui.menu) { ui.menu = null; render(); } else if (E === null) return; }
    const g = e.target.closest && e.target.closest("[data-act=grip]");
    if (g && E && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); const i = +g.dataset.i, j = i + (e.key === "ArrowUp" ? -1 : 1); if (j >= 0 && j < E.draft.length) { move(i, j); const n = $(`[data-act=grip][data-i="${j}"]`); n && n.focus(); } }
  });
  // Glisser-déposer pour réordonner
  document.addEventListener("dragstart", (e) => { const r = e.target.closest && e.target.closest(".drow"); if (r && E) { E.drag = +r.dataset.i; r.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(E.drag)); } });
  document.addEventListener("dragover", (e) => { const r = e.target.closest && e.target.closest(".drow"); if (r && E && E.drag !== null) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; document.querySelectorAll(".drag-over").forEach((x) => x.classList.remove("drag-over")); r.classList.add("drag-over"); } });
  document.addEventListener("drop", (e) => { const r = e.target.closest && e.target.closest(".drow"); if (r && E && E.drag !== null) { e.preventDefault(); const to = +r.dataset.i, from = E.drag; E.drag = null; if (from !== to) move(from, to); else renderRes(); } });
  document.addEventListener("dragend", () => { if (E) { E.drag = null; document.querySelectorAll(".dragging,.drag-over").forEach((x) => x.classList.remove("dragging", "drag-over")); } });
  // Alertes email
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "aform") return; e.preventDefault();
    const v = $("#aemail").value.trim(), err = $("#aerr");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { err.textContent = "Saisissez une adresse e-mail valide."; $("#aemail").focus(); return; }
    if (!$("#aok").checked) { err.textContent = "Vous devez accepter le traitement de vos données."; return; }
    S.alert = v; save(); closeModal(); render(); toast("Alertes email activées (simulation, aucun envoi)");
  });
  addEventListener("hashchange", () => { ui.menu = null; render(); });
  render();
})();
