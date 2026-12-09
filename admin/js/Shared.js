// Code used by BOTH roles: helpers, report/center cards, dashboard widgets (stat cards, donut,
// bar chart), address lookup, status actions and realtime.
import { sb } from "./api.js";

// ---------- helpers ----------
export const $ = (selector) => document.querySelector(selector);

export const LEVEL = ["", "Ankle", "Knee", "Waist", "Chest / Neck", "Head / Submerged"];
export const LEVEL_COLORS = ["", "#38bdf8", "#2dd4bf", "#fbbf24", "#fb923c", "#ef4444"];

const PH_TZ = "Asia/Manila";

export const fmtDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-PH", {
        timeZone: PH_TZ,
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    : "";

export const fmtTime = (value) =>
  value
    ? new Date(value).toLocaleTimeString("en-PH", {
        timeZone: PH_TZ,
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    : "";

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ESCAPES[c]);

export const coords = (r) => `${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}`;
export const num = (n) => Number(n || 0).toLocaleString();
export const total = (list, key) => list.reduce((n, x) => n + (x[key] || 0), 0);
export const pct = (part, whole) => (whole ? Math.min(100, Math.round((part / whole) * 100)) : 0);

// true while the admin is typing in a box inside `el` (so a live refresh must not wipe it)
export function isEditing(el) {
  const a = document.activeElement;
  return !!a && el.contains(a) && ["INPUT", "SELECT", "TEXTAREA"].includes(a.tagName);
}

// Adds a <link> for a role's stylesheet and resolves once it has loaded (or failed), so the
// screen never flashes unstyled. The caller removes the returned element on stop().
export function loadStylesheet(href) {
  return new Promise((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = link.onerror = () => resolve(link);
    document.head.append(link);
  });
}

// TODO: use a louder alarm sound file
function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // audio blocked until the user interacts with the page; ignore
  }
}

function notifyCitizenSafe(row) {
  beep();
  const label = row?.code || row?.client_id || row?.id || "SOS";
  const who = row?.name ? ` (${row.name})` : "";
  const msg = `${label}${who}: User clicked "I Have Been Rescued" — click Rescued to confirm.`;

  let banner = document.getElementById("lk-safe-toast");
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "lk-safe-toast";
    banner.style.cssText =
      "position:fixed;right:18px;bottom:18px;z-index:9999;max-width:420px;padding:12px 15px;border-radius:10px;background:#0f291e;color:#bbf7d0;border:1px solid #22c55e;font-size:13px;font-weight:700;box-shadow:0 10px 26px rgba(0,0,0,.38);";
    document.body.append(banner);
  }
  banner.textContent = msg;
  clearTimeout(banner._t);
  banner._t = setTimeout(() => banner.remove(), 6500);
}

// ---------- address lookup ----------
// An address is saved on the report (reports.address) so it is only looked up once.
const addrCache = new Map(); // report id -> address text found in this session
const addrFailed = new Map(); // report id -> time of the last failed lookup
const addrPending = new Set(); // report ids being looked up right now
let geoChain = Promise.resolve();

