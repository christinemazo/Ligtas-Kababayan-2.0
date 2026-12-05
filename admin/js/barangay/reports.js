// Barangay admin > Reports: the Vulnerable and Normal queues of THIS barangay.
// Also accepts #/reports?only=vul|new|ack, which is where the overview tiles link to.
import { ONLY, applyOnly, bindActions, fetchOpenReports, fillAddresses, onlyNote, queuesHtml } from "../shared.js";

export async function mountReports(el, ctx, params) {
  const only = ONLY[params?.get("only")] ? params.get("only") : null;
  const abort = new AbortController();
  let alive = true;

  el.innerHTML = `
    ${onlyNote(only)}
    <p class="hint">Vulnerable queue first. Each list is sorted by water level. New reports appear instantly.</p>
    <div id="queues"></div>`;

  async function load() {
    const list = await fetchOpenReports({ barangayId: ctx.barangayId });
    if (!alive || !list) return;
    const shown = applyOnly(list, only);
    el.querySelector("#queues").innerHTML = queuesHtml(shown);
    fillAddresses(shown);
  }

  bindActions(load, abort.signal); // Acknowledge / Rescued buttons
  await load();

  return {
    refresh: load,
    stop() {
      alive = false;
      abort.abort();
    },
  };
}