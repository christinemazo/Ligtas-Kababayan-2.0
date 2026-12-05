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
// Open reports (everything not yet "done"). barangayId = null means every barangay the account can see.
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
  const ackButton =
    r.status === "new"
      ? `<button type="button" class="btn ack-btn" data-id="${r.id}" data-s="ack">
         Acknowledge
       </button>`
      : `<button type="button" class="btn ack-btn is-acknowledged" disabled>
         ✓ Acknowledged
       </button>`;

  return `
    <div class="card" id="rc${r.id}">
      <div class="row">
        <b>${esc(r.code)}</b>
        <span class="tag ${r.level >= 4 ? "v" : ""}">${LEVEL[r.level]}</span>
      </div>
      <p>${esc(r.barangays?.name)} · ${esc(time)}${head}</p>
      <p style="color:var(--tx)"><b>Address:</b> <span id="ad${r.id}">${esc(addrLabel(r))}</span></p>
      ${vulnerable}
      <p>${esc(r.name)} ${esc(r.phone)} ${esc(r.descr)}</p>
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
// options.canEdit:   show the occupancy input + Update button
// options.showWhere: show the barangay name under the center name
export function shelterCard(s, { canEdit = false, showWhere = false } = {}) {
  const where = showWhere
    ? `<p style="margin:0;font-size:13px">${esc(s.barangays?.name)}${canEdit ? "" : " · view only"}</p>`
    : "";
  const right = canEdit
    ? `<span>
        Occupied
        <input type="number" min="0" max="${s.capacity}" value="${s.occupied}" id="oc${s.id}">
        of ${s.capacity}
        <button class="btn sec" style="width:auto;padding:8px 12px" data-shelter="${s.id}">Update</button>
      </span>`
    : `<span>Occupied <b>${s.occupied}</b> of ${s.capacity}</span>`;
  return `
    <div class="card row sh">
      <div><b>${esc(s.name)}</b>${where}</div>
      ${right}
    </div>`;
}

// ---------- dashboard widgets ----------
// icon: an emoji. tone: blue | red | amber | green | purple
export function statCard({ icon, tone = "blue", value, label, note = "" }) {
  return `
    <div class="card stat tone-${tone}">
      <div class="ico">${icon}</div>
      <div><b>${esc(value)}</b><span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ""}</div>
    </div>`;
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

// ---------- actions both roles have ----------
async function setReportStatus(id, status) {
  await sb.from("reports").update({ status }).eq("id", id);
}

async function updateShelter(id) {
  await sb
    .from("shelters")
    .update({
      occupied: +$(`#oc${id}`).value,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
}

// Handles the Acknowledge / Rescued / Update buttons, then calls reload().
// Pass an AbortSignal so the listener is removed when the page is closed.
export function bindActions(reload, signal) {
  document.addEventListener(
    "click",
    async (e) => {
      const reportBtn = e.target.closest("[data-id]");
      if (reportBtn) {
        await setReportStatus(reportBtn.dataset.id, reportBtn.dataset.s);
        return reload();
      }

      const shelterBtn = e.target.closest("[data-shelter]");
      if (shelterBtn) {
        await updateShelter(shelterBtn.dataset.shelter);
        return reload();
      }
    },
    { signal },
  );
}

// ---------- realtime ----------
// Calls reload() on new/changed reports (beeps on new ones) and every 30 s in case realtime drops.
// Returns a function that stops everything.
export function watch(reload) {
  const channel = sb
    .channel("reports")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "reports" }, () => {
      beep();
      reload();
    })
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "reports" }, () => reload())
    .subscribe();
  const timer = setInterval(reload, 30000);

  return () => {
    sb.removeChannel(channel);
    clearInterval(timer);
  };
}

// Rescued history, shared by both roles. barangayId = null shows every barangay (super admin).
import { sb } from "./api.js";
import { LEVEL, esc, fmtDateTime } from "./shared.js";

const took = (r) => {
  if (!r.status_at) return "";
  const m = Math.max(0, Math.round((new Date(r.status_at) - new Date(r.created_at)) / 60000));
  return ` · took ${m < 60 ? `${m} min` : `${(m / 60).toFixed(1)} h`}`;
};

export async function mountHistory(el, { barangayId = null } = {}) {
  let alive = true;
  el.innerHTML = `<p class="hint">Reports marked Rescued, newest first (last 200).</p>
    <div class="card" id="rows"></div>`;

  async function load() {
    let q = sb.from("reports").select("*, barangays(name)").eq("status", "done")
      .order("status_at", { ascending: false, nullsFirst: false }).limit(200);
    if (barangayId) q = q.eq("barangay_id", barangayId);
    const { data, error } = await q;
    if (!alive || error) return;
    el.querySelector("#rows").innerHTML =
      data.map((r) => `
        <div class="mini">
          <div><b>${esc(r.code)}</b> <span class="tag ${r.level >= 4 ? "v" : ""}">${LEVEL[r.level]}</span>
            ${r.vul.length ? '<span class="tag v">Vulnerable</span>' : ""}
            <br><small style="text-align:left">${esc(r.barangays?.name)} · ${esc(r.address || "")}</small></div>
          <small>${esc(fmtDateTime(r.status_at || r.created_at))}${took(r)}</small>
        </div>`).join("") || '<p class="empty">No rescued reports yet.</p>';
  }

  await load();
  return { refresh: load, stop() { alive = false; } };
}

