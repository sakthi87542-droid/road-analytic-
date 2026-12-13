import {
  ADMIN_DISTRICTS,
  POLICE_STATIONS,
  POLICE_UNITS,
  TAMIL_NADU_STATE,
  getDistrictName,
  getStationById,
} from '../data/tamilNaduHierarchy';
import { buildInitialAuditLogs, buildInitialDemoAccidents } from '../data/demoAccidents';
import { INITIAL_DEMO_USERS } from '../data/demoUsers';
import { sha256Hex } from '../utils/crypto';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const STORAGE_KEYS = {
  ACCIDENTS: 'tn_road_accidents_v1',
  AUDIT_LOGS: 'tn_road_audit_logs_v1',
  USERS: 'tn_road_users_v1',
};

function loadLocal(key, initializer) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const fresh = initializer();
  try {
    localStorage.setItem(key, JSON.stringify(fresh));
  } catch {
    // ignore
  }
  return fresh;
}

function saveLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function resetLocalDemoStore() {
  const freshAccidents = buildInitialDemoAccidents();
  const freshLogs = buildInitialAuditLogs(freshAccidents);
  saveLocal(STORAGE_KEYS.ACCIDENTS, freshAccidents);
  saveLocal(STORAGE_KEYS.AUDIT_LOGS, freshLogs);
  saveLocal(STORAGE_KEYS.USERS, INITIAL_DEMO_USERS);
  return { accidents: freshAccidents, auditLogs: freshLogs, users: INITIAL_DEMO_USERS };
}

export function generateAccidentId(districtId, dateStr, existingRecords = []) {
  const district = ADMIN_DISTRICTS.find((d) => d.id === districtId);
  const code = district?.code || 'TN';
  const year = (dateStr || new Date().toISOString().slice(0, 10)).slice(0, 4);
  const prefix = `TN-ACC-${year}-${code}-`;
  const matchingCount = existingRecords.filter((r) => r.accidentId?.startsWith(prefix)).length;
  const nextNum = String(matchingCount + 1).padStart(4, '0');
  return `${prefix}${nextNum}`;
}

