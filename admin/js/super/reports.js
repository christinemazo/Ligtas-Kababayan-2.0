// Super admin > Reports: every barangay, or one chosen in the drop-down (#/reports?b=<id>).
// Also accepts #/reports?only=vul|new|ack, which is where the overview tiles link to.
import { ONLY, applyOnly, bindActions, fetchOpenReports, fillAddresses, onlyNote, queuesHtml } from "../shared.js";
import { filterBar } from "./filter.js";

export async function mountReports(el, params) {
  const scope = Number(params.get("b")) || null;
  const only = ONLY[params.get("only")] ? params.get("only") : null;
  const abort = new AbortController();
  let alive = true;

  el.innerHTML = `<div id="fbar"></div><div id="note">${onlyNote(only, scope)}</div><div id="queues"></div>`;
  await filterBar(el.querySelector("#fbar"), "reports", scope);

  async function load() {
    const list = await fetchOpenReports({ barangayId: scope });
    if (!alive || !list) return;
    const shown = applyOnly(list, only);
    el.querySelector("#queues").innerHTML = queuesHtml(shown, { mapLink: true });
    fillAddresses(shown);
  }

  bindActions(load, abort.signal);
  await load();
  return { refresh: load, stop() { alive = false; abort.abort(); } };
}