const RETRY_AFTER_MS = 5 * 60 * 1000;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function formatAddress(place) {
  const a = place.address || {};
  const road = a.road || a.pedestrian || a.path || a.residential || a.footway || "";
  const brgy = a.suburb || a.village || a.neighbourhood || a.quarter || a.hamlet || "";
  const city = a.city || a.town || a.municipality || a.county || "";
  const parts = [
    road,
    brgy && `Brgy. ${brgy.replace(/^(brgy\.?|barangay)\s+/i, "")}`,
    city,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : place.display_name || "";
}

async function lookupAddress(r) {
  const url =
    "https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18" +
    `&accept-language=en&lat=${r.lat}&lon=${r.lng}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("lookup failed");
  const text = formatAddress(await res.json());
  if (!text) throw new Error("no address");
  return text;
}

export function addrLabel(r) {
  const known = r.address || addrCache.get(r.id);
  if (known) return known;
  const failedAt = addrFailed.get(r.id);
  if (failedAt && Date.now() - failedAt < RETRY_AFTER_MS) return "Address not found. Use the map link.";
  return "Looking up address...";
}

function setAddrText(id, text) {
  const el = document.getElementById(`ad${id}`);
  if (el) el.textContent = text;
}

// Looks up every report that has no address yet, one per second, and saves each result.
export function fillAddresses(reports) {
  for (const r of reports) {
    if (r.address || addrPending.has(r.id)) continue;
    const failedAt = addrFailed.get(r.id);
    if (failedAt && Date.now() - failedAt < RETRY_AFTER_MS) continue;

    addrPending.add(r.id);
    geoChain = geoChain.then(async () => {
      try {
        const text = await lookupAddress(r);
        addrCache.set(r.id, text);
        setAddrText(r.id, text);
        await sb.from("reports").update({ address: text }).eq("id", r.id);
      } catch {
        addrFailed.set(r.id, Date.now());
        setAddrText(r.id, "Address not found. Use the map link.");
      } finally {
        addrPending.delete(r.id);
        await pause(1100);
      }
    });
  }
}

// ---------- data ----------
export async function fetchOpenReports({ barangayId = null } = {}) {
  let q = sb.from("reports").select("*, barangays(name)").neq("status", "done");
  if (barangayId) q = q.eq("barangay_id", barangayId);
  const { data, error } = await q;
  return error ? null : data;
}

export async function fetchShelters({ barangayId = null } = {}) {
  let q = sb.from("shelters").select("*, barangays(name)").order("name");
  if (barangayId) q = q.eq("barangay_id", barangayId);
  const { data, error } = await q;
  return error ? null : data;
}

// ---------- report cards ----------
// Vulnerable first, then highest water level, then oldest first.
export const byPriority = (a, b) =>
  (b.vul.length > 0) - (a.vul.length > 0) ||
  b.level - a.level ||
  a.created_at.localeCompare(b.created_at);

// options.mapLink: show a "Show on map" link to the live map page (super admin only)
export function reportCard(r, { mapLink = false } = {}) {
  const time = fmtTime(r.created_at);
  const head = r.head ? ` · ${esc(r.head)} people` : "";
  const vulnerable = r.vul.map((v) => `<span class="tag v">${esc(v)}</span>`).join("");
  const mapUrl = `https://www.google.com/maps?q=${r.lat},${r.lng}`;
  const safeBadge =
    r.citizen_safe_at && r.status !== "done"
      ? `<p style="margin:8px 0;padding:7px 10px;border-radius:8px;background:rgba(34,197,94,0.14);border:1px solid #22c55e;color:#4ade80;font-weight:700;">
           ✓ Citizen clicked "I Have Been Rescued"${r.citizen_safe_at ? ` (${esc(fmtTime(r.citizen_safe_at))})` : ""} — click Rescued to confirm
         </p>`
      : "";
  const ackButton =
    r.status === "new"
      ? `<button type="button" class="btn ack-btn" data-id="${r.id}" data-s="ack">
         Acknowledge
       </button>`
      : `<button type="button" class="btn ack-btn is-acknowledged" disabled>
         ✓ Acknowledged
       </button>`;

  return `
    <div class="card rc${r.vul.length ? " is-vul" : ""}" id="rc${r.id}">
      <div class="row">
        <b>${esc(r.code)}</b>
        <span class="tag ${r.level >= 4 ? "v" : ""}">${LEVEL[r.level]}</span>
      </div>
      <p>${esc(r.barangays?.name)} · ${esc(time)}${head}</p>
      <p style="color:var(--tx)"><b>Address:</b> <span id="ad${r.id}">${esc(addrLabel(r))}</span></p>
      ${vulnerable}
      <p>${esc(r.name)} ${esc(r.phone)} ${esc(r.descr)}</p>
      ${safeBadge}
      <p>${mapLink ? `<a href="#/map?focus=${r.id}">Show on map</a> · ` : ""}<a target="_blank" rel="noopener" href="${mapUrl}">Open in Google Maps</a> · ${coords(r)}</p>
      <div class="acts">
        ${ackButton}
        <button class="btn" data-id="${r.id}" data-s="done">Rescued</button>
      </div>
    </div>`;
}

export const renderList = (reports, options) =>
  reports.map((r) => reportCard(r, options)).join("") || '<p class="empty">No reports.</p>';

// The two queues side by side: Vulnerable and Normal
export function queuesHtml(list, options) {
  const sorted = [...list].sort(byPriority);
  const vul = sorted.filter((r) => r.vul.length);
  const normal = sorted.filter((r) => !r.vul.length);
  return `
    <div class="grid">
      <div><h3>Vulnerable queue <span class="count">${vul.length}</span></h3>${renderList(vul, options)}</div>
      <div><h3>Normal queue <span class="count">${normal.length}</span></h3>${renderList(normal, options)}</div>
    </div>`;
}

// One compact line for "most urgent" lists on the overview pages
export function miniRow(r) {
  const tags = r.vul.map((v) => `<span class="tag v">${esc(v)}</span>`).join("");
  return `
    <div class="mini">
      <div><b>${esc(r.code)}</b> <span class="tag ${r.level >= 4 ? "v" : ""}">${LEVEL[r.level]}</span>${tags}</div>
      <small>${esc(r.barangays?.name ?? "")} · ${esc(fmtTime(r.created_at))}</small>
    </div>`;
}

// ---------- evacuation center cards ----------
export function shelterCard(s, { canEdit = false, canDelete = false, showWhere = false } = {}) {
  const where = showWhere
    ? `<p style="margin:0;font-size:13px">${esc(s.barangays?.name)}${canEdit ? "" : " · view only"}</p>`
    : "";
  const right = canEdit
    ? `<div class="sh-ctl">
        <span class="sh-label">Occupied</span>
        <input type="number" min="0" max="${s.capacity}" value="${s.occupied}" id="oc${s.id}" aria-label="Occupied at ${esc(s.name)}">
        <span class="sh-of">of ${s.capacity}</span>
        <button class="btn sec sh-btn" data-shelter="${s.id}">Update</button>
        ${canDelete ? `<button class="btn danger sh-btn" data-del="${s.id}" data-name="${esc(s.name)}">Remove</button>` : ""}
      </div>`
    : `<div class="sh-ctl sh-ro">
        <span class="sh-label">Occupied</span>
        <span class="sh-val">${s.occupied}</span>
        <span class="sh-of">of ${s.capacity}</span>
        <span class="sh-gap"></span>
      </div>`;
  return `
    <div class="card row sh">
      <div class="sh-info"><b>${esc(s.name)}</b>${where}</div>
      ${right}
    </div>`;
}

// ---------- dashboard widgets ----------
export function statCard({ icon, tone = "blue", value, label, note = "", href = "" }) {
  const inner = `
      <div class="ico">${icon}</div>
      <div><b>${esc(value)}</b><span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ""}</div>`;
  return href
    ? `<a class="card stat is-link tone-${tone}" href="${esc(href)}">${inner}</a>`
    : `<div class="card stat tone-${tone}">${inner}</div>`;
}

// parts: [{ label, value, color }]. Drawn with a CSS conic-gradient, no chart library.
export function donut(parts, { center = "", caption = "" } = {}) {
  const sum = total(parts, "value");
  let run = 0;
  const stops = sum
    ? parts
        .map((p) => {
          const from = (run / sum) * 100;
          run += p.value;
          return `${p.color} ${from}% ${(run / sum) * 100}%`;
        })
        .join(", ")
    : "var(--bd) 0% 100%";
  const legend = parts
    .map((p) => `<li><i style="background:${p.color}"></i>${esc(p.label)}<b>${num(p.value)}</b></li>`)
    .join("");
  return `
    <div class="donut-wrap">
      <div class="donut" style="background:conic-gradient(${stops})">
        <div class="mid"><b>${esc(center)}</b><span>${esc(caption)}</span></div>
      </div>
      <ul class="legend">${legend}</ul>
    </div>`;
}

// items: [{ label, value, color }]
export function barChart(items) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return `
    <div class="bars">
      ${items
        .map(
          (i) => `
        <div class="col">
          <em>${num(i.value)}</em>
          <div class="track"><i style="height:${Math.round((i.value / max) * 100)}%;background:${i.color}"></i></div>
          <span>${esc(i.label)}</span>
        </div>`,
        )
        .join("")}
    </div>`;
}

