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

// Fetch the current status ('new' | 'ack' | 'done') of a report by client_id.
export async function getStatus(clientId) {
  const { data, error } = await sb
    .from('reports')
    .select('status')
    .eq('client_id', clientId)
    .maybeSingle();

  if (error) throw error;
  return data?.status ?? null;
}

const mapRemoteReport = (row, userId) => ({
  clientId: row.client_id || row.id,
  id: row.report_code || row.code || String(row.id || '').slice(0, 8).toUpperCase(),
  status: row.status || 'new',
  level: Number(row.level || 1),
  lat: Number(row.lat || 0),
  lng: Number(row.lng || 0),
  name: row.name || '',
  phone: row.phone || '',
  head: row.head || '',
  vul: Array.isArray(row.vul) ? row.vul : [],
  desc: row.desc || '',
  error: null,
  sending: false,
  createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
  userId,
});

// Recover any open ('new' or 'ack') SOS report for the signed-in user regardless of FK column naming.
export async function getActiveReport(userId) {
  if (!userId) return null;

  // 1. Try optional RPC if your database defines one
  try {
    const { data: rpcData, error: rpcErr } = await sb.rpc('get_my_active_report');
    if (!rpcErr && rpcData) {
      const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
      if (row && (row.status === 'new' || row.status === 'ack')) {
        return mapRemoteReport(row, userId);
      }
    }
  } catch {
    // RPC not present; fall through to table query
  }

  // 2. Query open ('new' or 'ack') reports visible to this authenticated user
  const { data, error } = await sb
    .from('reports')
    .select('*')
    .in('status', ['new', 'ack'])
    .order('created_at', { ascending: false })
    .limit(10);

  if (error || !Array.isArray(data) || data.length === 0) return null;

  // Match whichever user column your schema uses (or the sole RLS-scoped row)
  const mine =
    data.find(
      (r) =>
        r.user_id === userId ||
        r.citizen_id === userId ||
        r.reporter_id === userId ||
        r.auth_user_id === userId ||
        r.account_id === userId
    ) || (data.length === 1 ? data[0] : null);

  return mine ? mapRemoteReport(mine, userId) : null;
}

// Update optional emergency details on an open SOS.
export async function updateDetails(clientId, details) {
  const { error } = await sb
    .from('reports')
    .update({
      name: details.name || '',
      phone: details.phone || '',
      head: details.head || '',
      vul: details.vul || [],
      desc: details.desc || '',
    })
    .eq('client_id', clientId);

  if (error) throw error;
}

// Mark an acknowledged SOS as 'done' when the citizen confirms they have been rescued.
export async function confirmRescued(clientId) {
  const { error } = await sb
    .from('reports')
    .update({ status: 'done' })
    .eq('client_id', clientId);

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