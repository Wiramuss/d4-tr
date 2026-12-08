// Replaces the English text on d4builds.gg and mobalytics.gg/diablo-4 and keeps up with React re-renders.
(async () => {
  // Mobalytics covers many games and switches between them without a reload.
  const active = () => location.hostname !== "mobalytics.gg" || location.pathname.startsWith("/diablo-4");
  const load = async (f) => (await fetch(chrome.runtime.getURL(f))).json();
  const [game, manual] = await Promise.all([load("data/game.json"), load("data/manual.json")]);
  const { translate } = D4TR.createTranslator(game, manual);

  const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "NOSCRIPT", "svg", "CODE", "PRE"]);
  const ATTRS = ["title", "placeholder", "aria-label", "alt"];
  // Anything else (inline, inline-block, contents...) can sit in the middle of one sentence.
  const BLOCK = /^(block|flex|grid|list-item|table|table-row|table-cell|table-caption|flow-root)$/;

  const source = new WeakMap(); // text node -> the English text the page gave it
  const written = new WeakMap(); // text node -> the value we wrote
  const attrSource = new WeakMap(); // element -> {attr: [english, written]}

  /** The page's own (English) text of a node, even after we replaced it. */
  const ours = (node) => written.has(node) && written.get(node) === node.nodeValue;
  const english = (node) => (ours(node) ? source.get(node) : node.nodeValue);

  function write(node, value) {
    if (!ours(node)) source.set(node, node.nodeValue);
    if (node.nodeValue !== value) node.nodeValue = value; // React keeps a reference to this node, so only its value changes
    written.set(node, value);
  }

  function textNode(node) {
    const text = english(node);
    const out = translate(text);
    if (out === null) {
      if (ours(node) && node.nodeValue !== text) write(node, text); // was blanked by a sentence that no longer matches
      return;
    }
    const [, lead, , tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
    write(node, lead + out + tail);
  }

  const isBlock = (el) => BLOCK.test(getComputedStyle(el).display);

  function textNodes(el) {
    const out = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) out.push(n);
    return out;
  }

  /**
   * One sentence spread over several inline elements (coloured words, numbers, links, icons):
   * translate it as a whole, write it into the first text node and blank the others.
   */
  function sentence(el) {
    const nodes = textNodes(el).filter((n) => english(n).trim());
    if (nodes.length < 2) return false;
    const text = nodes.map(english).join("");
    if (text.length > 1500 || !/[A-Za-z]{2}/.test(text)) return false;
    for (const child of el.querySelectorAll("*")) if (SKIP.has(child.tagName) || isBlock(child)) return false;
    const out = translate(text);
    if (out === null) return false;
    const [, lead, , tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
    nodes.forEach((n, i) => write(n, i === 0 ? lead + out + tail : ""));
    return true;
  }

  function attributes(el) {
    for (const a of ATTRS) {
      const value = el.getAttribute(a);
      if (!value) continue;
      const seen = attrSource.get(el) || {};
      const [orig, mine] = seen[a] || [];
      const text = value === mine ? orig : value;
      const out = translate(text);
      if (out === null) continue;
      seen[a] = [text, out];
      attrSource.set(el, seen);
      if (value !== out) el.setAttribute(a, out);
    }
  }

  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.parentElement && !SKIP.has(node.parentElement.tagName)) textNode(node);
      return;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      attributes(node); // also the placeholder of an INPUT
      if (SKIP.has(node.tagName)) return;
      if (node.shadowRoot) watch(node.shadowRoot);
      if (node.childElementCount && sentence(node)) return;
    } else if (node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
    for (const child of [...node.childNodes]) walk(child);
  }

  /** The nearest block that holds the whole sentence a changed node belongs to. */
  function container(node) {
    let el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    while (el && el.parentElement && el !== document.body && !isBlock(el)) el = el.parentElement;
    return el;
  }

  let pending = new Set();
  let scheduled = false;
  function flush() {
    scheduled = false;
    const work = [...pending];
    pending = new Set();
    if (!active()) return;
    // skip blocks that sit inside another queued block: walking the outer one covers them
    for (const el of work) if (el.isConnected && !work.some((o) => o !== el && o.contains(el))) walk(el);
  }
  function queue(node) {
    const el = container(node);
    if (!el) return;
    pending.add(el);
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(flush);
      setTimeout(flush, 200); // rAF does not run in background tabs
    }
  }

  const watched = new WeakSet();
  function watch(root) {
    if (watched.has(root)) return;
    watched.add(root);
    if (active()) walk(root);
    new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") {
          if (!ours(m.target)) queue(m.target);
        } else if (m.type === "attributes") {
          const seen = attrSource.get(m.target);
          const mine = seen && seen[m.attributeName] && seen[m.attributeName][1];
          if (active() && m.target.getAttribute(m.attributeName) !== mine) attributes(m.target);
        } else {
          m.addedNodes.forEach(queue);
          if (m.removedNodes.length) queue(m.target);
        }
      }
    }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function title() {
    if (!active()) return;
    const out = translate(document.title);
    if (out !== null && out !== document.title) document.title = out;
  }

  watch(document.body);
  title();
  new MutationObserver(title).observe(document.head, { childList: true, subtree: true, characterData: true });
})();
