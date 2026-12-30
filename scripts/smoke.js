/* Smoke test: roda o sistema de verdade (módulos ES reais) dentro do jsdom e
   prova que a tela de boot aparece. Também exercita o caminho de fallback do
   armazenamento (sem IndexedDB), como no WebView problemático.
   Run: node scripts/smoke.js */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../web");
const html = fs.readFileSync(path.join(webDir, "index.html"), "utf8");

const dom = new JSDOM(html, {
  url: "http://localhost/web/",
  pretendToBeVisual: true,
  runScripts: "dangerously",
});
const { window } = dom;

// Globais que os módulos usam sem prefixo (como em qualquer navegador).
for (const key of [
  "window", "document", "navigator", "location", "localStorage", "sessionStorage",
  "HTMLElement", "Element", "Node", "Event", "CustomEvent", "KeyboardEvent",
  "MouseEvent", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame",
  "matchMedia", "indexedDB", "crypto", "Date", "Math", "JSON",
]) {
  if (key in window && globalThis[key] === undefined) {
    try {
      Object.defineProperty(globalThis, key, { value: window[key], configurable: true, writable: true });
    } catch { /* ignora */ }
  }
}
// jsdom não tem: polyfills mínimos que todo WebView real tem.
window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
globalThis.matchMedia = window.matchMedia;
window.navigator.vibrate = () => true;
window.HTMLElement.prototype.scrollIntoView = function () {};
Object.defineProperty(globalThis, "indexedDB", { value: undefined, configurable: true, writable: true });

const errors = [];
const problems = [];
window.addEventListener("error", (e) => problems.push(`window.onerror: ${e.message}`));
window.addEventListener("unhandledrejection", (e) => problems.push(`unhandledrejection: ${e.reason}`));
const origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(" ")); origError(...a); };
const origWarn = console.warn;
console.warn = (...a) => {
  const msg = a.map(String).join(" ");
  // Aviso esperado do teste: forçamos a indisponibilidade do IndexedDB.
  if (!msg.includes("IndexedDB indisponível")) errors.push("[warn] " + msg);
  origWarn(...a);
};

try {
  await import(path.join(webDir, "core/main.js"));
} catch (err) {
  problems.push(`main.js lançou: ${err && err.stack ? err.stack : err}`);
}

await new Promise((r) => setTimeout(r, 600));

const doc = window.document;
const overlay = doc.querySelector(".wd-overlay");
const diag = doc.querySelector("#wd-diag");
const checks = [
  ["módulo principal executou", window.__WD_BOOTED__ === true],
  ["camada de boot montada", !!overlay],
  ["logo do boot visível", !!overlay && overlay.querySelector(".wd-boot-logo") !== null],
  ["desktop montado no DOM", !!doc.querySelector("#wd-desktop")],
  ["taskbar montada no DOM", !!doc.querySelector("#wd-taskbar")],
  ["sem painel de diagnóstico de erro", !diag],
  ["sem erros de console", errors.length === 0],
  ["sem erros de janela", problems.length === 0],
];

// Boot (1750 ms) → tela de bloqueio.
await new Promise((r) => setTimeout(r, 1700));
const lock = doc.querySelector(".wd-lock");
checks.push(["boot levou à tela de bloqueio", !!lock]);
checks.push(["relógio do bloqueio presente", !!lock && !!lock.querySelector(".wd-lock-clock")]);

// Bloqueio → login → desktop (fluxo destravamento real).
lock?.querySelector('[data-act="login"]')?.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const login = doc.querySelector(".wd-login");
checks.push(["login abriu a partir do bloqueio", !!login]);
if (login) {
  login.querySelector("form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
}
await new Promise((r) => setTimeout(r, 100));
checks.push(["destravou: overlays removidos", !doc.querySelector(".wd-overlay")]);
checks.push(["destravou: ícones no desktop", (doc.querySelector("#wd-desktop")?.children.length ?? 0) > 0]);

// --- Navegador embutido: abre o app e exercita a navegação com abas. ---
try {
  const browserMod = (await import(new URL("../web/apps/browser/index.js", import.meta.url).href)).default;
  const host = doc.createElement("div");
  doc.body.appendChild(host);
  let openedUrl = "";
  window.open = (u) => { openedUrl = u; return {}; };
  const inst = await browserMod.open(host, {
    native: { isAndroid: false, plugin: () => null },
    notify() {}
  });
  const click = (q) => host.querySelector(q)?.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  const submitAddr = (v) => {
    host.querySelector('[data-role="addr"]').value = v;
    host.querySelector('[data-role="addr-form"]').dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
  };
  const frameSrc = () => host.querySelector(".bw-page.active .bw-frame")?.getAttribute("src") || "";
  const homeShown = () => host.querySelector(".bw-page.active")?.classList.contains("is-home") === true;

  checks.push(["navegador: 1 aba na página inicial", host.querySelectorAll(".bw-tab").length === 1 && homeShown()]);

  submitAddr("pt.wikipedia.org");
  checks.push(["navegador: domínio virou https://", frameSrc().startsWith("https://pt.wikipedia.org")]);

  submitAddr("vulcoes mais altos");
  checks.push(["navegador: texto virou busca", frameSrc().startsWith("https://www.bing.com/search?q=")]);

  click('[data-act="back"]');
  checks.push(["navegador: voltar restaura a URL anterior", frameSrc().startsWith("https://pt.wikipedia.org")]);
  click('[data-act="fwd"]');
  checks.push(["navegador: avançar retorna à busca", frameSrc().startsWith("https://www.bing.com/search?q=")]);

  click('[data-act="newtab"]');
  checks.push(["navegador: nova aba abre na inicial", host.querySelectorAll(".bw-tab").length === 2 && homeShown()]);
  click('[data-act="home"]');
  checks.push(["navegador: botão início volta à inicial", homeShown()]);
  host.querySelectorAll(".bw-tab")[0]?.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  checks.push(["navegador: trocar de aba preserva a página", frameSrc().startsWith("https://www.bing.com/search?q=")]);

  click('[data-act="star"]');
  const bms = JSON.parse(window.localStorage.getItem("wd.browser.bookmarks.v1") || "[]");
  checks.push(["navegador: estrela favorita a página", bms.some((b) => b.url.startsWith("https://www.bing.com/search")) && !!host.querySelector(".bw-chip")]);

  click('[data-act="ext"]');
  checks.push(["navegador: abrir fora chama window.open", openedUrl.startsWith("https://www.bing.com/search")]);
  inst?.close?.();
} catch (err) {
  checks.push([`navegador: exceção (${err && err.message ? err.message : err})`, false]);
}

console.log("\n=== smoke: boot em jsdom (sem IndexedDB) ===");
let fails = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? "OK  " : "FALHA"} ${name}`);
  if (!ok) fails++;
}
if (fails) {
  console.log("\nproblemas:", problems);
  console.log("erros de console:", errors.slice(0, 12));
}
process.exit(fails ? 1 : 0);
