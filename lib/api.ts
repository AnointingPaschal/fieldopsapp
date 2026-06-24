import { supabase } from './supabase';
import type { Task, InventoryItem, Profile, Contractor, TimesheetEntry, RoutePoint } from '@/types';

// ─── Auth ────────────────────────────────────────────────────
export async function fetchCurrentUser(): Promise<Profile | null> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;
  const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
  return data;
}

// ─── Tasks ────────────────────────────────────────────────────
export async function fetchTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select(`*, contractor:contractors(*), task_assignments(worker_id, worker:profiles(*)), task_items(quantity, item:inventory_items(*))`)
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data || []).map((t: any) => ({
    ...t,
    workers: t.task_assignments?.map((a: any) => a.worker) || [],
    items: t.task_items?.map((ti: any) => ({ item: ti.item, quantity: ti.quantity })) || [],
  }));
}

export async function fetchTask(id: string): Promise<Task | null> {
  const { data, error } = await supabase
    .from('tasks')
    .select(`*, contractor:contractors(*), task_assignments(worker_id, worker:profiles(*)), task_items(quantity, item:inventory_items(*))`)
    .eq('id', id).single();
  if (error) return null;
  return { ...data, workers: data.task_assignments?.map((a: any) => a.worker) || [], items: data.task_items?.map((ti: any) => ({ item: ti.item, quantity: ti.quantity })) || [] };
}

export async function fetchWorkerTasks(workerId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select(`*, contractor:contractors(*), task_assignments!inner(worker_id), task_items(quantity, item:inventory_items(*))`)
    .eq('task_assignments.worker_id', workerId)
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data || []).map((t: any) => ({ ...t, items: t.task_items?.map((ti: any) => ({ item: ti.item, quantity: ti.quantity })) || [] }));
}

export async function updateTaskStatus(id: string, status: string) {
  const updates: any = { status };
  if (status === 'Completed') updates.completed_at = new Date().toISOString();
  return supabase.from('tasks').update(updates).eq('id', id);
}

export async function createTask(payload: {
  type: string; contractor_id: string; rental_start: string; rental_end: string;
  supervisor_notes?: string; created_by: string; workerIds: string[];
  items: { item_id: string; quantity: number }[];
}) {
  const { workerIds, items, ...taskData } = payload;
  const { data: task, error } = await supabase.from('tasks').insert({ ...taskData, status: 'Assigned' }).select().single();
  if (error || !task) return { error };
  if (workerIds.length) await supabase.from('task_assignments').insert(workerIds.map(id => ({ task_id: task.id, worker_id: id })));
  if (items.length) await supabase.from('task_items').insert(items.map(i => ({ task_id: task.id, item_id: i.item_id, quantity: i.quantity })));
  return { task };
}

