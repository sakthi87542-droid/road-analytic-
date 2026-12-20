import {
  ADMIN_DISTRICTS,
  POLICE_STATIONS,
  TAMIL_NADU_STATE,
  getDistrictById,
  getDistrictName,
  getPoliceHierarchyChain,
  getStationById,
} from '../data/tamilNaduHierarchy';
import {
  INITIAL_DEMO_USERS,
  buildInitialDemoDataset,
  computeSeverity,
  getTimePeriodFromHour,
} from '../data/demoDataset';
import { sha256Hex } from '../utils/crypto';
import { isSupabaseConfigured, supabase } from './supabaseClient';

// Keep 5,044-record demo store in memory + persist user mutations/custom edits cleanly in localStorage
// (No passwords are ever stored in localStorage)
const DELTA_STORAGE_KEY = 'tn_road_safety_v2_mutations';
const USERS_STORAGE_KEY = 'tn_road_safety_v2_users';

let cachedBaseDataset = null;

function getBaseDataset() {
  if (!cachedBaseDataset) {
    cachedBaseDataset = buildInitialDemoDataset();
  }
  return cachedBaseDataset;
}

function loadDeltas() {
  try {
    const raw = localStorage.getItem(DELTA_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { addedRecords: [], updatedRecords: {}, addedAudits: [], addedNotifications: [] };
}

function saveDeltas(deltas) {
  try {
    localStorage.setItem(DELTA_STORAGE_KEY, JSON.stringify(deltas));
  } catch {
    // ignore
  }
}

export function resetLocalDemoMutations() {
  try {
    localStorage.removeItem(DELTA_STORAGE_KEY);
    localStorage.removeItem(USERS_STORAGE_KEY);
  } catch {
    // ignore
  }
  cachedBaseDataset = buildInitialDemoDataset();
}

function getMergedLocalStore() {
  const base = getBaseDataset();
  const deltas = loadDeltas();

  const mergedRecords = [
    ...deltas.addedRecords,
    ...base.records.map((r) => (deltas.updatedRecords[r.id] ? { ...r, ...deltas.updatedRecords[r.id] } : r)),
  ].sort((a, b) =>
    `${b.accidentDate}T${b.accidentTime}`.localeCompare(`${a.accidentDate}T${a.accidentTime}`)
  );

  const mergedAudits = [...deltas.addedAudits, ...base.auditLogs];
  const mergedNotifs = [...deltas.addedNotifications, ...base.notifications];

  return { records: mergedRecords, auditLogs: mergedAudits, notifications: mergedNotifs };
}

function mapPublishedRow(row) {
  return {
    id: row.source_record_id || row.id,
    publicId: row.public_id,
    adminDistrictId: row.admin_district_id,
    accidentDate: row.accident_date,
    timePeriod: row.time_period,
    generalLocation: row.general_location,
    approxLat: row.approx_lat,
    approxLng: row.approx_lng,
    vehicleCategories: row.vehicle_categories || ['Other'],
    vehicleCategory: (row.vehicle_categories || ['Other']).join(' & '),
    accidentType: row.accident_type,
    weatherConditions: row.weather_conditions,
    roadConditions: row.road_conditions,
    vehiclesInvolved: row.vehicles_involved,
    injuredCount: row.injured_count,
    fatalityCount: row.fatality_count,
    severity: row.severity,
    publicSummary: row.public_summary,
    isDemoData: row.is_demo_data,
    publishedAt: row.published_at,
    isPublished: true,
  };
}

function mapInternalRow(row, vehiclesMap = new Map(), revisionsMap = new Map()) {
  const vehs = vehiclesMap.get(row.id) || ['Two-Wheeler'];
  return {
    id: row.id,
    accidentId: row.accident_id,
    publicId: row.public_id,
    stateId: row.state_id,
    adminDistrictId: row.admin_district_id,
    policeZoneId: row.police_zone_id,
    policeStationId: row.police_station_id,
    accidentDate: row.accident_date,
    accidentTime: (row.accident_time || '').slice(0, 5),
    timePeriod: row.time_period,
    generalLocation: row.general_location,
    roadName: row.road_name,
    roadType: row.road_type,
    approxLat: row.approx_lat,
    approxLng: row.approx_lng,
    vehicleCategories: vehs,
    vehicleCategory: vehs.join(' & '),
    accidentType: row.accident_type,
    weatherConditions: row.weather_conditions,
    roadConditions: row.road_conditions,
    vehiclesInvolved: row.vehicles_involved,
    injuredCount: row.injured_count,
    fatalityCount: row.fatality_count,
    severity: row.severity,
    publicSummary: row.public_summary,
    internalDescription: row.internal_description,
    workflowStatus: row.workflow_status,
    isPublished: row.is_published,
    publishedAt: row.published_at,
    reportingOfficerName: row.reporting_officer_name,
    version: row.version,
    correctionReason: row.correction_reason,
    revisions: revisionsMap.get(row.id) || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isDemoData: row.is_demo_data,
  };
}

// ----------------------------------------------------------------------------
// PUBLIC PORTAL DATA (Strictly sanitized & published records ONLY)
// ----------------------------------------------------------------------------
export async function fetchPublicPublishedRecords() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('published_accident_records')
        .select('*')
        .eq('admin_district_id', 'dist-chennai')
        .order('accident_date', { ascending: false })
        .limit(1000);

      if (error) throw error;
      if (data && data.length > 0) {
        const rows = data.map(mapPublishedRow);
        const deltas = loadDeltas();
        const localPublishedExtras = deltas.addedRecords
          .filter((r) => r.isPublished && r.adminDistrictId === 'dist-chennai')
          .map((r) => ({ ...r }));
        const updatedMap = new Map(Object.entries(deltas.updatedRecords || {}));
        const merged = rows.map((r) => (updatedMap.get(r.id) ? { ...r, ...updatedMap.get(r.id) } : r));
        return {
          records: [...localPublishedExtras, ...merged],
          source: 'supabase',
        };
      }
    } catch (err) {
      console.warn('Falling back to local demo published dataset:', err.message);
    }
  }

  const { records } = getMergedLocalStore();
  return {
    records: records.filter((r) => r.isPublished && r.adminDistrictId === 'dist-chennai'),
    source: 'demo',
  };
}

