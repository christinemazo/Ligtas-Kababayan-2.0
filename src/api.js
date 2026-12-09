// api.js: Supabase RPC and table calls for SOS reports and evacuation shelters.
import { sb } from './supabase';

// Submit a new SOS report via RPC (marks permanent errors such as outside_area or request_ongoing).
export async function submitReport(report) {
  const { data, error } = await sb.rpc('submit_report', {
    p_client_id: report.clientId,
    p_level: report.level,
    p_lat: report.lat,
    p_lng: report.lng,
    p_name: report.name || '',
    p_phone: report.phone || '',
    p_head: report.head || '',
    p_vul: report.vul || [],
    p_desc: report.desc || '',
  });

  if (error) {
    const err = new Error(error.message || 'Could not submit SOS');
    if (
      error.code === 'P0001' ||
      error.code === '23505' ||
      /outside_area|request_ongoing|invalid/i.test(error.message || '')
    ) {
      err.permanent = true;
    }
    throw err;
  }

  return Array.isArray(data) ? data[0] : data;
}

// Fetch the current status ('new' | 'ack' | 'done') of the signed-in citizen's own report.
// Uses the get_report_status RPC: citizens cannot read the reports table directly (RLS),
// so a plain select would always come back empty.
export async function getStatus(clientId) {
  if (!clientId) return null;

  const { data, error } = await sb.rpc('get_report_status', { p_client_id: clientId });

  if (error) throw error;
  return data ?? null;
}

const mapRemoteReport = (row, userId) => ({
  clientId: row.client_id || row.id,
  id: row.report_code || row.code || String(row.id || '').slice(0, 8).toUpperCase(),
  status: row.report_status || row.status || 'new',
  level: Number(row.level || 1),
  lat: Number(row.lat || 0),
  lng: Number(row.lng || 0),
  name: row.name || '',
  phone: row.phone || '',
  head: row.head || '',
  vul: Array.isArray(row.vul) ? row.vul : [],
  desc: row.descr || row.desc || '',
  error: null,
  sending: false,
  createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
  userId,
});

// Recover the signed-in user's open ('new' or 'ack') SOS report, if any.
// Uses the get_my_open_report RPC (security definer), so it works even though citizens
// have no direct read access to the reports table.
export async function getActiveReport(userId /*, knownClientId (no longer needed) */) {
  if (!userId) return null;

  const { data, error } = await sb.rpc('get_my_open_report');
  if (error || !Array.isArray(data) || data.length === 0) return null;

  return mapRemoteReport(data[0], userId);
}

// Update emergency details on an open SOS via the citizen RPC defined in schema.sql.
export async function updateDetails(clientId, details) {
  if (!clientId) throw new Error('Missing SOS report reference.');

  const { error } = await sb.rpc('update_report_details', {
    p_client_id: clientId,
    p_name: (details.name ?? details.full_name ?? '').trim(),
    p_phone: (details.phone ?? details.contact_number ?? '').trim(),
    p_head: (details.head ?? '').trim(),
    p_vul: Array.isArray(details.vul)
      ? details.vul
      : Array.isArray(details.conditions)
        ? details.conditions
        : [],
    p_desc: (details.desc ?? details.descr ?? details.landmark ?? '').trim(),
  });

  if (error) throw error;
}

// Mark an SOS as 'done' when the citizen confirms they have been rescued.
// mark_report_rescued only works after an admin has acknowledged the report.
export async function confirmRescued(clientId) {
  if (!clientId) return;

  const { error } = await sb.rpc('mark_report_rescued', { p_client_id: clientId });
  if (error) throw error;
}

// Load all evacuation centers ordered by name.
export async function getShelters() {
  const { data, error } = await sb
    .from('shelters')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw error;
  return data || [];
}

// Delete the signed-in citizen's account (RPC from privacy.sql). Refused while an SOS is open.
export async function deleteMyAccount() {
  const { error } = await sb.rpc('delete_my_account');
  if (error) throw error;
}