// Map Supabase snake_case row to camelCase frontend object
function mapAccidentRow(row) {
  return {
    id: row.id,
    accidentId: row.accident_id,
    stateId: row.state_id,
    adminDistrictId: row.admin_district_id,
    policeStationId: row.police_station_id,
    accidentDate: row.accident_date,
    accidentTime: (row.accident_time || '').slice(0, 5),
    accidentLocation: row.accident_location,
    vehicleCategory: row.vehicle_category,
    accidentType: row.accident_type,
    weatherConditions: row.weather_conditions,
    roadConditions: row.road_conditions,
    vehiclesInvolved: row.vehicles_involved,
    injuredCount: row.injured_count,
    fatalityCount: row.fatality_count,
    description: row.description,
    reportStatus: row.report_status,
    reportingOfficer: row.reporting_officer,
    isDemoData: row.is_demo_data,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAuditRow(row) {
  return {
    id: row.id,
    accidentRecordId: row.record_id,
    accidentId: row.accident_code,
    adminDistrictId: row.admin_district_id,
    policeStationId: row.police_station_id,
    action: row.action,
    actorName: row.actor_name,
    actorRole: row.actor_role,
    summary: row.summary,
    changedFields: [],
    createdAt: row.created_at,
  };
}

// Enforce role scope (mirrors Postgres RLS in local demo mode)
function filterAccidentsByRole(records, user) {
  if (!user) return [];
  if (user.role === 'state_admin') return records;
  if (user.role === 'district_admin') {
    return records.filter((r) => r.adminDistrictId === user.adminDistrictId);
  }
  if (user.role === 'station_officer') {
    return records.filter((r) => r.policeStationId === user.policeStationId);
  }
  return [];
}

function filterLogsByRole(logs, user) {
  if (!user) return [];
  if (user.role === 'state_admin') return logs;
  if (user.role === 'district_admin') {
    return logs.filter((l) => l.adminDistrictId === user.adminDistrictId);
  }
  if (user.role === 'station_officer') {
    return logs.filter((l) => l.policeStationId === user.policeStationId);
  }
  return [];
}

export async function fetchScopedData(user) {
  if (!user) {
    return { accidents: [], auditLogs: [], districts: ADMIN_DISTRICTS, stations: POLICE_STATIONS, units: POLICE_UNITS };
  }

  if (isSupabaseConfigured && supabase) {
    const [{ data: accRows, error: accErr }, { data: logRows, error: logErr }] = await Promise.all([
      supabase.from('accident_records').select('*').order('accident_date', { ascending: false }),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
    ]);
    if (accErr) throw accErr;
    if (logErr) throw logErr;

    return {
      accidents: (accRows || []).map(mapAccidentRow),
      auditLogs: (logRows || []).map(mapAuditRow),
      districts: ADMIN_DISTRICTS,
      stations: POLICE_STATIONS,
      units: POLICE_UNITS,
    };
  }

  const allAccidents = loadLocal(STORAGE_KEYS.ACCIDENTS, buildInitialDemoAccidents);
  const allLogs = loadLocal(STORAGE_KEYS.AUDIT_LOGS, () => buildInitialAuditLogs(allAccidents));

  return {
    accidents: filterAccidentsByRole(allAccidents, user),
    auditLogs: filterLogsByRole(allLogs, user),
    districts: ADMIN_DISTRICTS,
    stations: POLICE_STATIONS,
    units: POLICE_UNITS,
  };
}

export async function createAccidentRecord(payload, user) {
  // Scope guard
  if (user.role === 'district_admin' && payload.adminDistrictId !== user.adminDistrictId) {
    throw new Error('Access denied: District Admin can only create records in their assigned district.');
  }
  if (user.role === 'station_officer' && payload.policeStationId !== user.policeStationId) {
    throw new Error('Access denied: Station Officer can only create records for their assigned station.');
  }

  if (isSupabaseConfigured && supabase) {
    const dbPayload = {
      accident_id: payload.accidentId,
      state_id: TAMIL_NADU_STATE.id,
      admin_district_id: payload.adminDistrictId,
      police_station_id: payload.policeStationId,
      accident_date: payload.accidentDate,
      accident_time: payload.accidentTime,
      accident_location: payload.accidentLocation,
      vehicle_category: payload.vehicleCategory,
      accident_type: payload.accidentType,
      weather_conditions: payload.weatherConditions,
      road_conditions: payload.roadConditions,
      vehicles_involved: Number(payload.vehiclesInvolved),
      injured_count: Number(payload.injuredCount),
      fatality_count: Number(payload.fatalityCount),
      description: payload.description,
      report_status: payload.reportStatus,
      reporting_officer: payload.reportingOfficer,
      is_demo_data: Boolean(payload.isDemoData),
      created_by: user.id,
      updated_by: user.id,
    };
    const { data, error } = await supabase.from('accident_records').insert(dbPayload).select().single();
    if (error) throw error;
    return mapAccidentRow(data);
  }

  const allAccidents = loadLocal(STORAGE_KEYS.ACCIDENTS, buildInitialDemoAccidents);
  const allLogs = loadLocal(STORAGE_KEYS.AUDIT_LOGS, () => buildInitialAuditLogs(allAccidents));

  const now = new Date().toISOString();
  const newRecord = {
    ...payload,
    id: `rec-${Date.now()}`,
    stateId: TAMIL_NADU_STATE.id,
    vehiclesInvolved: Number(payload.vehiclesInvolved),
    injuredCount: Number(payload.injuredCount),
    fatalityCount: Number(payload.fatalityCount),
    isDemoData: true,
    createdAt: now,
    updatedAt: now,
  };

  const updatedAccidents = [newRecord, ...allAccidents];
  saveLocal(STORAGE_KEYS.ACCIDENTS, updatedAccidents);

  const stationName = getStationById(newRecord.policeStationId)?.name || newRecord.policeStationId;
  const newLog = {
    id: `audit-${Date.now()}`,
    accidentRecordId: newRecord.id,
    accidentId: newRecord.accidentId,
    adminDistrictId: newRecord.adminDistrictId,
    policeStationId: newRecord.policeStationId,
    action: 'CREATE',
    actorName: user.fullName,
    actorRole: user.role,
    summary: `Registered ${newRecord.accidentId} (${stationName}, ${getDistrictName(newRecord.adminDistrictId)}) at ${newRecord.accidentLocation}`,
    changedFields: ['all'],
    createdAt: now,
  };
  saveLocal(STORAGE_KEYS.AUDIT_LOGS, [newLog, ...allLogs]);

  return newRecord;
}

export async function updateAccidentRecord(recordId, updates, user) {
  if (isSupabaseConfigured && supabase) {
    const dbUpdates = {
      admin_district_id: updates.adminDistrictId,
      police_station_id: updates.policeStationId,
      accident_date: updates.accidentDate,
      accident_time: updates.accidentTime,
      accident_location: updates.accidentLocation,
      vehicle_category: updates.vehicleCategory,
      accident_type: updates.accidentType,
      weather_conditions: updates.weatherConditions,
      road_conditions: updates.roadConditions,
      vehicles_involved: Number(updates.vehiclesInvolved),
      injured_count: Number(updates.injuredCount),
      fatality_count: Number(updates.fatalityCount),
      description: updates.description,
      report_status: updates.reportStatus,
      reporting_officer: updates.reportingOfficer,
      updated_by: user.id,
    };
    const { data, error } = await supabase
      .from('accident_records')
      .update(dbUpdates)
      .eq('id', recordId)
      .select()
      .single();
    if (error) throw error;
    return mapAccidentRow(data);
  }

  const allAccidents = loadLocal(STORAGE_KEYS.ACCIDENTS, buildInitialDemoAccidents);
  const allLogs = loadLocal(STORAGE_KEYS.AUDIT_LOGS, () => buildInitialAuditLogs(allAccidents));

  const idx = allAccidents.findIndex((r) => r.id === recordId);
  if (idx === -1) throw new Error('Accident record not found.');

  const existing = allAccidents[idx];
  if (user.role === 'district_admin' && existing.adminDistrictId !== user.adminDistrictId) {
    throw new Error('Access denied: Cannot modify records outside your assigned district.');
  }
  if (user.role === 'station_officer' && existing.policeStationId !== user.policeStationId) {
    throw new Error('Access denied: Cannot modify records belonging to another police station.');
  }

  const now = new Date().toISOString();
  const changedFields = Object.keys(updates).filter((k) => String(existing[k]) !== String(updates[k]));
  const updatedRecord = {
    ...existing,
    ...updates,
    vehiclesInvolved: Number(updates.vehiclesInvolved ?? existing.vehiclesInvolved),
    injuredCount: Number(updates.injuredCount ?? existing.injuredCount),
    fatalityCount: Number(updates.fatalityCount ?? existing.fatalityCount),
    updatedAt: now,
  };

  allAccidents[idx] = updatedRecord;
  saveLocal(STORAGE_KEYS.ACCIDENTS, allAccidents);

  const newLog = {
    id: `audit-${Date.now()}`,
    accidentRecordId: updatedRecord.id,
    accidentId: updatedRecord.accidentId,
    adminDistrictId: updatedRecord.adminDistrictId,
    policeStationId: updatedRecord.policeStationId,
    action: 'UPDATE',
    actorName: user.fullName,
    actorRole: user.role,
    summary: `Updated ${updatedRecord.accidentId} (${changedFields.length ? changedFields.join(', ') : 'details reviewed'}) — Status: ${updatedRecord.reportStatus}`,
    changedFields,
    createdAt: now,
  };
  saveLocal(STORAGE_KEYS.AUDIT_LOGS, [newLog, ...allLogs]);

  return updatedRecord;
}

export async function fetchUsersList(currentUser) {
  if (currentUser?.role !== 'state_admin') return [];

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((p) => ({
      id: p.id,
      username: p.username,
      email: p.email,
      fullName: p.full_name,
      designation: p.designation,
      badgeNumber: p.badge_number,
      role: p.role,
      stateId: p.state_id,
      adminDistrictId: p.admin_district_id,
      policeStationId: p.police_station_id,
      isDemoAccount: p.is_demo_account,
      isActive: p.is_active,
    }));
  }

  return loadLocal(STORAGE_KEYS.USERS, () => INITIAL_DEMO_USERS);
}

export async function createDemoManagedUser(newUser, passwordPlain, currentUser) {
  if (currentUser?.role !== 'state_admin') {
    throw new Error('Only State Administrators can manage user accounts.');
  }
  if (isSupabaseConfigured) {
    throw new Error(
      'In Live Supabase mode, create new Auth users via Supabase Dashboard -> Authentication or an Edge Function so service_role keys stay server-side.'
    );
  }
  const users = loadLocal(STORAGE_KEYS.USERS, () => INITIAL_DEMO_USERS);
  if (users.some((u) => u.username.toLowerCase() === newUser.username.trim().toLowerCase())) {
    throw new Error('Username already exists.');
  }
  const passwordSha256 = await sha256Hex(passwordPlain);
  const created = {
    id: `usr-${Date.now()}`,
    username: newUser.username.trim(),
    email: `${newUser.username.trim().toLowerCase()}@tnpolice.demo`,
    fullName: newUser.fullName.trim(),
    designation: newUser.designation.trim(),
    badgeNumber: newUser.badgeNumber.trim() || `TN-USR-${users.length + 1}`,
    role: newUser.role,
    stateId: TAMIL_NADU_STATE.id,
    adminDistrictId: newUser.role === 'state_admin' ? null : newUser.adminDistrictId,
    policeStationId: newUser.role === 'station_officer' ? newUser.policeStationId : null,
    isDemoAccount: true,
    isActive: true,
    passwordSha256,
  };
  const updated = [created, ...users];
  saveLocal(STORAGE_KEYS.USERS, updated);
  return created;
}

export async function toggleUserActiveStatus(userId, currentUser) {
  if (currentUser?.role !== 'state_admin') {
    throw new Error('Only State Administrators can update account status.');
  }
  if (isSupabaseConfigured && supabase) {
    const { data: target } = await supabase.from('profiles').select('is_active').eq('id', userId).single();
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_active: !target?.is_active })
      .eq('id', userId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  const users = loadLocal(STORAGE_KEYS.USERS, () => INITIAL_DEMO_USERS);
  const updated = users.map((u) => (u.id === userId ? { ...u, isActive: !u.isActive } : u));
  saveLocal(STORAGE_KEYS.USERS, updated);
  return updated.find((u) => u.id === userId);
}
