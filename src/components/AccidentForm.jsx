import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, FilePlus2, Info, Save, ShieldCheck } from 'lucide-react';
import {
  ADMIN_DISTRICTS,
  POLICE_STATIONS,
  TAMIL_NADU_STATE,
  getPoliceHierarchyChain,
} from '../data/tamilNaduHierarchy';
import {
  ACCIDENT_TYPES,
  REPORT_STATUSES,
  ROAD_CONDITIONS,
  VEHICLE_CATEGORIES,
  WEATHER_CONDITIONS,
} from '../data/demoAccidents';
import { generateAccidentId } from '../services/dataService';

export default function AccidentForm({
  user,
  existingRecords,
  editingRecord,
  onSaveNew,
  onUpdateExisting,
  onCancelEdit,
}) {
  const defaultDistrict =
    user.role === 'state_admin' ? 'dist-chennai' : user.adminDistrictId || 'dist-chennai';

  const getDefaultStation = (districtId) => {
    if (user.role === 'station_officer' && user.policeStationId) return user.policeStationId;
    return POLICE_STATIONS.find((s) => s.adminDistrictId === districtId)?.id || '';
  };

  const today = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({
    accidentId: '',
    stateName: TAMIL_NADU_STATE.name,
    adminDistrictId: defaultDistrict,
    policeStationId: getDefaultStation(defaultDistrict),
    accidentDate: today,
    accidentTime: '10:30',
    accidentLocation: '',
    vehicleCategory: VEHICLE_CATEGORIES[0],
    accidentType: ACCIDENT_TYPES[0],
    weatherConditions: WEATHER_CONDITIONS[0],
    roadConditions: ROAD_CONDITIONS[0],
    vehiclesInvolved: 2,
    injuredCount: 1,
    fatalityCount: 0,
    description: '',
    reportStatus: 'Submitted',
    reportingOfficer: user.fullName,
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (editingRecord) {
      setForm({
        accidentId: editingRecord.accidentId,
        stateName: TAMIL_NADU_STATE.name,
        adminDistrictId: editingRecord.adminDistrictId,
        policeStationId: editingRecord.policeStationId,
        accidentDate: editingRecord.accidentDate,
        accidentTime: editingRecord.accidentTime,
        accidentLocation: editingRecord.accidentLocation,
        vehicleCategory: editingRecord.vehicleCategory,
        accidentType: editingRecord.accidentType,
        weatherConditions: editingRecord.weatherConditions,
        roadConditions: editingRecord.roadConditions,
        vehiclesInvolved: editingRecord.vehiclesInvolved,
        injuredCount: editingRecord.injuredCount,
        fatalityCount: editingRecord.fatalityCount,
        description: editingRecord.description,
        reportStatus: editingRecord.reportStatus,
        reportingOfficer: editingRecord.reportingOfficer,
      });
      setErrors({});
      setFeedback(null);
    } else {
      const distId = defaultDistrict;
      setForm({
        accidentId: generateAccidentId(distId, today, existingRecords),
        stateName: TAMIL_NADU_STATE.name,
        adminDistrictId: distId,
        policeStationId: getDefaultStation(distId),
        accidentDate: today,
        accidentTime: '10:30',
        accidentLocation: '',
        vehicleCategory: VEHICLE_CATEGORIES[0],
        accidentType: ACCIDENT_TYPES[0],
        weatherConditions: WEATHER_CONDITIONS[0],
        roadConditions: ROAD_CONDITIONS[0],
        vehiclesInvolved: 2,
        injuredCount: 1,
        fatalityCount: 0,
        description: '',
        reportStatus: 'Submitted',
        reportingOfficer: user.fullName,
      });
    }
  }, [editingRecord, user]);

  // Auto-update generated Accident ID when district or date changes during creation
  useEffect(() => {
    if (!editingRecord) {
      setForm((prev) => ({
        ...prev,
        accidentId: generateAccidentId(prev.adminDistrictId, prev.accidentDate, existingRecords),
      }));
    }
  }, [form.adminDistrictId, form.accidentDate, editingRecord, existingRecords]);

  const stationsForDistrict = useMemo(
    () => POLICE_STATIONS.filter((s) => s.adminDistrictId === form.adminDistrictId),
    [form.adminDistrictId]
  );

  const selectedStation = useMemo(
    () => POLICE_STATIONS.find((s) => s.id === form.policeStationId) || null,
    [form.policeStationId]
  );

  const hierarchyChain = useMemo(
    () => (selectedStation ? getPoliceHierarchyChain(selectedStation.circleId) : []),
    [selectedStation]
  );

  function handleChange(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'adminDistrictId') {
        const firstStation = POLICE_STATIONS.find((s) => s.adminDistrictId === value);
        next.policeStationId = firstStation ? firstStation.id : '';
      }
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function validate() {
    const e = {};
    if (!form.adminDistrictId) e.adminDistrictId = 'Please select a district.';
    if (!form.policeStationId) e.policeStationId = 'Please select a police station.';
    if (!form.accidentDate) e.accidentDate = 'Accident date is required.';
    if (!form.accidentTime) e.accidentTime = 'Accident time is required.';
    if (!form.accidentLocation.trim() || form.accidentLocation.trim().length < 4) {
      e.accidentLocation = 'Enter a specific road, junction, or highway landmark (min 4 characters).';
    }
    if (Number(form.vehiclesInvolved) < 1) {
      e.vehiclesInvolved = 'At least 1 vehicle must be involved.';
    }
    if (Number(form.injuredCount) < 0) e.injuredCount = 'Injured count cannot be negative.';
    if (Number(form.fatalityCount) < 0) e.fatalityCount = 'Fatality count cannot be negative.';
    if (!form.description.trim() || form.description.trim().length < 10) {
      e.description = 'Provide a concise incident summary (min 10 characters).';
    }
    if (!form.reportingOfficer.trim()) {
      e.reportingOfficer = 'Reporting officer name is required.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setFeedback(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (editingRecord) {
        await onUpdateExisting(editingRecord.id, {
          adminDistrictId: form.adminDistrictId,
          policeStationId: form.policeStationId,
          accidentDate: form.accidentDate,
          accidentTime: form.accidentTime,
          accidentLocation: form.accidentLocation.trim(),
          vehicleCategory: form.vehicleCategory,
          accidentType: form.accidentType,
          weatherConditions: form.weatherConditions,
          roadConditions: form.roadConditions,
          vehiclesInvolved: Number(form.vehiclesInvolved),
          injuredCount: Number(form.injuredCount),
          fatalityCount: Number(form.fatalityCount),
          description: form.description.trim(),
          reportStatus: form.reportStatus,
          reportingOfficer: form.reportingOfficer.trim(),
        });
        setFeedback({
          type: 'success',
          message: `Accident record ${form.accidentId} updated and logged to audit history.`,
        });
      } else {
        await onSaveNew({
          accidentId: form.accidentId,
          adminDistrictId: form.adminDistrictId,
          policeStationId: form.policeStationId,
          accidentDate: form.accidentDate,
          accidentTime: form.accidentTime,
          accidentLocation: form.accidentLocation.trim(),
          vehicleCategory: form.vehicleCategory,
          accidentType: form.accidentType,
          weatherConditions: form.weatherConditions,
          roadConditions: form.roadConditions,
          vehiclesInvolved: Number(form.vehiclesInvolved),
          injuredCount: Number(form.injuredCount),
          fatalityCount: Number(form.fatalityCount),
          description: form.description.trim(),
          reportStatus: form.reportStatus,
          reportingOfficer: form.reportingOfficer.trim(),
        });
        setFeedback({
          type: 'success',
          message: `New accident record ${form.accidentId} registered successfully and added to audit history.`,
        });
        setForm((prev) => ({
          ...prev,
          accidentLocation: '',
          description: '',
        }));
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save record.' });
    } finally {
      setSubmitting(false);
    }
  }

  const districtLocked = user.role !== 'state_admin';
  const stationLocked = user.role === 'station_officer';

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg sm:text-xl font-display font-bold text-navy-950 flex items-center gap-2">
              <FilePlus2 className="w-5 h-5 text-navy-700" />
              {editingRecord ? `Update Accident Record (${editingRecord.accidentId})` : 'Register New Road Accident'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Official Tamil Nadu Police Traffic Accident Entry Form &bull; Fictional Demo Data Only
            </p>
          </div>
          {editingRecord && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel Edit &amp; Switch to New Entry
            </button>
          )}
        </div>

        {/* Privacy Notice */}
        <div className="mb-5 rounded-lg bg-navy-50 border border-navy-200 px-4 py-3 text-xs text-navy-900 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-navy-700 shrink-0 mt-0.5" />
          <p>
            <strong>Privacy Compliance:</strong> Record only operational traffic &amp; road safety parameters. Do not
            collect unnecessary personal information (such as phone numbers, Aadhaar IDs, or private addresses).
          </p>
        </div>

        {feedback && (
          <div
            className={`mb-5 rounded-lg px-4 py-3 text-sm flex items-start gap-2.5 border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Row 1: ID, State, District, Police Station */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Accident ID (Auto-Generated)
              </label>
              <input
                type="text"
                value={form.accidentId}
                readOnly
                className="w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-mono font-semibold text-navy-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
              <input
                type="text"
                value={form.stateName}
                readOnly
                className="w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Administrative District *
              </label>
              <select
                value={form.adminDistrictId}
                disabled={districtLocked}
                onChange={(e) => handleChange('adminDistrictId', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100 focus:border-navy-600 outline-none"
              >
                {ADMIN_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.number}. {d.name}
                  </option>
                ))}
              </select>
              {errors.adminDistrictId && <p className="text-xs text-red-600 mt-1">{errors.adminDistrictId}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Police Station *
              </label>
              <select
                value={form.policeStationId}
                disabled={stationLocked}
                onChange={(e) => handleChange('policeStationId', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100 focus:border-navy-600 outline-none"
              >
                {stationsForDistrict.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {errors.policeStationId && <p className="text-xs text-red-600 mt-1">{errors.policeStationId}</p>}
            </div>
          </div>

          {/* Live Police Jurisdiction Chain Display (non-1:1 demo!) */}
          {selectedStation && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 text-slate-700">
                <Info className="w-3.5 h-3.5 text-navy-700 shrink-0" />
                <span className="font-semibold text-navy-900">Police Command Chain:</span>
                <span>Tamil Nadu</span>
                {hierarchyChain.map((u) => (
                  <React.Fragment key={u.id}>
                    <span className="text-slate-400">&rarr;</span>
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-medium">
                      {u.name}
                    </span>
                  </React.Fragment>
                ))}
                <span className="text-slate-400">&rarr;</span>
                <span className="px-2 py-0.5 rounded bg-navy-900 text-white font-semibold">
                  {selectedStation.name}
                </span>
              </div>
              {selectedStation.jurisdictionNote && (
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Jurisdiction Note: {selectedStation.jurisdictionNote}
                </p>
              )}
            </div>
          )}

          {/* Row 2: Date, Time, Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Accident Date *</label>
              <input
                type="date"
                value={form.accidentDate}
                onChange={(e) => handleChange('accidentDate', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 outline-none"
              />
              {errors.accidentDate && <p className="text-xs text-red-600 mt-1">{errors.accidentDate}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Accident Time *</label>
              <input
                type="time"
                value={form.accidentTime}
                onChange={(e) => handleChange('accidentTime', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 outline-none"
              />
              {errors.accidentTime && <p className="text-xs text-red-600 mt-1">{errors.accidentTime}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Accident Location / Road / Junction *
              </label>
              <input
                type="text"
                value={form.accidentLocation}
                onChange={(e) => handleChange('accidentLocation', e.target.value)}
                placeholder="e.g. Kathipara Flyover Loop, Guindy"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 outline-none"
              />
              {errors.accidentLocation && <p className="text-xs text-red-600 mt-1">{errors.accidentLocation}</p>}
            </div>
          </div>

          {/* Row 3: Vehicle, Accident Type, Weather, Road */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Category *</label>
              <select
                value={form.vehicleCategory}
                onChange={(e) => handleChange('vehicleCategory', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-navy-600 outline-none"
              >
                {VEHICLE_CATEGORIES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Accident Type *</label>
              <select
                value={form.accidentType}
                onChange={(e) => handleChange('accidentType', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-navy-600 outline-none"
              >
                {ACCIDENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Weather Conditions *</label>
              <select
                value={form.weatherConditions}
                onChange={(e) => handleChange('weatherConditions', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-navy-600 outline-none"
              >
                {WEATHER_CONDITIONS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Road Conditions *</label>
              <select
                value={form.roadConditions}
                onChange={(e) => handleChange('roadConditions', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-navy-600 outline-none"
              >
                {ROAD_CONDITIONS.map((rc) => (
                  <option key={rc} value={rc}>
                    {rc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 4: Counts, Status, Reporting Officer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicles Involved *</label>
              <input
                type="number"
                min={1}
                value={form.vehiclesInvolved}
                onChange={(e) => handleChange('vehiclesInvolved', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 outline-none"
              />
              {errors.vehiclesInvolved && <p className="text-xs text-red-600 mt-1">{errors.vehiclesInvolved}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Injured Persons *</label>
              <input
                type="number"
                min={0}
                value={form.injuredCount}
                onChange={(e) => handleChange('injuredCount', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 outline-none"
              />
              {errors.injuredCount && <p className="text-xs text-red-600 mt-1">{errors.injuredCount}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fatalities *</label>
              <input
                type="number"
                min={0}
                value={form.fatalityCount}
                onChange={(e) => handleChange('fatalityCount', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 outline-none"
              />
              {errors.fatalityCount && <p className="text-xs text-red-600 mt-1">{errors.fatalityCount}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Report Status *</label>
              <select
                value={form.reportStatus}
                onChange={(e) => handleChange('reportStatus', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-navy-600 outline-none"
              >
                {REPORT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reporting Officer *</label>
              <input
                type="text"
                value={form.reportingOfficer}
                onChange={(e) => handleChange('reportingOfficer', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 outline-none"
              />
              {errors.reportingOfficer && <p className="text-xs text-red-600 mt-1">{errors.reportingOfficer}</p>}
            </div>
          </div>

          {/* Row 5: Incident Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Incident Description (Operational Summary) *
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Describe traffic conditions, road geometry, response actions taken (no private personal details)..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 outline-none"
            />
            {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description}</p>}
          </div>

          {/* Action Buttons: Save / Update */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
            {editingRecord && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white text-sm font-semibold shadow-xs transition"
            >
              <Save className="w-4 h-4" />
              {submitting
                ? 'Saving...'
                : editingRecord
                ? 'Update Accident Record'
                : 'Save Accident Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
