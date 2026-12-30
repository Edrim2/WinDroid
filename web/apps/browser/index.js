import { icon, escapeHtml } from "../../ui/icons.js";

/** Navegador embutido: abas com iframe, barra de endereços, busca, favoritos e histórico.
 *  Sites abrem embutidos via <iframe sandbox>; os que bloqueiam embutimento
 *  (Google, YouTube, MDN…) mostram o aviso do próprio site — aí entra o botão "abrir fora". */

const SEARCH = "https://www.bing.com/search?q=";
const KEY_HISTORY = "wd.browser.history.v1";
const KEY_BOOKMARKS = "wd.browser.bookmarks.v1";
const QUICK = [
  { name: "Wikipedia", url: "https://pt.wikipedia.org/" },
  { name: "Bing", url: "https://www.bing.com/" },
  { name: "Internet Archive", url: "https://archive.org/" },
  { name: "Example", url: "https://example.com/" }
];

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage indisponível */ }
}

/** Texto da barra → URL. Vazio vira página inicial; sem domínio vira busca. */
function normalize(raw) {
  const input = String(raw || "").trim();
  if (!input) return "";
  if (/^about:blank$/i.test(input)) return "";
  const schemed = input.match(/^([a-z][a-z0-9+.-]*):\/\/(.+)$/i);
  if (schemed) {
    const scheme = schemed[1].toLowerCase();
    return scheme === "http" || scheme === "https" ? input : SEARCH + encodeURIComponent(input);
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(input) && !input.includes("//")) {
    // javascript:, data:, file: etc. — nunca navega; trata como busca.
    if (!/^[\w-]+:\d+(\/|$)/.test(input)) return SEARCH + encodeURIComponent(input);
  }
  const noSpaces = !/\s/.test(input);
  if (noSpaces && (input.includes(".") || input.startsWith("localhost"))) {
    return input.startsWith("localhost") ? `http://${input}` : `https://${input}`;
  }
  return SEARCH + encodeURIComponent(input);
}

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

let seq = 0;