// Super admin > Evacuation centers: update any center, ADD new ones, and REMOVE centers.
import { sb } from "../api.js";
import { bindActions, esc, fetchShelters, isEditing, shelterCard } from "../shared.js";
import { barangayList, filterBar } from "./filter.js";

export async function mountCenters(el, params) {
  const scope = Number(params.get("b")) || null;
  const abort = new AbortController();
  let alive = true;
  const q = (s) => el.querySelector(s);

  const list = await barangayList();
  el.innerHTML = `
    <div id="fbar"></div>
    <details class="card">
      <summary><b>Add evacuation center</b></summary>
      <label for="sn">Name</label><input id="sn" type="text" maxlength="80" placeholder="e.g. Tinambacan Elementary School">
      <label for="sb">Barangay</label>
      <select id="sb">${list.map((b) => `<option value="${b.id}"${b.id === scope ? " selected" : ""}>${esc(b.name)}</option>`).join("")}</select>
      <label for="sc">Capacity (people)</label><input id="sc" type="number" min="1">
      <p id="serr" style="color:#e0312b"></p>
      <button class="btn" id="sadd" style="margin-top:8px">Add center</button>
    </details>
    <div id="list"></div>`;
  await filterBar(q("#fbar"), "centers", scope);

  async function load() {
    const data = await fetchShelters({ barangayId: scope });
    if (!alive || !data) return;
    if (isEditing(q("#list"))) return; // do not wipe a number being typed
    const sorted = [...data].sort(
      (a, b) => (a.barangays?.name || "").localeCompare(b.barangays?.name || "") || a.name.localeCompare(b.name),
    );
    q("#list").innerHTML =
      sorted.map((s) => shelterCard(s, { canEdit: true, showWhere: !scope })).join("") ||
      '<p class="empty">No evacuation centers yet.</p>';

    // Attach a compact "Remove" button inline next to each "Update" button
    const updateBtns = Array.from(q("#list").querySelectorAll("button")).filter(
      (btn) => !btn.dataset.del
    );

    updateBtns.forEach((updateBtn, idx) => {
      const s = sorted[idx];
      if (!s || updateBtn.parentElement?.querySelector("[data-del]")) return;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.dataset.del = s.id;
      delBtn.textContent = "Remove";
      Object.assign(delBtn.style, {
        width: "auto",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        marginLeft: "8px",
        padding: "5px 10px",
        fontSize: "12px",
        fontWeight: "600",
        lineHeight: "1.2",
        color: "#f87171",
        background: "rgba(224, 49, 43, 0.14)",
        border: "1px solid rgba(248, 113, 113, 0.35)",
        borderRadius: "6px",
        cursor: "pointer",
        transition: "background 0.15s ease, border-color 0.15s ease",
      });

      delBtn.onmouseenter = () => {
        if (!delBtn.disabled) {
          delBtn.style.background = "rgba(224, 49, 43, 0.28)";
          delBtn.style.borderColor = "rgba(248, 113, 113, 0.65)";
        }
      };
      delBtn.onmouseleave = () => {
        delBtn.style.background = "rgba(224, 49, 43, 0.14)";
        delBtn.style.borderColor = "rgba(248, 113, 113, 0.35)";
      };

      delBtn.onclick = async () => {
        if (!confirm(`Remove "${s.name}"? This cannot be undone.`)) return;
        delBtn.disabled = true;
        delBtn.textContent = "Removing...";
        const { error } = await sb.from("shelters").delete().eq("id", s.id);
        if (error) {
          alert(error.message);
          delBtn.disabled = false;
          delBtn.textContent = "Remove";
          return;
        }
        load();
      };

      updateBtn.insertAdjacentElement("afterend", delBtn);
    });
  }

  q("#sadd").onclick = async () => {
    const name = q("#sn").value.trim();
    const barangay_id = Number(q("#sb").value);
    const capacity = Number(q("#sc").value);
    if (!name || !barangay_id || !Number.isInteger(capacity) || capacity < 1) {
      q("#serr").textContent = "Enter a name, a barangay and a capacity of at least 1.";
      return;
    }
    const { error } = await sb.from("shelters").insert({ name, barangay_id, capacity });
    q("#serr").textContent = error ? error.message : "";
    if (error) return;
    q("#sn").value = "";
    q("#sc").value = "";
    load();
  };

  bindActions(load, abort.signal);
  await load();
  return { refresh: load, stop() { alive = false; abort.abort(); } };
}