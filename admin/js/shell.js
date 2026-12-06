// The dashboard frame: sidebar, top bar and the page area, plus a tiny hash router.
// Both roles use this SAME frame; what differs is the menu and the pages each role passes in.

import { $, esc, watch } from "./shared.js";

const THEME_KEY = "lk-theme";

const APP_LOGO_SVG = `
  <span class="logo app-icon-badge" aria-label="Ligtas Kababayan" style="display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:11px;overflow:hidden;flex:0 0 auto;background:#0b46b0;">
    <svg viewBox="0 0 64 64" width="40" height="40" style="display:block;width:100%;height:100%;">
      <rect width="64" height="64" fill="#0b46b0"/>
      <polygon points="13,10 15,15 20,15 16,18 17,23 13,20 9,23 10,18 6,15 11,15" fill="#ffd41d"/>
      <polygon points="51,10 53,15 58,15 54,18 55,23 51,20 47,23 48,18 44,15 49,15" fill="#ffd41d"/>
      <polygon points="32,45 34,50 39,50 35,53 36,58 32,55 28,58 29,53 25,50 30,50" fill="#ffd41d"/>
      <circle cx="32" cy="31" r="19" fill="#ffffff" stroke="#082d73" stroke-width="2"/>
      <path d="M26,12.9 A19,19 0 0,1 38,12.9 L35.5,20.2 A11,11 0 0,0 28.5,20.2 Z" fill="#c81e2b"/>
      <path d="M49.8,25.1 A19,19 0 0,1 49.8,36.9 L42.5,34.5 A11,11 0 0,0 42.5,27.5 Z" fill="#c81e2b"/>
      <path d="M38,49.1 A19,19 0 0,1 26,49.1 L28.5,41.8 A11,11 0 0,0 35.5,41.8 Z" fill="#c81e2b"/>
      <path d="M14.2,36.9 A19,19 0 0,1 14.2,25.1 L21.5,27.5 A11,11 0 0,0 21.5,34.5 Z" fill="#c81e2b"/>
      <circle cx="32" cy="31" r="11" fill="#0b46b0" stroke="#082d73" stroke-width="2"/>
      <path d="M32,22.5 C28.2,22.5 25.5,25.2 25.5,28.8 C25.5,33.5 32,40.5 32,40.5 C32,40.5 38.5,33.5 38.5,28.8 C38.5,25.2 35.8,22.5 32,22.5 Z" fill="#ffd41d"/>
      <circle cx="32" cy="28.5" r="2.2" fill="#0b46b0"/>
      <line x1="32" y1="24.3" x2="32" y2="25.7" stroke="#0b46b0" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="32" y1="31.3" x2="32" y2="32.7" stroke="#0b46b0" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="27.8" y1="28.5" x2="29.2" y2="28.5" stroke="#0b46b0" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="34.8" y1="28.5" x2="36.2" y2="28.5" stroke="#0b46b0" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="29" y1="25.5" x2="30" y2="26.5" stroke="#0b46b0" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="34" y1="30.5" x2="35" y2="31.5" stroke="#0b46b0" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="35" y1="25.5" x2="34" y2="26.5" stroke="#0b46b0" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="30" y1="30.5" x2="29" y2="31.5" stroke="#0b46b0" stroke-width="1.3" stroke-linecap="round"/>
    </svg>
  </span>
`.trim();

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // private mode: the choice just is not remembered
  }
}

export async function startShell({ role, roleLabel, scope, person, menu, pages, signOut }) {
  const root = $("#app");
  const defaultPath = menu[0].items[0].path;
  const abort = new AbortController();
  let navId = 0; // so a slow page cannot appear after the admin already moved on
  let shownHash = null;
  let page = null; // { refresh?, stop? } of the page on screen

  const nav = menu
    .map(
      (section) =>
        `<div class="nav-title">${esc(section.title)}</div>` +
        section.items
          .map(
            (i) =>
              `<a class="nav-item" href="#/${i.path}" data-path="${i.path}"><span class="ico">${i.icon}</span>${esc(i.label)}</a>`,
          )
          .join(""),
    )
    .join("");

  root.innerHTML = `
    <div class="shell" data-role="${role}">
      <aside class="side">
        <div class="brand">
          ${APP_LOGO_SVG}
          <div><b>Ligtas Kababayan</b><small>Flood emergency system</small></div>
        </div>
        <div class="role-chip"><span>${esc(roleLabel)}</span><b>${esc(scope)}</b></div>
        <nav class="nav">${nav}</nav>
        <div class="side-foot"><b>${esc(person)}</b>Signed in</div>
      </aside>
      <div class="scrim"></div>
      <div class="content">
        <header class="top">
          <button class="icon-btn" id="menu-btn" aria-label="Menu">☰</button>
          <div class="crumb"><h1 id="page-title"></h1><span>${esc(roleLabel)} · ${esc(scope)}</span></div>
          <div class="top-actions">
            <span class="live"><i></i>Live</span>
            <button class="icon-btn" id="theme-btn" aria-label="Light or dark">◐</button>
            <button class="btn sm" id="out-btn">Sign out</button>
          </div>
        </header>
        <main class="page" id="page"></main>
      </div>
    </div>`;

  const shell = root.querySelector(".shell");
  const isPhone = () => matchMedia("(max-width: 900px)").matches;
  $("#menu-btn").onclick = () => shell.classList.toggle(isPhone() ? "side-open" : "side-closed");
  root.querySelector(".scrim").onclick = () => shell.classList.remove("side-open");
  $("#theme-btn").onclick = toggleTheme;
  $("#out-btn").onclick = signOut;

  async function go() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [path, query = ""] = raw.split("?");
    const known = Boolean(pages[path]);
    const key = known ? path : defaultPath;

    if (!known) history.replaceState(null, "", `#/${key}`);
    const hash = known ? raw : key;
    if (hash === shownHash) return;
    shownHash = hash;

    const mine = ++navId;
    await page?.stop?.();
    page = null;
    if (mine !== navId) return;

    for (const a of root.querySelectorAll(".nav-item")) a.classList.toggle("on", a.dataset.path === key);
    $("#page-title").textContent = pages[key].title;
    shell.classList.remove("side-open");
    window.scrollTo(0, 0);

    // every page gets a fresh element, so a stale page can never draw into the new one
    const el = document.createElement("div");
    $("#page").replaceChildren(el);
    const mounted = await pages[key].mount(el, new URLSearchParams(known ? query : ""));
    if (mine !== navId) {
      await mounted?.stop?.();
      return;
    }
    page = mounted || {};
  }

  window.addEventListener("hashchange", go, { signal: abort.signal });
  const stopLive = watch(() => page?.refresh?.()); // one live connection for whichever page is open

  await go();

  return {
    async stop() {
      abort.abort();
      navId++;
      stopLive();
      await page?.stop?.();
      page = null;
      root.innerHTML = "";
    },
  };
}