export default {
  id: "browser",
  name: "Navegador",
  icon: "globe",
  minWidth: 520,
  minHeight: 380,

  open(body, ctx) {
    let history = load(KEY_HISTORY, []);
    let bookmarks = load(KEY_BOOKMARKS, []);
    const tabs = [];
    let activeId = null;

    body.innerHTML = `<div class="app-shell bw-shell">
      <div class="bw-tabs" role="tablist" aria-label="Abas"></div>
      <div class="app-bar bw-bar">
        <button class="wd-btn bw-navbtn" data-act="back" title="Voltar" aria-label="Voltar">${icon("arrow-left", 16)}</button>
        <button class="wd-btn bw-navbtn" data-act="fwd" title="Avançar" aria-label="Avançar">${icon("arrow-right", 16)}</button>
        <button class="wd-btn bw-navbtn" data-act="reload" title="Recarregar" aria-label="Recarregar">${icon("refresh", 16)}</button>
        <button class="wd-btn bw-navbtn" data-act="home" title="Página inicial" aria-label="Página inicial">${icon("home", 16)}</button>
        <form class="bw-addr" data-role="addr-form">
          ${icon("lock", 13)}
          <input type="text" data-role="addr" placeholder="Pesquisar ou digitar endereço" aria-label="Endereço ou pesquisa"
            autocomplete="off" autocapitalize="off" spellcheck="false">
        </form>
        <button class="wd-btn bw-navbtn bw-star" data-act="star" title="Favoritar esta página" aria-label="Favoritar">${icon("star", 16)}</button>
        <button class="wd-btn bw-navbtn" data-act="ext" title="Abrir fora do WinDroid" aria-label="Abrir fora">${icon("external", 16)}</button>
      </div>
      <ol class="bw-bookmarks" data-role="bookmarks" aria-label="Favoritos"></ol>
      <div class="bw-progress" aria-hidden="true"><span></span></div>
      <div class="bw-view" data-role="view"></div>
      <div class="app-status bw-status" data-role="status"></div>
    </div>`;

    const tabsEl = body.querySelector(".bw-tabs");
    const viewEl = body.querySelector('[data-role="view"]');
    const addrForm = body.querySelector('[data-role="addr-form"]');
    const addrInput = body.querySelector('[data-role="addr"]');
    const bookmarksEl = body.querySelector('[data-role="bookmarks"]');
    const statusEl = body.querySelector('[data-role="status"]');
    const shellEl = body.querySelector(".bw-shell");
    const btn = (act) => body.querySelector(`[data-act="${act}"]`);

    const tabById = (id) => tabs.find((t) => t.id === id);
    const active = () => tabById(activeId);
    const currentUrl = (tab) => (tab && tab.idx >= 0 ? tab.stack[tab.idx] : "");

    function record(url) {
      if (!/^https?:\/\//i.test(url)) return;
      history = [{ url, t: Date.now() }, ...history.filter((h) => h.url !== url)].slice(0, 50);
      save(KEY_HISTORY, history);
    }

    function renderTabs() {
      tabsEl.innerHTML = tabs.map((t) => `
        <div class="bw-tab wd-interactive ${t.id === activeId ? "active" : ""}" role="tab" data-tab="${t.id}"
          aria-selected="${t.id === activeId}" tabindex="0" title="${escapeHtml(t.title)}">
          ${icon("globe", 13)}<span class="bw-tab-title">${escapeHtml(t.title)}</span>
          <button class="bw-tab-close" data-close="${t.id}" title="Fechar aba" aria-label="Fechar aba">${icon("close", 12)}</button>
        </div>`).join("") +
        `<button class="wd-btn bw-navbtn bw-newtab" data-act="newtab" title="Nova aba" aria-label="Nova aba">${icon("plus", 16)}</button>`;
    }

    function renderBookmarks() {
      bookmarksEl.hidden = !bookmarks.length;
      bookmarksEl.innerHTML = bookmarks.map((b, i) =>
        `<li class="bw-chip"><button class="bw-chip-go" data-bm="${i}" title="${escapeHtml(b.url)}">${escapeHtml(b.title)}</button>` +
        `<button class="bw-chip-x" data-bmx="${i}" title="Remover favorito" aria-label="Remover favorito">${icon("close", 11)}</button></li>`).join("");
    }

    function renderHome(tab) {
      const quick = QUICK.map((q) =>
        `<button class="bw-tile wd-interactive" data-go="${escapeHtml(q.url)}">${icon("globe", 18)}<span>${escapeHtml(q.name)}</span></button>`).join("");
      const recent = history.slice(0, 8).map((h) =>
        `<button class="bw-row wd-interactive" data-go="${escapeHtml(h.url)}">${icon("clock", 14)}<span>${escapeHtml(hostOf(h.url))}</span><small>${escapeHtml(h.url)}</small></button>`).join("");
      tab.homeEl.innerHTML = `
        <div class="bw-home-inner">
          <div class="bw-home-logo">${icon("logo", 44)}<span>WinDroid</span></div>
          <p class="bw-home-sub">Pesquise ou digite um endereço na barra acima.</p>
          <div class="bw-quick">${quick}</div>
          ${recent ? `<div class="bw-list"><h3>Recentes</h3>${recent}</div>` : ""}
        </div>`;
    }

    function createTab(url = "") {
      const id = `bw-${++seq}`;
      const page = document.createElement("div");
      page.className = "bw-page";

      const homeEl = document.createElement("section");
      homeEl.className = "bw-home";
      homeEl.setAttribute("aria-label", "Página inicial");

      const frame = document.createElement("iframe");
      frame.className = "bw-frame";
      frame.title = "Página";
      frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-forms allow-modals allow-downloads");
      frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");

      page.append(homeEl, frame);
      viewEl.appendChild(page);

      const tab = { id, page, homeEl, frame, stack: [""], idx: 0, title: "Nova aba" };
      frame.addEventListener("load", () => onFrameLoad(tab));
      tabs.push(tab);
      renderHome(tab);
      if (url) navigate(tab, url);
      else applyEntry(tab); // marca a página inicial (classe is-home)
      return tab;
    }

    function onFrameLoad(tab) {
      const entry = currentUrl(tab);
      try {
        const loc = tab.frame.contentWindow.location;
        const href = loc.href;
        if (href && href !== "about:blank") {
          if (entry && href !== entry) {
            tab.stack[tab.idx] = href; // clique dentro do site (mesma origem)
            record(href);
          }
          const title = tab.frame.contentWindow.document?.title;
          if (title) tab.title = title.slice(0, 60);
        }
      } catch { /* origem cruzada: mantém endereço/título digitados */ }
      if (tab.id === activeId) {
        shellEl.classList.remove("is-loading");
        syncToolbar(tab);
      }
      renderTabs();
    }

    function applyEntry(tab) {
      const url = currentUrl(tab);
      if (!url) {
        tab.page.classList.add("is-home");
        tab.title = "Nova aba";
        tab.frame.src = "about:blank";
      } else {
        tab.page.classList.remove("is-home");
        tab.title = hostOf(url);
        shellEl.classList.add("is-loading");
        tab.frame.src = url;
      }
      if (tab.id === activeId) syncToolbar(tab);
      renderTabs();
    }

    function navigate(tab, raw) {
      const url = normalize(raw);
      tab.stack = tab.stack.slice(0, tab.idx + 1);
      if (url === tab.stack[tab.idx]) {
        reload(tab);
        return;
      }
      tab.stack.push(url);
      tab.idx = tab.stack.length - 1;
      if (url) record(url);
      applyEntry(tab);
    }

    function reload(tab) {
      const url = currentUrl(tab);
      if (!url) return;
      shellEl.classList.add("is-loading");
      try {
        tab.frame.contentWindow.location.reload();
      } catch {
        tab.frame.src = "about:blank";
        setTimeout(() => { tab.frame.src = url; }, 30);
      }
    }

    function goHome(tab) {
      if (tab.stack[tab.idx] === "") { applyEntry(tab); return; }
      tab.stack.push("");
      tab.idx = tab.stack.length - 1;
      applyEntry(tab);
    }

    function step(tab, delta) {
      const next = tab.idx + delta;
      if (next < 0 || next >= tab.stack.length) return;
      tab.idx = next;
      applyEntry(tab);
    }

    function setActive(id) {
      activeId = id;
      for (const t of tabs) t.page.classList.toggle("active", t.id === id);
      renderTabs();
      syncToolbar(active());
    }

    function closeTab(id) {
      const i = tabs.findIndex((t) => t.id === id);
      if (i < 0) return;
      const [gone] = tabs.splice(i, 1);
      gone.frame.src = "about:blank";
      gone.page.remove();
      if (!tabs.length) {
        setActive(createTab().id);
        return;
      }
      if (activeId === id) setActive(tabs[Math.min(i, tabs.length - 1)].id);
      else renderTabs();
    }

    function syncToolbar(tab) {
      const url = tab ? currentUrl(tab) : "";
      if (document.activeElement !== addrInput) addrInput.value = url;
      btn("back").disabled = !tab || tab.idx <= 0;
      btn("fwd").disabled = !tab || tab.idx >= tab.stack.length - 1;
      const starred = !!url && bookmarks.some((b) => b.url === url);
      btn("star").classList.toggle("is-on", starred);
      btn("star").title = starred ? "Remover dos favoritos" : "Favoritar esta página";
      btn("ext").disabled = !url;
      statusEl.textContent = url
        ? hostOf(url)
        : "Dica: alguns sites não permitem abertura embutida (Google, YouTube). Se a página ficar em branco, use “abrir fora”.";
    }

    async function openExternal(url) {
      if (!url) return;
      try {
        const plugin = ctx?.native?.plugin?.("Browser");
        if (plugin && typeof plugin.open === "function") {
          await plugin.open({ url });
          return;
        }
      } catch { /* cai para window.open */ }
      try {
        const w = window.open(url, "_blank", "noopener");
        if (!w) ctx?.notify?.("Não consegui abrir fora (bloqueador de pop-ups?).", "info");
      } catch {
        ctx?.notify?.("Não consegui abrir fora do WinDroid.", "info");
      }
    }

    tabsEl.addEventListener("click", (e) => {
      const close = e.target.closest("[data-close]");
      if (close) { closeTab(close.dataset.close); return; }
      if (e.target.closest('[data-act="newtab"]')) { setActive(createTab().id); addrInput.focus(); return; }
      const tabEl = e.target.closest("[data-tab]");
      if (tabEl) setActive(tabEl.dataset.tab);
    });
    tabsEl.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const tabEl = e.target.closest("[data-tab]");
      if (tabEl) { e.preventDefault(); setActive(tabEl.dataset.tab); }
    });

    addrForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const tab = active();
      if (tab) navigate(tab, addrInput.value);
    });

    btn("back").addEventListener("click", () => { const t = active(); if (t) step(t, -1); });
    btn("fwd").addEventListener("click", () => { const t = active(); if (t) step(t, 1); });
    btn("reload").addEventListener("click", () => { const t = active(); if (t) reload(t); });
    btn("home").addEventListener("click", () => { const t = active(); if (t) goHome(t); });
    btn("ext").addEventListener("click", () => { openExternal(currentUrl(active())); });
    btn("star").addEventListener("click", () => {
      const url = currentUrl(active());
      if (!url) return;
      const i = bookmarks.findIndex((b) => b.url === url);
      if (i >= 0) bookmarks.splice(i, 1);
      else bookmarks.unshift({ url, title: hostOf(url) });
      save(KEY_BOOKMARKS, bookmarks);
      renderBookmarks();
      syncToolbar(active());
      ctx?.notify?.(i >= 0 ? "Removido dos favoritos." : "Adicionado aos favoritos.", "star", 1400);
    });

    bookmarksEl.addEventListener("click", (e) => {
      const go = e.target.closest("[data-bm]");
      const rm = e.target.closest("[data-bmx]");
      if (rm) {
        bookmarks.splice(Number(rm.dataset.bmx), 1);
        save(KEY_BOOKMARKS, bookmarks);
        renderBookmarks();
        syncToolbar(active());
        return;
      }
      if (go && bookmarks[Number(go.dataset.bm)]) navigate(active(), bookmarks[Number(go.dataset.bm)].url);
    });

    viewEl.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]");
      if (go) navigate(active(), go.dataset.go);
    });

    shellEl.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
        e.preventDefault();
        addrInput.focus();
        addrInput.select();
      }
    });

    renderBookmarks();
    setActive(createTab().id);

    return {
      close() {
        for (const t of tabs) { try { t.frame.src = "about:blank"; } catch { /* ignore */ } }
      }
    };
  },

  close() {}
};