// Reports per water level, ready for barChart()
export const levelBars = (counts) =>
  counts.map((value, i) => ({ label: LEVEL[i + 1], value, color: LEVEL_COLORS[i + 1] }));

// ---------- "only" filter on the Reports pages (#/reports?only=vul|new|ack) ----------
export const ONLY = { vul: "With vulnerable people", new: "Not yet acknowledged", ack: "Acknowledged" };

export function applyOnly(list, only) {
  if (only === "vul") return list.filter((r) => r.vul.length);
  if (only === "new") return list.filter((r) => r.status === "new");
  if (only === "ack") return list.filter((r) => r.status === "ack");
  return list;
}

export const onlyNote = (only, barangayId = null) =>
  ONLY[only]
    ? `<div class="filter-note"><span>Showing: <b>${esc(ONLY[only])}</b></span>
         <a href="#/reports${barangayId ? `?b=${barangayId}` : ""}">Show all reports</a></div>`
    : "";

// ---------- actions both roles have ----------
async function setReportStatus(id, status) {
  const { error } = await sb.from("reports").update({ status }).eq("id", id);
  if (error) throw error;
}

// Validates and saves the new occupied occupant count for a shelter.
async function updateShelter(id) {
  const input = $(`#oc${id}`);
  if (!input) return;

  const maxCap = Number(input.max);
  const nextOccupied = Number(input.value);

  if (!Number.isInteger(nextOccupied) || nextOccupied < 0) {
    throw new Error("Occupied count must be a whole number of 0 or higher.");
  }
  if (Number.isFinite(maxCap) && maxCap > 0 && nextOccupied > maxCap) {
    throw new Error(`Occupied cannot exceed capacity (${maxCap}).`);
  }

  const { error } = await sb
    .from("shelters")
    .update({ occupied: nextOccupied })
    .eq("id", id);

  if (error) throw error;
}