export async function completeTaskWithLocation(taskId: string, workerId: string, lat: number | null, lng: number | null, notes?: string, photoUrl?: string) {
  let address: string | null = null;
  if (lat && lng) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`, { headers: { 'Accept-Language': 'en' } });
      const d = await r.json();
      address = d?.display_name || null;
    } catch {}
  }
  await supabase.from('tasks').update({ status: 'Completed', completed_at: new Date().toISOString(), ...(lat && { completion_lat: lat, completion_lng: lng, completion_address: address }) }).eq('id', taskId);
  await supabase.from('task_updates').insert({ task_id: taskId, worker_id: workerId, type: 'status', content: 'Completed' + (notes ? `: ${notes}` : ''), photo_url: photoUrl || null, lat, lng });
}

// ─── Deployed tasks (for Pick Up / Tear Down) ─────────────────
export async function fetchDeployedTasks() {
  const { data } = await supabase
    .from('tasks').select(`*, contractor:contractors(*), task_assignments(worker_id), task_items(quantity, item:inventory_items(*))`)
    .in('type', ['Delivery', 'Set Up']).in('status', ['Assigned','Accepted','In Transit','Completed'])
    .order('created_at', { ascending: false });
  return (data || []).map((t: any) => ({ ...t, items: t.task_items?.map((ti: any) => ({ item: ti.item, quantity: ti.quantity })) || [] }));
}

// ─── Task updates ─────────────────────────────────────────────
export async function addTaskUpdate(payload: { task_id: string; worker_id: string; type: 'note'|'photo'|'issue'|'status'; content?: string; photo_url?: string; }) {
  return supabase.from('task_updates').insert(payload).select().single();
}

export async function fetchTaskUpdates(taskId: string) {
  const { data } = await supabase.from('task_updates').select('*, worker:profiles(name)').eq('task_id', taskId).order('created_at', { ascending: false });
  return data || [];
}

export async function uploadTaskPhoto(uri: string, taskId: string, workerId: string): Promise<string | null> {
  const ext = uri.split('.').pop() || 'jpg';
  const path = `${taskId}/${workerId}-${Date.now()}.${ext}`;
  const response = await fetch(uri);
  const blob = await response.blob();
  const { error } = await supabase.storage.from('task-photos').upload(path, blob, { contentType: `image/${ext}` });
  if (error) return null;
  const { data } = supabase.storage.from('task-photos').getPublicUrl(path);
  return data.publicUrl;
}

// ─── Item recovery ────────────────────────────────────────────
export async function saveItemRecovery(records: { task_id: string; item_id: string; quantity_assigned: number; quantity_recovered: number; quantity_damaged: number; quantity_missing: number; notes?: string; }[]) {
  return supabase.from('task_item_recovery').upsert(records, { onConflict: 'task_id,item_id' });
}

export async function fetchItemRecovery(taskId: string) {
  const { data } = await supabase.from('task_item_recovery').select('*, item:inventory_items(*)').eq('task_id', taskId);
  return data || [];
}

export async function fetchDiscrepancyTasks() {
  const { data } = await supabase
    .from('task_item_recovery').select(`task_id, item_id, quantity_assigned, quantity_recovered, quantity_damaged, quantity_missing, notes, item:inventory_items(name, unit), task:tasks(id, type, status, completed_at, contractor:contractors(name, address, contact_name, phone, email))`)
    .or('quantity_damaged.gt.0,quantity_missing.gt.0');
  return data || [];
}

export async function fetchDiscrepancyCount(): Promise<number> {
  const { data } = await supabase.from('task_item_recovery').select('task:tasks(contractor:contractors(name))').or('quantity_damaged.gt.0,quantity_missing.gt.0');
  if (!data) return 0;
  const unique = new Set(data.map((r: any) => r.task?.contractor?.name).filter(Boolean));
  return unique.size;
}

// ─── Inventory ────────────────────────────────────────────────
export async function fetchInventory(): Promise<InventoryItem[]> {
  const { data } = await supabase.from('inventory_items').select('*').order('name');
  return data || [];
}

export async function addInventoryItem(item: Omit<InventoryItem,'id'>) {
  return supabase.from('inventory_items').insert(item).select().single();
}

export async function updateInventoryItem(id: string, updates: Partial<InventoryItem>) {
  return supabase.from('inventory_items').update(updates).eq('id', id);
}

export async function deleteInventoryItem(id: string) {
  return supabase.from('inventory_items').delete().eq('id', id);
}

export async function uploadInventoryImage(uri: string, itemId: string): Promise<string | null> {
  const ext = uri.split('.').pop() || 'jpg';
  const path = `${itemId}.${ext}`;
  const response = await fetch(uri);
  const blob = await response.blob();
  const { error } = await supabase.storage.from('inventory').upload(path, blob, { upsert: true, contentType: `image/${ext}` });
  if (error) return null;
  const { data } = supabase.storage.from('inventory').getPublicUrl(path);
  return data.publicUrl + '?t=' + Date.now();
}

// ─── Workers ─────────────────────────────────────────────────
export async function fetchWorkers(): Promise<Profile[]> {
  const { data } = await supabase.from('profiles').select('*').eq('role', 'worker').order('name');
  return data || [];
}

export async function updateWorkerAvailability(id: string, available: boolean) {
  return supabase.from('profiles').update({ available }).eq('id', id);
}

export async function fetchWorkersWithLocations() {
  const { data } = await supabase.from('profiles').select(`id, name, job_title, available, lat, lng, location_updated_at, task_assignments(task:tasks(id, type, status, contractor:contractors(name)))`).eq('role', 'worker').not('lat', 'is', null);
  return (data || []).map((w: any) => ({ ...w, activeTask: w.task_assignments?.map((a: any) => a.task).find((t: any) => t && !['Completed','Cancelled'].includes(t.status)) || null }));
}

export async function updateWorkerLocation(workerId: string, lat: number, lng: number) {
  return supabase.from('profiles').update({ lat, lng, location_updated_at: new Date().toISOString() }).eq('id', workerId);
}

export async function saveLocationPoint(workerId: string, lat: number, lng: number, taskId?: string | null) {
  return supabase.from('location_history').insert({ worker_id: workerId, lat, lng, task_id: taskId || null });
}

export async function fetchWorkerRoute(workerId: string, since?: string) {
  const q = supabase.from('location_history').select('lat,lng,recorded_at').eq('worker_id', workerId).order('recorded_at', { ascending: true });
  if (since) q.gte('recorded_at', since);
  const { data } = await q;
  return (data || []) as RoutePoint[];
}

// ─── Contractors ─────────────────────────────────────────────
export async function fetchContractors(): Promise<Contractor[]> {
  const { data } = await supabase.from('contractors').select('*').order('name');
  return data || [];
}

export async function createContractor(c: Omit<Contractor,'id'>) {
  return supabase.from('contractors').insert(c).select().single();
}

export async function updateContractor(id: string, c: Partial<Contractor>) {
  return supabase.from('contractors').update(c).eq('id', id);
}

export async function deleteContractor(id: string) {
  return supabase.from('contractors').delete().eq('id', id);
}

// ─── Timesheet ────────────────────────────────────────────────
export async function fetchTodayEntry(workerId: string) {
  const today = new Date().toISOString().split('T')[0];
  const { data } = await supabase.from('timesheet_entries').select('*').eq('worker_id', workerId).eq('date', today).maybeSingle();
  return data;
}

export async function clockIn(workerId: string) {
  const today = new Date().toISOString().split('T')[0];
  const now = new Date().toTimeString().slice(0, 5);
  return supabase.from('timesheet_entries').upsert({ worker_id: workerId, date: today, clock_in: now }, { onConflict: 'worker_id,date' }).select().single();
}

export async function clockOut(workerId: string) {
  const today = new Date().toISOString().split('T')[0];
  const now = new Date().toTimeString().slice(0, 5);
  return supabase.from('timesheet_entries').update({ clock_out: now }).eq('worker_id', workerId).eq('date', today);
}

export async function fetchTimesheetWeek(workerId: string, weekStart: string): Promise<TimesheetEntry[]> {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const { data } = await supabase.from('timesheet_entries').select('*').eq('worker_id', workerId).gte('date', weekStart).lte('date', weekEnd.toISOString().split('T')[0]).order('date');
  return data || [];
}

// ─── Settings ────────────────────────────────────────────────
export async function fetchSettings(keys: string[]): Promise<Record<string,string>> {
  const { data } = await supabase.from('app_settings').select('key, value').in('key', keys);
  const map: Record<string,string> = {};
  (data || []).forEach((r: any) => { map[r.key] = r.value; });
  return map;
}

export async function saveSettings(entries: Record<string,string>) {
  const rows = Object.entries(entries).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));
  return supabase.from('app_settings').upsert(rows);
}

export async function saveSetting(key: string, value: string) {
  return supabase.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() });
}

export async function fetchReportSchedule() {
  const { data } = await supabase.from('report_schedules').select('*').order('updated_at', { ascending: false }).limit(1).maybeSingle();
  return data;
}

export async function saveReportSchedule(payload: { frequency_value: number; frequency_unit: 'hours'|'days'|'weeks'; recipients: string[]; enabled: boolean; created_by: string; }) {
  const ms: Record<string,number> = { hours: 3600000, days: 86400000, weeks: 604800000 };
  const next_send_at = new Date(Date.now() + payload.frequency_value * ms[payload.frequency_unit]).toISOString();
  await supabase.from('report_schedules').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  return supabase.from('report_schedules').insert({ ...payload, next_send_at, updated_at: new Date().toISOString() }).select().single();
}

export const COMPANY_KEYS = ['company_name','company_tagline','company_address','company_phone','company_email','company_website','company_logo_url'];

// ─── Smart Restock ───────────────────────────────────────────
export async function completeTaskAndRestock(taskId: string) {
  try {
    const { data: assignedItems, error: itemsError } = await supabase
      .from('task_items')
      .select('item_id, quantity')
      .eq('task_id', taskId);

    if (itemsError) throw itemsError;

    const { data: discrepancies, error: discError } = await supabase
      .from('task_item_recovery')
      .select('item_id')
      .eq('task_id', taskId)
      .or('quantity_damaged.gt.0,quantity_missing.gt.0');

    if (discError) throw discError;

    const itemsWithDiscrepancies = new Set(discrepancies?.map(d => d.item_id));
    const cleanItems = assignedItems?.filter(item => !itemsWithDiscrepancies.has(item.item_id)) || [];

    for (const item of cleanItems) {
      const { data: currentInv } = await supabase
        .from('inventory_items')
        .select('available_stock')
        .eq('id', item.item_id)
        .single();

      if (currentInv) {
        await supabase
          .from('inventory_items')
          .update({ available_stock: currentInv.available_stock + item.quantity })
          .eq('id', item.item_id);
      }
    }

    const { error: updateError } = await supabase
      .from('tasks')
      .update({ status: 'Completed', completed_at: new Date().toISOString() })
      .eq('id', taskId);

    if (updateError) throw updateError;

    return { success: true, error: null };
  } catch (error) {
    console.error('Error completing task and restocking:', error);
    return { success: false, error };
  }
}