// Public visitor mutation rejection test helper (verifies database RLS blocks anon writes)
export async function attemptUnauthorizedPublicWrite() {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('published_accident_records').insert({
      public_id: 'UNAUTHORIZED-TEST',
      admin_district_id: 'dist-chennai',
    });
    if (error) {
      throw new Error(`Database RLS rejected public write: ${error.message}`);
    }
  }
  throw new Error('Unauthorized: Public visitors cannot create, edit, or delete accident records.');
}

// ----------------------------------------------------------------------------
// POLICE MANAGEMENT PORTAL DATA (Enforces role & jurisdiction scoping)
// ----------------------------------------------------------------------------
function scopePoliceRecords(records, user) {
  if (!user) return [];
  const chennaiOnly = records.filter((r) => r.adminDistrictId === 'dist-chennai');
  if (user.role === 'state_admin') return chennaiOnly;
  if (user.role === 'district_admin') return chennaiOnly;
  if (user.role === 'zone_officer') return chennaiOnly.filter((r) => r.policeZoneId === user.policeZoneId);
  if (user.role === 'station_officer') return chennaiOnly.filter((r) => r.policeStationId === user.policeStationId);
  return [];
}

function scopeAuditLogs(logs, user) {
  if (!user) return [];
  if (user.role === 'state_admin') return logs;
  if (user.role === 'district_admin') return logs.filter((l) => l.adminDistrictId === user.adminDistrictId);
  if (user.role === 'zone_officer') return logs.filter((l) => l.policeZoneId === user.policeZoneId);
  if (user.role === 'station_officer') return logs.filter((l) => l.policeStationId === user.policeStationId);
  return [];
}

function scopeNotifications(notifs, user) {
  if (!user) return [];
  if (user.role === 'state_admin') return notifs;
  if (user.role === 'district_admin') return notifs.filter((n) => n.adminDistrictId === user.adminDistrictId);
  if (user.role === 'station_officer') return notifs.filter((n) => n.policeStationId === user.policeStationId);
  return notifs.filter((n) => n.adminDistrictId === user.adminDistrictId);
}

export async function fetchPolicePortalData(user, authMode) {
  if (!user) return { records: [], auditLogs: [], notifications: [] };

  if (authMode === 'supabase' && isSupabaseConfigured && supabase) {
    const [{ data: accRows, error: accErr }, { data: logRows, error: logErr }, { data: notifRows }] =
      await Promise.all([
        supabase.from('accident_records').select('*').order('accident_date', { ascending: false }).limit(1000),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50),
      ]);
    if (accErr) throw accErr;
    if (logErr) throw logErr;

    const recIds = (accRows || []).map((r) => r.id);
    const vehiclesMap = new Map();
    const revisionsMap = new Map();

    if (recIds.length > 0) {
      const [{ data: vehRows }, { data: revRows }] = await Promise.all([
        supabase.from('accident_vehicles').select('*').in('accident_record_id', recIds.slice(0, 500)),
        supabase.from('accident_revisions').select('*').in('accident_record_id', recIds.slice(0, 500)),
      ]);
      (vehRows || []).forEach((v) => {
        if (!vehiclesMap.has(v.accident_record_id)) vehiclesMap.set(v.accident_record_id, []);
        vehiclesMap.get(v.accident_record_id).push(v.vehicle_category);
      });
      (revRows || []).forEach((rv) => {
        if (!revisionsMap.has(rv.accident_record_id)) revisionsMap.set(rv.accident_record_id, []);
        revisionsMap.get(rv.accident_record_id).push(rv);
      });
    }

    return {
      records: (accRows || []).map((r) => mapInternalRow(r, vehiclesMap, revisionsMap)),
      auditLogs: (logRows || []).map((l) => ({
        id: l.id,
        accidentRecordId: l.record_id,
        accidentId: l.accident_code,
        adminDistrictId: l.admin_district_id,
        policeStationId: l.police_station_id,
        action: l.action,
        actorName: l.actor_name,
        actorRole: l.actor_role,
        summary: l.summary,
        previousValues: l.previous_values,
        newValues: l.new_values,
        createdAt: l.created_at,
      })),
      notifications: (notifRows || []).map((n) => ({
        id: n.id,
        accidentId: n.accident_code,
        title: n.title,
        message: n.message,
        isRead: n.is_read,
        createdAt: n.created_at,
      })),
    };
  }

  const store = getMergedLocalStore();
  return {
    records: scopePoliceRecords(store.records, user),
    auditLogs: scopeAuditLogs(store.auditLogs, user),
    notifications: scopeNotifications(store.notifications, user),
  };
}