// Handles the Acknowledge / Rescued / Update buttons, then calls reload().
// Pass an AbortSignal so the listener is removed when the page is closed.
export function bindActions(reload, signal) {
  document.addEventListener(
    "click",
    async (e) => {
      const reportBtn = e.target.closest("[data-id]");
      if (reportBtn) {
        try {
          await setReportStatus(reportBtn.dataset.id, reportBtn.dataset.s);
          return reload();
        } catch (err) {
          alert(err.message || "Could not update report status.");
        }
      }

      const shelterBtn = e.target.closest("[data-shelter]");
      if (shelterBtn) {
        const shelterId = shelterBtn.dataset.shelter;
        const input = $(`#oc${shelterId}`);
        shelterBtn.disabled = true;
        try {
          await updateShelter(shelterId);
          // Blur input so load() immediately refreshes with the saved value from Supabase
          if (input) input.blur();
          return reload();
        } catch (err) {
          alert(err.message || "Could not update shelter occupants.");
        } finally {
          shelterBtn.disabled = false;
        }
      }
    },
    { signal },
  );
}

// ---------- realtime ----------
// Calls reload() on new/changed reports (beeps on new ones) and every 30 s in case realtime drops.
// Returns a function that stops everything.
export function watch(reload) {
  const seenSafe = new Set();

  const channel = sb
    .channel("reports")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "reports" }, () => {
      beep();
      reload();
    })
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "reports" }, (payload) => {
      const next = payload?.new;
      if (next?.citizen_safe_at && next?.status !== "done") {
        const key = `${next.id}:${next.citizen_safe_at}`;
        if (!seenSafe.has(key)) {
          seenSafe.add(key);
          notifyCitizenSafe(next);
        }
      }
      reload();
    })
    .subscribe();
  const timer = setInterval(reload, 30000);

  return () => {
    sb.removeChannel(channel);
    clearInterval(timer);
  };
}