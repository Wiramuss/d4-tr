/*
 * Diablo 4 Yapıları Türkçe — "Nereden düşer?" kutusu.
 * Eşsiz / mitik eşsiz bir eşyanın üstüne gelince eşyanın düştüğü patron, etkinlik ve üretim yollarını gösterir.
 * Veri: data/drops.json (drops/build_drops.py ile Fextralife Diablo 4 Wiki'den üretilir).
 * Eşya adı İngilizce (img alt, ham metin) ya da eklentinin çevirdiği Türkçe metin olabilir; ikisi de tanınır.
 */
(() => {
  "use strict";
  if (window.__d4trDropsLoaded) return;
  window.__d4trDropsLoaded = true;

  const MAX_TEXT = 48;      // bundan uzun metinler eşya adı sayılmaz
  const MAX_DEPTH = 6;      // imleçten yukarı en fazla kaç ata bakılır
  const ATTRS = ["alt", "title", "aria-label", "data-name", "data-item-name", "data-title"];

  // İngilizce/Türkçe adları aynı anahtara indirger (build_drops.py fold() ile aynı).
  const fold = (s) =>
    String(s)
      .replace(/[İIı]/g, "i")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]/g, "");

  let INDEX = null; // fold(ad) -> eşya kaydı
  let META = null;

  function buildIndex(drops, game) {
    const idx = new Map();
    const items = drops.items || {};
    const put = (name, it) => {
      const k = name && fold(name);
      if (k && k.length >= 3 && !idx.has(k)) idx.set(k, it);
    };
    for (const [key, it] of Object.entries(items)) {
      put(it.en || key, it);
      put(key, it);
      put(it.tr, it);
    }
    // content.js sayfadaki İngilizce adı game.json'daki Türkçe ile değiştirir: o Türkçeyi de tanı.
    const names = (game && game.names) || {};
    for (const key of Object.keys(items)) {
      const trName = names[key];
      if (trName) put(trName, items[key]);
    }
    INDEX = idx;
    META = drops.meta || {};
  }

  // ------------------------------------------------------------------ eşya tanıma
  const cache = new WeakMap(); // element -> { sig, item }

  function lookup(name) {
    if (!name || name.length > MAX_TEXT) return null;
    return INDEX.get(fold(name)) || null;
  }

  function itemOf(el) {
    // Önbellek imzası: elementin kısa metni (React aynı elementi yeni içerikle yeniden kullanabilir).
    const small = el.childElementCount <= 3;
    const text = small ? el.textContent : "";
    const sig = text.length <= 200 ? text : "";
    const c = cache.get(el);
    if (c && c.sig === sig) return c.item;

    let item = null;
    for (const a of ATTRS) {
      const v = el.getAttribute && el.getAttribute(a);
      if (v && (item = lookup(v.trim()))) break;
    }
    if (!item && small && text) item = lookup(text.trim());
    if (!item && el.childElementCount <= 12) {
      // Simge kapsayıcısı (ör. d4builds .builder__gear__item): içindeki görselin alt metni ham İngilizce addır.
      const img = el.querySelector(":scope > img[alt], :scope > * > img[alt], :scope > * > * > img[alt]");
      if (img) {
        const r = el.getBoundingClientRect();
        if (r.width < 600 && r.height < 260) item = lookup(img.getAttribute("alt").trim());
      }
    }
    cache.set(el, { sig, item });
    return item;
  }

  function findItem(target) {
    let el = target && target.nodeType === 1 ? target : target && target.parentElement;
    for (let d = 0; el && d < MAX_DEPTH && el !== document.body; d++, el = el.parentElement) {
      if (el === host) return null;
      const it = itemOf(el);
      if (it) return { item: it, anchor: el };
    }
    return null;
  }

  // ------------------------------------------------------------------ kutu
  let host = null, box = null;
  const CSS = `
    :host { all: initial; }
    .box {
      position: fixed; left: 0; top: 0; z-index: 2147483647; pointer-events: none;
      max-width: 340px; min-width: 220px; box-sizing: border-box;
      padding: 10px 12px 9px; border-radius: 4px;
      background: linear-gradient(180deg, rgba(24,20,16,.97), rgba(12,10,8,.97));
      border: 1px solid #5c4a2e; box-shadow: 0 0 0 1px rgba(0,0,0,.7), 0 8px 24px rgba(0,0,0,.6);
      color: #cfc6b4; font: 12px/1.4 "Segoe UI", system-ui, sans-serif;
      opacity: 0; transform: translateY(2px); transition: opacity .12s ease, transform .12s ease;
    }
    .box.on { opacity: 1; transform: none; }
    .name { font: 600 14px/1.25 Georgia, "Times New Roman", serif; color: #c7a35a; letter-spacing: .2px; }
    .box.mythic .name { color: #cda1d8; }
    .en { color: #8a8070; font-size: 11px; margin-top: 1px; }
    .cls { color: #a8a090; font-size: 11px; margin-top: 3px; }
    .h { margin: 8px 0 4px; padding-top: 6px; border-top: 1px solid #3a3022;
         color: #e0c88a; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .6px; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { position: relative; padding-left: 13px; margin: 3px 0; }
    li::before { content: ""; position: absolute; left: 2px; top: 6px; width: 5px; height: 5px;
                 transform: rotate(45deg); background: #8a7650; }
    li.boss::before { background: #c0432f; }
    li.dungeon::before { background: #7b5fc2; }
    li.event::before { background: #d08a2c; }
    li.world::before { background: #8a8a7a; }
    li.craft::before { background: #4f7f8c; }
    .t { color: #ece4d2; font-weight: 600; }
    .n { display: block; color: #9c937f; font-size: 11px; }
    .craft .t { color: #bfb7a5; font-weight: 500; }
    .foot { margin-top: 7px; color: #6f6758; font-size: 10px; }
  `;

  function ensureBox() {
    if (host) return;
    host = document.createElement("d4tr-drops");
    host.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none;";
    const root = host.attachShadow({ mode: "open" });
    const st = document.createElement("style");
    st.textContent = CSS;
    box = document.createElement("div");
    box.className = "box";
    root.append(st, box);
    document.documentElement.appendChild(host);
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function li(s) {
    return `<li class="${esc(s.type)}"><span class="t">${esc(s.name_tr)}</span>${
      s.note_tr ? `<span class="n">${esc(s.note_tr)}</span>` : ""}</li>`;
  }

  function render(it) {
    const drop = it.sources.filter((s) => s.type !== "craft");
    const craft = it.sources.filter((s) => s.type === "craft");
    const title = it.tr || it.en;
    let h = `<div class="name">${esc(title)}</div>`;
    if (it.tr && it.en && fold(it.tr) !== fold(it.en)) h += `<div class="en">${esc(it.en)}</div>`;
    if (it.class_tr && it.class_tr.length) h += `<div class="cls">Yalnızca: ${esc(it.class_tr.join(", "))}</div>`;
    if (drop.length) h += `<div class="h">Nereden düşer:</div><ul>${drop.map(li).join("")}</ul>`;
    else h += `<div class="h">Nereden düşer:</div><ul><li class="world"><span class="t">Düşmez — yalnızca üretilir</span></li></ul>`;
    if (craft.length) h += `<div class="h">Üretim:</div><ul>${craft.map(li).join("")}</ul>`;
    h += `<div class="foot">Kaynak: Fextralife Diablo 4 Wiki${META && META.patch ? " · " + esc(META.patch.split(" — ")[0]) : ""}</div>`;
    box.className = "box" + (it.mythic ? " mythic" : "");
    box.innerHTML = h;
  }

  // Sitenin kendi ipucu kutusu (d4builds .unique__tooltip, mobalytics/tippy vb.)
  const SITE_TIP = '[class*="tooltip"], [class*="Tooltip"], [class*="popover"], [data-tippy-root], [role="tooltip"]';

  function siteTipRect(anchor) {
    let best = null;
    const ar = anchor.getBoundingClientRect();
    const scan = (list) => {
      for (const el of list) {
        if (el === host || host.contains(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 80 || r.height < 40) continue;
        // hedefe yakın olan (60px içinde) en büyük ipucu
        const dx = Math.max(0, r.left - ar.right, ar.left - r.right);
        const dy = Math.max(0, r.top - ar.bottom, ar.top - r.bottom);
        if (dx > 60 || dy > 60) continue;
        if (!best || r.width * r.height > best.width * best.height) best = r;
      }
    };
    scan(anchor.querySelectorAll(SITE_TIP));
    if (!best) scan(document.querySelectorAll(SITE_TIP));
    return best;
  }

  function place(anchor, mx, my) {
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    const bw = box.offsetWidth, bh = box.offsetHeight, gap = 10;
    const a = anchor.getBoundingClientRect();
    const t = siteTipRect(anchor);
    // dolu alan: hedef eşya + sitenin ipucu
    const occ = t
      ? { left: Math.min(a.left, t.left), top: Math.min(a.top, t.top), right: Math.max(a.right, t.right), bottom: Math.max(a.bottom, t.bottom) }
      : { left: a.left, top: a.top, right: a.right, bottom: a.bottom };
    const fits = (x, y) => x >= 4 && y >= 4 && x + bw <= vw - 4 && y + bh <= vh - 4;
    const clampY = (y) => Math.min(Math.max(4, y), vh - bh - 4);
    const clampX = (x) => Math.min(Math.max(4, x), vw - bw - 4);
    const cands = [
      [occ.right + gap, clampY(t ? occ.top : a.top)],          // sağ
      [occ.left - bw - gap, clampY(t ? occ.top : a.top)],      // sol
      [clampX(a.left), occ.bottom + gap],                      // alt
      [clampX(a.left), occ.top - bh - gap],                    // üst
    ];
    let p = cands.find(([x, y]) => fits(x, y));
    if (!p) p = [clampX(mx + 16), clampY(my + 16)];
    box.style.left = Math.round(p[0]) + "px";
    box.style.top = Math.round(p[1]) + "px";
  }

  let cur = null, timers = [];
  function show(hit, e) {
    ensureBox();
    if (!cur || cur.item !== hit.item) render(hit.item);
    cur = hit;
    const mx = e.clientX, my = e.clientY;
    place(hit.anchor, mx, my);
    box.classList.add("on");
    // Sitenin ipucu biraz geç açılabilir: kısa aralıklarla yeniden konumlan.
    timers.forEach(clearTimeout);
    timers = [80, 250, 600].map((ms) => setTimeout(() => cur === hit && place(hit.anchor, mx, my), ms));
  }
  function hide() {
    timers.forEach(clearTimeout);
    timers = [];
    cur = null;
    if (box) box.classList.remove("on");
  }

  function onOver(e) {
    if (!INDEX) return;
    if (cur && cur.anchor.contains(e.target)) return; // aynı eşyanın içinde dolaşıyor
    const hit = findItem(e.target);
    if (hit) show(hit, e);
    else if (cur) hide();
  }
  function onOut(e) {
    if (!cur) return;
    const to = e.relatedTarget;
    if (!to || !cur.anchor.contains(to)) {
      // yeni hedef de bir eşyaysa onOver halleder; değilse gizle
      if (!to || !findItem(to)) hide();
    }
  }

  function start(drops, game) {
    buildIndex(drops, game);
    document.addEventListener("mouseover", onOver, true);
    document.addEventListener("mouseout", onOut, true);
    window.addEventListener("scroll", hide, { passive: true, capture: true });
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", hide);
  }

  // Test için: window.__d4trDropsTestData = { drops, game } verilirse dosya yüklenmez.
  const test = window.__d4trDropsTestData;
  if (test && test.drops) {
    start(test.drops, test.game || {});
    window.__d4trDrops = { lookup, fold, findItem };
    return;
  }
  if (typeof chrome === "undefined" || !chrome.runtime || !chrome.runtime.getURL) return;
  const get = (p) => fetch(chrome.runtime.getURL(p)).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  Promise.all([get("data/drops.json"), get("data/game.json")]).then(([drops, game]) => {
    if (drops) start(drops, game || {});
  });
})();