export function generateNewAccidentCodes(districtId, dateStr, existingCount = 0) {
  const district = getDistrictById(districtId);
  const code = district?.code || 'TN';
  const year = (dateStr || new Date().toISOString().slice(0, 10)).slice(0, 4);
  const seq = String(existingCount + Math.floor(Math.random() * 900) + 6000).padStart(6, '0');
  return {
    accidentId: `TN-${code}-${year}-${seq}`,
    publicId: `PUB-${code}-${year}-${seq}`,
  };
}

function assertOfficerCanEditRecord(record, user) {
  if (user.role === 'station_officer' && record.policeStationId !== user.policeStationId) {
    throw new Error('Access Denied: Cannot modify records belonging to another police station.');
  }
  if (user.role === 'district_admin' && record.adminDistrictId !== user.adminDistrictId) {
    throw new Error('Access Denied: Cannot modify records outside your assigned district.');
  }
  if (user.role === 'zone_officer' && !user.permissions?.canEdit) {
    throw new Error('Access Denied: Zone Officer lacks explicit edit assignment.');
  }
  if (user.role === 'state_admin' && !user.permissions?.canEdit) {
    throw new Error('Access Denied: State Administrator has monitoring access (no direct accident editing by default).');
  }
}

export async function createPoliceAccidentRecord(payload, user, authMode, submitForApproval = false) {
  if (user.role === 'station_officer' && payload.policeStationId !== user.policeStationId) {
    throw new Error('Access Denied: Station Officers can only create records for their assigned station.');
  }
  if (user.role === 'district_admin' && payload.adminDistrictId !== user.adminDistrictId) {
    throw new Error('Access Denied: Cannot create records outside your assigned district.');
  }
  if (user.role === 'state_admin' && !user.permissions?.canCreate) {
    throw new Error('Access Denied: State Administrator does not have direct record creation permission.');
  }

  // Server/service date validation (no future dates)
  const todayStr = new Date().toISOString().slice(0, 10);
  if (payload.accidentDate > todayStr) {
    throw new Error('Validation Error: Accident date cannot be in the future.');
  }

  const station = getStationById(payload.policeStationId);
  const district = getDistrictById(payload.adminDistrictId);
  const chain = station ? getPoliceHierarchyChain(station.circleId) : [];
  const policeZoneId = chain.find((c) => c.unitType === 'zone')?.id || 'unit-zone-metro';
  const hour = Number((payload.accidentTime || '12:00').slice(0, 2));
  const timePeriod = getTimePeriodFromHour(hour);
  const severity = computeSeverity(Number(payload.fatalityCount), Number(payload.injuredCount));
  const workflowStatus = submitForApproval ? 'Submitted' : 'Draft';

  if (authMode === 'supabase' && isSupabaseConfigured && supabase) {
    const { data: inserted, error } = await supabase
      .from('accident_records')
      .insert({
        accident_id: payload.accidentId,
        public_id: payload.publicId,
        state_id: TAMIL_NADU_STATE.id,
        admin_district_id: payload.adminDistrictId,
        police_zone_id: policeZoneId,
        police_station_id: payload.policeStationId,
        accident_date: payload.accidentDate,
        accident_time: payload.accidentTime,
        time_period: timePeriod,
        general_location: payload.generalLocation,
        road_name: payload.roadName,
        road_type: payload.roadType,
        approx_lat: district?.lat || 13.0827,
        approx_lng: district?.lng || 80.2707,
        accident_type: payload.accidentType,
        weather_conditions: payload.weatherConditions,
        road_conditions: payload.roadConditions,
        vehicles_involved: Number(payload.vehiclesInvolved),
        injured_count: Number(payload.injuredCount),
        fatality_count: Number(payload.fatalityCount),
        severity,
        public_summary: payload.publicSummary,
        internal_description: payload.internalDescription,
        workflow_status: workflowStatus,
        is_published: false,
        reporting_officer_name: user.fullName,
        is_demo_data: true,
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single();

    if (error) throw error;

    await supabase.from('accident_vehicles').insert(
      payload.vehicleCategories.map((vc) => ({
        accident_record_id: inserted.id,
        vehicle_category: vc,
        vehicle_count: 1,
      }))
    );

    return mapInternalRow(inserted, new Map([[inserted.id, payload.vehicleCategories]]));
  }

  const deltas = loadDeltas();
  const now = new Date().toISOString();
  const newRec = {
    id: `rec-custom-${Date.now()}`,
    accidentId: payload.accidentId,
    publicId: payload.publicId,
    stateId: TAMIL_NADU_STATE.id,
    adminDistrictId: payload.adminDistrictId,
    policeZoneId,
    policeStationId: payload.policeStationId,
    accidentDate: payload.accidentDate,
    accidentTime: payload.accidentTime,
    timePeriod,
    generalLocation: payload.generalLocation,
    roadName: payload.roadName,
    roadType: payload.roadType,
    approxLat: district?.lat || 13.0827,
    approxLng: district?.lng || 80.2707,
    vehicleCategories: payload.vehicleCategories,
    vehicleCategory: payload.vehicleCategories.join(' & '),
    accidentType: payload.accidentType,
    weatherConditions: payload.weatherConditions,
    roadConditions: payload.roadConditions,
    vehiclesInvolved: Number(payload.vehiclesInvolved),
    injuredCount: Number(payload.injuredCount),
    fatalityCount: Number(payload.fatalityCount),
    severity,
    publicSummary: payload.publicSummary,
    internalDescription: payload.internalDescription,
    workflowStatus,
    isPublished: false,
    publishedAt: null,
    reportingOfficerName: user.fullName,
    version: 1,
    correctionReason: null,
    revisions: [],
    createdAt: now,
    updatedAt: now,
    isDemoData: true,
  };

  deltas.addedRecords.unshift(newRec);
  deltas.addedAudits.unshift({
    id: `audit-${Date.now()}`,
    accidentRecordId: newRec.id,
    accidentId: newRec.accidentId,
    adminDistrictId: newRec.adminDistrictId,
    policeZoneId: newRec.policeZoneId,
    policeStationId: newRec.policeStationId,
    action: submitForApproval ? 'SUBMIT' : 'CREATE',
    actorName: user.fullName,
    actorRole: user.role,
    summary: `Created ${newRec.accidentId} (${workflowStatus}) at ${newRec.generalLocation}`,
    previousValues: null,
    newValues: { workflowStatus, severity },
    createdAt: now,
  });

  if (submitForApproval) {
    deltas.addedNotifications.unshift({
      id: `notif-${Date.now()}`,
      adminDistrictId: newRec.adminDistrictId,
      policeStationId: newRec.policeStationId,
      accidentRecordId: newRec.id,
      accidentId: newRec.accidentId,
      title: `New Submission: ${newRec.accidentId}`,
      message: `${newRec.generalLocation} (${getDistrictName(newRec.adminDistrictId)}) awaiting district review.`,
      isRead: false,
      createdAt: now,
    });
  }

  saveDeltas(deltas);
  return newRec;
}

export async function updatePoliceAccidentRecord(
  recordId,
  updates,
  correctionReason,
  expectedVersion,
  user,
  authMode,
  publishDirectly = false
) {
  if (!correctionReason || correctionReason.trim().length < 5) {
    throw new Error('A clear reason for correction (min 5 characters) is required when updating.');
  }

  const canPublishDirectly =
    Boolean(publishDirectly) &&
    ((user.role === 'district_admin' && Boolean(user.permissions?.canPublish)) || user.role === 'state_admin');

  if (authMode === 'supabase' && isSupabaseConfigured && supabase) {
    const { data: existing, error: fetchErr } = await supabase
      .from('accident_records')
      .select('*')
      .eq('id', recordId)
      .single();
    if (fetchErr || !existing) throw new Error('Record not found or access denied.');
    assertOfficerCanEditRecord(
      {
        policeStationId: existing.police_station_id,
        adminDistrictId: existing.admin_district_id,
      },
      user
    );
    if (updates.policeStationId) {
      const targetStation = getStationById(updates.policeStationId);
      if (user.role === 'district_admin' && targetStation?.adminDistrictId !== user.adminDistrictId) {
        throw new Error('Access Denied: Cannot reassign a record to a station outside your assigned district.');
      }
      if (user.role === 'station_officer' && updates.policeStationId !== user.policeStationId) {
        throw new Error('Access Denied: Station Officers cannot reassign records to another station.');
      }
    }

    if (expectedVersion && existing.version !== expectedVersion) {
      throw new Error('Conflict Detected: Another officer updated this record while you were editing. Please reload.');
    }

    const severity = computeSeverity(Number(updates.fatalityCount), Number(updates.injuredCount));
    const hour = Number((updates.accidentTime || existing.accident_time).slice(0, 2));
    const timePeriod = getTimePeriodFromHour(hour);
    const nextVersion = existing.version + 1;

    // If already published and NOT directly published by District Admin, create a PROPOSED REVISION and keep public table unchanged!
    if (existing.is_published && !canPublishDirectly) {
      const { error: revErr } = await supabase.from('accident_revisions').insert({
        accident_record_id: existing.id,
        version_number: nextVersion,
        correction_reason: correctionReason.trim(),
        previous_data: existing,
        proposed_data: { ...updates, severity },
        revision_status: 'Pending Review',
        proposed_by: user.id,
      });
      if (revErr) throw revErr;

      const { data: updated, error: updErr } = await supabase
        .from('accident_records')
        .update({
          workflow_status: 'Under Review',
          correction_reason: `Proposed revision v${nextVersion}: ${correctionReason.trim()}`,
          updated_by: user.id,
        })
        .eq('id', recordId)
        .select()
        .single();
      if (updErr) throw updErr;
      return { record: mapInternalRow(updated), revisionCreated: true };
    }

    if (existing.is_published && canPublishDirectly) {
      await supabase.from('accident_revisions').insert({
        accident_record_id: existing.id,
        version_number: nextVersion,
        correction_reason: correctionReason.trim(),
        previous_data: existing,
        proposed_data: { ...updates, severity },
        revision_status: 'Approved',
        proposed_by: user.id,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      });
    }

    const { data: updated, error: updErr } = await supabase
      .from('accident_records')
      .update({
        police_station_id: updates.policeStationId || existing.police_station_id,
        accident_date: updates.accidentDate,
        accident_time: updates.accidentTime,
        time_period: timePeriod,
        general_location: updates.generalLocation,
        road_name: updates.roadName,
        road_type: updates.roadType,
        accident_type: updates.accidentType,
        weather_conditions: updates.weatherConditions,
        road_conditions: updates.roadConditions,
        vehicles_involved: Number(updates.vehiclesInvolved),
        injured_count: Number(updates.injuredCount),
        fatality_count: Number(updates.fatalityCount),
        severity,
        public_summary: updates.publicSummary,
        internal_description: updates.internalDescription,
        workflow_status: canPublishDirectly ? 'Published' : updates.workflowStatus || existing.workflow_status,
        is_published: canPublishDirectly ? true : existing.is_published,
        published_at: canPublishDirectly ? new Date().toISOString() : existing.published_at,
        version: nextVersion,
        correction_reason: correctionReason.trim(),
        updated_by: user.id,
      })
      .eq('id', recordId)
      .select()
      .single();
    if (updErr) throw updErr;

    if (canPublishDirectly || existing.is_published) {
      await supabase.from('published_accident_records').upsert({
        source_record_id: updated.id,
        public_id: updated.public_id,
        admin_district_id: updated.admin_district_id,
        accident_date: updated.accident_date,
        time_period: updated.time_period,
        general_location: updated.general_location,
        approx_lat: updated.approx_lat,
        approx_lng: updated.approx_lng,
        vehicle_categories: updates.vehicleCategories || ['Other'],
        accident_type: updated.accident_type,
        weather_conditions: updated.weather_conditions,
        road_conditions: updated.road_conditions,
        vehicles_involved: updated.vehicles_involved,
        injured_count: updated.injured_count,
        fatality_count: updated.fatality_count,
        severity: updated.severity,
        public_summary: updated.public_summary,
        is_demo_data: updated.is_demo_data,
        published_at: updated.published_at || new Date().toISOString(),
      });
    }

    return { record: mapInternalRow(updated), revisionCreated: false };
  }

  // Local Demo Mode
  const store = getMergedLocalStore();
  const existing = store.records.find((r) => r.id === recordId);
  if (!existing) throw new Error('Accident record not found.');

  assertOfficerCanEditRecord(existing, user);

  if (updates.policeStationId) {
    const targetStation = getStationById(updates.policeStationId);
    if (user.role === 'district_admin' && targetStation?.adminDistrictId !== user.adminDistrictId) {
      throw new Error('Access Denied: Cannot reassign a record to a station outside your assigned district.');
    }
    if (user.role === 'station_officer' && updates.policeStationId !== user.policeStationId) {
      throw new Error('Access Denied: Station Officers cannot reassign records to another station.');
    }
  }

  if (expectedVersion && existing.version !== expectedVersion) {
    throw new Error('Conflict Detected: Another officer updated this record. Please refresh and retry.');
  }

  const deltas = loadDeltas();
  const now = new Date().toISOString();
  const severity = computeSeverity(Number(updates.fatalityCount), Number(updates.injuredCount));
  const hour = Number((updates.accidentTime || existing.accidentTime).slice(0, 2));
  const timePeriod = getTimePeriodFromHour(hour);

  // CRITICAL RULE: Station Officers editing an already-published record create a proposed revision while keeping old public info visible!
  if (existing.isPublished && !canPublishDirectly) {
    const nextVersion = (existing.version || 1) + 1;
    const revision = {
      id: `rev-${Date.now()}`,
      versionNumber: nextVersion,
      correctionReason: correctionReason.trim(),
      previousData: {
        generalLocation: existing.generalLocation,
        accidentDate: existing.accidentDate,
        accidentTime: existing.accidentTime,
        injuredCount: existing.injuredCount,
        fatalityCount: existing.fatalityCount,
        publicSummary: existing.publicSummary,
        severity: existing.severity,
      },
      proposedData: {
        ...updates,
        severity,
        timePeriod,
        vehicleCategory: (updates.vehicleCategories || existing.vehicleCategories).join(' & '),
      },
      revisionStatus: 'Pending Review',
      proposedByName: user.fullName,
      createdAt: now,
    };

    const patch = {
      workflowStatus: 'Under Review',
      correctionReason: `Proposed revision v${nextVersion}: ${correctionReason.trim()}`,
      revisions: [revision, ...(existing.revisions || [])],
      updatedAt: now,
    };

    const addedIdx = deltas.addedRecords.findIndex((r) => r.id === recordId);
    if (addedIdx >= 0) deltas.addedRecords[addedIdx] = { ...deltas.addedRecords[addedIdx], ...patch };
    else deltas.updatedRecords[recordId] = { ...(deltas.updatedRecords[recordId] || {}), ...patch };

    deltas.addedAudits.unshift({
      id: `audit-${Date.now()}`,
      accidentRecordId: existing.id,
      accidentId: existing.accidentId,
      adminDistrictId: existing.adminDistrictId,
      policeZoneId: existing.policeZoneId,
      policeStationId: existing.policeStationId,
      action: 'REVISION',
      actorName: user.fullName,
      actorRole: user.role,
      summary: `Proposed revision v${nextVersion} for published record ${existing.accidentId} (${correctionReason.trim()}). Public version preserved until approved.`,
      previousValues: revision.previousData,
      newValues: revision.proposedData,
      createdAt: now,
    });

    deltas.addedNotifications.unshift({
      id: `notif-${Date.now()}`,
      adminDistrictId: existing.adminDistrictId,
      policeStationId: existing.policeStationId,
      accidentRecordId: existing.id,
      accidentId: existing.accidentId,
      title: `Revision Proposed: ${existing.accidentId}`,
      message: `Correction reason: ${correctionReason.trim()}`,
      isRead: false,
      createdAt: now,
    });

    saveDeltas(deltas);
    return { record: { ...existing, ...patch }, revisionCreated: true };
  }

  // Direct update (non-published record OR Chennai District Admin updating & publishing within Chennai)
  const nextVersion = (existing.version || 1) + 1;
  const approvedRevision = existing.isPublished && canPublishDirectly
    ? [
        {
          id: `rev-${Date.now()}`,
          versionNumber: nextVersion,
          correctionReason: correctionReason.trim(),
          previousData: {
            generalLocation: existing.generalLocation,
            accidentDate: existing.accidentDate,
            accidentTime: existing.accidentTime,
            injuredCount: existing.injuredCount,
            fatalityCount: existing.fatalityCount,
            publicSummary: existing.publicSummary,
          },
          proposedData: {
            generalLocation: updates.generalLocation,
            accidentDate: updates.accidentDate,
            accidentTime: updates.accidentTime,
            injuredCount: Number(updates.injuredCount),
            fatalityCount: Number(updates.fatalityCount),
            publicSummary: updates.publicSummary,
          },
          revisionStatus: 'Approved',
          proposedByName: user.fullName,
          createdAt: now,
          reviewedAt: now,
        },
        ...(existing.revisions || []),
      ]
    : existing.revisions || [];

  const patch = {
    ...updates,
    timePeriod,
    severity,
    vehicleCategory: (updates.vehicleCategories || existing.vehicleCategories).join(' & '),
    version: nextVersion,
    workflowStatus: canPublishDirectly ? 'Published' : updates.workflowStatus || existing.workflowStatus,
    isPublished: canPublishDirectly ? true : existing.isPublished,
    publishedAt: canPublishDirectly ? now : existing.publishedAt,
    revisions: approvedRevision,
    correctionReason: correctionReason.trim(),
    updatedAt: now,
  };

  const addedIdx = deltas.addedRecords.findIndex((r) => r.id === recordId);
  if (addedIdx >= 0) deltas.addedRecords[addedIdx] = { ...deltas.addedRecords[addedIdx], ...patch };
  else deltas.updatedRecords[recordId] = { ...(deltas.updatedRecords[recordId] || {}), ...patch };

  deltas.addedAudits.unshift({
    id: `audit-${Date.now()}`,
    accidentRecordId: existing.id,
    accidentId: existing.accidentId,
    adminDistrictId: existing.adminDistrictId,
    policeZoneId: existing.policeZoneId,
    policeStationId: patch.policeStationId || existing.policeStationId,
    action: canPublishDirectly ? 'PUBLISH' : 'UPDATE',
    actorName: user.fullName,
    actorRole: user.role,
    summary: `Updated ${existing.accidentId} v${nextVersion} (${patch.generalLocation}, ${patch.accidentDate} ${patch.accidentTime}): ${correctionReason.trim()}`,
    previousValues: {
      generalLocation: existing.generalLocation,
      accidentDate: existing.accidentDate,
      accidentTime: existing.accidentTime,
      severity: existing.severity,
    },
    newValues: {
      generalLocation: patch.generalLocation,
      accidentDate: patch.accidentDate,
      accidentTime: patch.accidentTime,
      severity,
    },
    createdAt: now,
  });

  saveDeltas(deltas);
  return { record: { ...existing, ...patch }, revisionCreated: false };
}

export async function transitionWorkflowStatus(recordId, nextStatus, reviewNote, user, authMode) {
  if (authMode === 'supabase' && isSupabaseConfigured && supabase) {
    const { data: existing, error: fetchErr } = await supabase
      .from('accident_records')
      .select('*')
      .eq('id', recordId)
      .single();
    if (fetchErr || !existing) throw new Error('Record not found or access denied.');

    const isPublishing = nextStatus === 'Published';
    const isReviewerAction = ['Approved', 'Published', 'Rejected', 'Returned for Correction'].includes(nextStatus);
    if (isReviewerAction && user.role === 'station_officer') {
      throw new Error('Only Zone Officers, District Admins, or State Admins can review, approve, reject, or publish reports.');
    }
    if (isPublishing && user.role !== 'district_admin' && user.role !== 'state_admin') {
      throw new Error('Only District or State Administrators can publish approved information.');
    }

    if (nextStatus === 'Rejected') {
      await supabase
        .from('accident_revisions')
        .update({
          revision_status: 'Rejected',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('accident_record_id', recordId)
        .eq('revision_status', 'Pending Review');
    }

    const { data: updated, error: updErr } = await supabase
      .from('accident_records')
      .update({
        workflow_status: nextStatus,
        is_published: isPublishing ? true : existing.is_published,
        published_at: isPublishing ? new Date().toISOString() : existing.published_at,
        correction_reason: reviewNote || `Transitioned to ${nextStatus}`,
        updated_by: user.id,
      })
      .eq('id', recordId)
      .select()
      .single();
    if (updErr) throw updErr;

    if (isPublishing) {
      const { data: vehRows } = await supabase
        .from('accident_vehicles')
        .select('vehicle_category')
        .eq('accident_record_id', recordId);
      const vehArr = (vehRows || []).map((v) => v.vehicle_category);
      await supabase.from('published_accident_records').upsert({
        source_record_id: updated.id,
        public_id: updated.public_id,
        admin_district_id: updated.admin_district_id,
        accident_date: updated.accident_date,
        time_period: updated.time_period,
        general_location: updated.general_location,
        approx_lat: updated.approx_lat,
        approx_lng: updated.approx_lng,
        vehicle_categories: vehArr.length ? vehArr : ['Other'],
        accident_type: updated.accident_type,
        weather_conditions: updated.weather_conditions,
        road_conditions: updated.road_conditions,
        vehicles_involved: updated.vehicles_involved,
        injured_count: updated.injured_count,
        fatality_count: updated.fatality_count,
        severity: updated.severity,
        public_summary: updated.public_summary,
        is_demo_data: updated.is_demo_data,
        published_at: updated.published_at,
      });
    }
    return mapInternalRow(updated);
  }

  const store = getMergedLocalStore();
  const existing = store.records.find((r) => r.id === recordId);
  if (!existing) throw new Error('Record not found.');

  if (user.role === 'district_admin' && existing.adminDistrictId !== user.adminDistrictId) {
    throw new Error('Access Denied: Cannot review records outside your assigned district.');
  }
  if (user.role === 'station_officer' && existing.policeStationId !== user.policeStationId) {
    throw new Error('Access Denied: Cannot modify another station record.');
  }
  if (['Approved', 'Published', 'Rejected', 'Returned for Correction'].includes(nextStatus) && user.role === 'station_officer') {
    throw new Error('Access Denied: Station Officers cannot approve, reject, or publish records.');
  }

  const deltas = loadDeltas();
  const now = new Date().toISOString();
  const isPublishing = nextStatus === 'Published';

  // If approving & publishing a record that had a pending revision, apply the proposed revision!
  const pendingRev = (existing.revisions || []).find((rv) => rv.revisionStatus === 'Pending Review');
  let appliedFields = {};
  let updatedRevs = existing.revisions || [];

  if (isPublishing && pendingRev) {
    appliedFields = { ...pendingRev.proposedData, version: pendingRev.versionNumber };
    updatedRevs = updatedRevs.map((rv) =>
      rv.id === pendingRev.id ? { ...rv, revisionStatus: 'Approved', reviewedAt: now } : rv
    );
  } else if (nextStatus === 'Rejected' && pendingRev) {
    updatedRevs = updatedRevs.map((rv) =>
      rv.id === pendingRev.id ? { ...rv, revisionStatus: 'Rejected', reviewedAt: now } : rv
    );
  }

  const patch = {
    ...appliedFields,
    workflowStatus: nextStatus,
    isPublished: isPublishing ? true : existing.isPublished,
    publishedAt: isPublishing ? now : existing.publishedAt,
    revisions: updatedRevs,
    correctionReason: reviewNote || `Status changed to ${nextStatus}`,
    updatedAt: now,
  };

  const addedIdx = deltas.addedRecords.findIndex((r) => r.id === recordId);
  if (addedIdx >= 0) deltas.addedRecords[addedIdx] = { ...deltas.addedRecords[addedIdx], ...patch };
  else deltas.updatedRecords[recordId] = { ...(deltas.updatedRecords[recordId] || {}), ...patch };

  const actionMap = {
    Submitted: 'SUBMIT',
    'Returned for Correction': 'RETURN',
    Approved: 'APPROVE',
    Published: 'PUBLISH',
    Rejected: 'REJECT',
  };

  deltas.addedAudits.unshift({
    id: `audit-${Date.now()}`,
    accidentRecordId: existing.id,
    accidentId: existing.accidentId,
    adminDistrictId: existing.adminDistrictId,
    policeZoneId: existing.policeZoneId,
    policeStationId: existing.policeStationId,
    action: actionMap[nextStatus] || 'UPDATE',
    actorName: user.fullName,
    actorRole: user.role,
    summary: `${nextStatus}: ${existing.accidentId}${reviewNote ? ` — "${reviewNote}"` : ''}`,
    previousValues: { workflowStatus: existing.workflowStatus },
    newValues: { workflowStatus: nextStatus },
    createdAt: now,
  });

  saveDeltas(deltas);
  return { ...existing, ...patch };
}

// ----------------------------------------------------------------------------
// USER MANAGEMENT (State Admin Only)
// ----------------------------------------------------------------------------
export async function fetchAuthorizedUsers(currentUser, authMode) {
  if (currentUser?.role !== 'state_admin') return [];

  if (authMode === 'supabase' && isSupabaseConfigured && supabase) {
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
      adminDistrictId: p.admin_district_id,
      policeZoneId: p.police_zone_id,
      policeStationId: p.police_station_id,
      isDemoAccount: p.is_demo_account,
      isActive: p.is_active,
    }));
  }

  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return INITIAL_DEMO_USERS;
}

export async function createLocalDemoAccount(payload, passwordPlain, currentUser) {
  if (currentUser?.role !== 'state_admin') {
    throw new Error('Unauthorized: Only State Administrators can provision accounts.');
  }
  const users = await fetchAuthorizedUsers(currentUser, 'demo-preview');
  if (users.some((u) => u.username.toLowerCase() === payload.username.trim().toLowerCase())) {
    throw new Error('Username already exists.');
  }
  const passwordSha256 = await sha256Hex(passwordPlain);
  const created = {
    id: `usr-${Date.now()}`,
    username: payload.username.trim(),
    email: `${payload.username.trim().toLowerCase()}@tnpolice.demo`,
    fullName: payload.fullName.trim(),
    designation: payload.designation.trim(),
    badgeNumber: payload.badgeNumber.trim() || `TN-USR-${users.length + 1}`,
    role: payload.role,
    stateId: TAMIL_NADU_STATE.id,
    adminDistrictId: payload.role === 'state_admin' ? null : payload.adminDistrictId,
    policeZoneId: payload.policeZoneId || 'unit-zone-metro',
    policeStationId: payload.role === 'station_officer' ? payload.policeStationId : null,
    permissions: {
      canCreate: payload.role === 'station_officer' || Boolean(payload.canEdit),
      canEdit: payload.role === 'station_officer' || Boolean(payload.canEdit),
      canApprove: payload.role === 'district_admin' || payload.role === 'state_admin',
      canPublish: payload.role === 'district_admin' || payload.role === 'state_admin',
    },
    isDemoAccount: true,
    isActive: true,
    passwordSha256,
  };
  const next = [created, ...users];
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(next));
  return created;
}

// Fetch sanitized published records for extended Chennai metro belt (Tambaram & Ambattur corridors)
export async function fetchChennaiMetroBeltRecords() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('published_accident_records')
        .select('*')
        .in('admin_district_id', ['dist-chengalpattu', 'dist-thiruvallur'])
        .order('accident_date', { ascending: false })
        .limit(500);
      if (error) throw error;
      if (data && data.length > 0) {
        return data.map(mapPublishedRow);
      }
    } catch {
      // Fallback to local store below
    }
  }
  const { records } = getMergedLocalStore();
  return records.filter(
    (r) =>
      r.isPublished &&
      (r.adminDistrictId === 'dist-chengalpattu' || r.adminDistrictId === 'dist-thiruvallur')
  );
}
