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
  if (!clientId) return null;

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
  desc: row.descr || row.desc || '',
  error: null,
  sending: false,
  createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
  userId,
});

// Recover any open ('new' or 'ack') SOS report owned by the signed-in user.
export async function getActiveReport(userId, knownClientId = null) {
  if (!userId) return null;

  if (knownClientId) {
    const { data: exact, error: exactErr } = await sb
      .from('reports')
      .select('*')
      .eq('client_id', knownClientId)
      .in('status', ['new', 'ack'])
      .maybeSingle();

    if (!exactErr && exact) {
      return mapRemoteReport(exact, userId);
    }
  }

  const { data, error } = await sb
    .from('reports')
    .select('*')
    .in('status', ['new', 'ack'])
    .order('created_at', { ascending: false })
    .limit(10);

  if (error || !Array.isArray(data) || data.length === 0) return null;

  const mine = data.find(
    (r) =>
      r.user_id === userId ||
      r.citizen_id === userId ||
      r.reporter_id === userId ||
      r.auth_user_id === userId ||
      r.account_id === userId
  );

  return mine ? mapRemoteReport(mine, userId) : null;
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
export async function confirmRescued(clientId) {
  if (!clientId) return;

  for (const fnName of ['confirm_rescued', 'mark_rescued', 'resolve_report']) {
    try {
      const { error: rpcErr } = await sb.rpc(fnName, { p_client_id: clientId });
      if (!rpcErr) return;
    } catch {
      // try next RPC or fall back to direct table update
    }
  }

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