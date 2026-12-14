import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck,
  Save,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  CHENNAI_GENERAL_AREAS,
  POLICE_STATIONS,
  getDistrictName,
  getPoliceHierarchyChain,
  getStationById,
} from '../../data/tamilNaduHierarchy';
import {
  ACCIDENT_TYPES,
  ROAD_CONDITIONS,
  ROAD_TYPES,
  VEHICLE_CATEGORIES,
  WEATHER_CONDITIONS,
  computeSeverity,
} from '../../data/demoDataset';
import { useAuth } from '../../context/AuthContext';
import { usePoliceData } from '../../components/police/PoliceLayout';
import {
  createPoliceAccidentRecord,
  generateNewAccidentCodes,
  updatePoliceAccidentRecord,
} from '../../services/dataService';

const todayStr = () => new Date().toISOString().slice(0, 10);

const accidentSchema = z.object({
  adminDistrictId: z.string().min(1, 'District is required'),
  policeStationId: z.string().min(1, 'Police station is required'),
  accidentDate: z
    .string()
    .min(1, 'Accident date is required')
    .refine((val) => val <= todayStr(), 'Future accident dates are not allowed'),
  accidentTime: z.string().min(1, 'Accident time is required'),
  generalLocation: z.string().min(3, 'Enter a general area or landmark (min 3 characters)'),
  roadName: z.string().min(3, 'Enter road or corridor name (min 3 characters)'),
  roadType: z.string().min(1, 'Road type is required'),
  vehicleCategories: z.array(z.string()).min(1, 'Select at least one vehicle category'),
  accidentType: z.string().min(1, 'Accident type is required'),
  weatherConditions: z.string().min(1, 'Weather condition is required'),
  roadConditions: z.string().min(1, 'Road condition is required'),
  vehiclesInvolved: z.coerce.number().int().min(1, 'At least 1 vehicle must be involved'),
  injuredCount: z.coerce.number().int().min(0, 'Cannot be negative'),
  fatalityCount: z.coerce.number().int().min(0, 'Cannot be negative'),
  internalDescription: z.string().min(10, 'Internal police summary must be at least 10 characters'),
  publicSummary: z.string().min(10, 'Privacy-safe public summary must be at least 10 characters'),
  correctionReason: z.string().optional(),
});

const STEPS = [
  '1. Location & Basic Info',
  '2. Accident & Vehicles',
  '3. Casualties & Summaries',
  '4. Review & Submit',
];

export default function PoliceMultiStepFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { user, authMode } = useAuth();
  const { records, syncAllData } = usePoliceData();

  const editingRecord = useMemo(
    () => (isEditMode ? records.find((r) => r.id === id) : null),
    [isEditMode, id, records]
  );

  const [step, setStep] = useState(0);
  const [submitError, setSubmitError] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const defaultDist = user.adminDistrictId || 'dist-chennai';
  const defaultStation =
    user.policeStationId ||
    POLICE_STATIONS.find((s) => s.adminDistrictId === defaultDist)?.id ||
    'ps-chn-anna-nagar';

  const generatedCodes = useMemo(
    () => generateNewAccidentCodes(defaultDist, todayStr(), records.length),
    [defaultDist, records.length]
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(accidentSchema),
    defaultValues: {
      adminDistrictId: defaultDist,
      policeStationId: defaultStation,
      accidentDate: todayStr(),
      accidentTime: '10:30',
      generalLocation: '',
      roadName: '',
      roadType: ROAD_TYPES[0],
      vehicleCategories: ['Two-Wheeler'],
      accidentType: ACCIDENT_TYPES[0],
      weatherConditions: WEATHER_CONDITIONS[0],
      roadConditions: ROAD_CONDITIONS[0],
      vehiclesInvolved: 2,
      injuredCount: 1,
      fatalityCount: 0,
      internalDescription: '',
      publicSummary: '',
      correctionReason: '',
    },
  });

  useEffect(() => {
    if (editingRecord) {
      reset({
        adminDistrictId: editingRecord.adminDistrictId,
        policeStationId: editingRecord.policeStationId,
        accidentDate: editingRecord.accidentDate,
        accidentTime: editingRecord.accidentTime,
        generalLocation: editingRecord.generalLocation,
        roadName: editingRecord.roadName,
        roadType: editingRecord.roadType,
        vehicleCategories: editingRecord.vehicleCategories || ['Two-Wheeler'],
        accidentType: editingRecord.accidentType,
        weatherConditions: editingRecord.weatherConditions,
        roadConditions: editingRecord.roadConditions,
        vehiclesInvolved: editingRecord.vehiclesInvolved,
        injuredCount: editingRecord.injuredCount,
        fatalityCount: editingRecord.fatalityCount,
        internalDescription: editingRecord.internalDescription,
        publicSummary: editingRecord.publicSummary,
        correctionReason: '',
      });
    }
  }, [editingRecord, reset]);

  // Unsaved changes guard
  useEffect(() => {
    const handler = (e) => {
      if (isDirty && !submittedResult) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty, submittedResult]);

  const values = watch();
  const computedSeverity = computeSeverity(Number(values.fatalityCount || 0), Number(values.injuredCount || 0));
  const selectedStation = getStationById(values.policeStationId);
  const hierarchyChain = selectedStation ? getPoliceHierarchyChain(selectedStation.circleId) : [];
  const policeZoneName = hierarchyChain.find((c) => c.unitType === 'zone')?.name || 'Metropolitan Zone';

  const stationsForDistrict = POLICE_STATIONS.filter((s) => s.adminDistrictId === values.adminDistrictId);

  function toggleVehicleCategory(cat) {
    const cur = values.vehicleCategories || [];
    const next = cur.includes(cat) ? cur.filter((c) => c !== cat) : [...cur, cat];
    setValue('vehicleCategories', next, { shouldDirty: true, shouldValidate: true });
  }

  async function goNextStep() {
    const stepFields = [
      ['adminDistrictId', 'policeStationId', 'accidentDate', 'accidentTime', 'generalLocation', 'roadName', 'roadType'],
      ['vehicleCategories', 'accidentType', 'weatherConditions', 'roadConditions', 'vehiclesInvolved'],
      ['injuredCount', 'fatalityCount', 'internalDescription', 'publicSummary'],
    ];
    const ok = await trigger(stepFields[step]);
    if (ok) setStep((s) => Math.min(3, s + 1));
  }

  async function onFormSubmit(data, submitForApproval, publishDirectly = false) {
    setSubmitError('');
    if (isEditMode && (!data.correctionReason || data.correctionReason.trim().length < 5)) {
      setSubmitError('Please provide a Reason for Correction (min 5 characters) before saving.');
      setStep(2);
      return;
    }

    setSubmitting(true);
    try {
      if (isEditMode && editingRecord) {
        const res = await updatePoliceAccidentRecord(
          editingRecord.id,
          data,
          data.correctionReason,
          editingRecord.version,
          user,
          authMode,
          publishDirectly
        );
        await syncAllData();
        setSubmittedResult({
          accidentId: res.record.accidentId,
          status: res.record.workflowStatus,
          date: res.record.accidentDate,
          id: res.record.id,
          revisionCreated: res.revisionCreated,
        });
      } else {
        const created = await createPoliceAccidentRecord(
          {
            ...data,
            accidentId: generatedCodes.accidentId,
            publicId: generatedCodes.publicId,
          },
          user,
          authMode,
          submitForApproval
        );
        await syncAllData();
        setSubmittedResult({
          accidentId: created.accidentId,
          status: created.workflowStatus,
          date: created.accidentDate,
          id: created.id,
          revisionCreated: false,
        });
      }
    } catch (err) {
      setSubmitError(err.message || 'Failed to save accident report.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedResult) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-emerald-200 p-8 shadow-sm text-center space-y-5">
        <CheckCircle2 className="w-14 h-14 text-[#16A34A] mx-auto" />
        <h2 className="text-2xl font-display font-bold text-[#071B36]">
          {submittedResult.revisionCreated
            ? 'Proposed correction submitted for review.'
            : 'Accident report submitted successfully.'}
        </h2>
        <div className="bg-[#F4F7FB] rounded-xl p-4 border border-slate-200 text-xs sm:text-sm grid grid-cols-3 gap-3 text-left">
          <div>
            <span className="text-[#64748B] block text-[11px] uppercase font-bold">Accident ID</span>
            <span className="font-mono font-bold text-[#071B36]">{submittedResult.accidentId}</span>
          </div>
          <div>
            <span className="text-[#64748B] block text-[11px] uppercase font-bold">Submission Date</span>
            <span className="font-semibold">{submittedResult.date}</span>
          </div>
          <div>
            <span className="text-[#64748B] block text-[11px] uppercase font-bold">Current Status</span>
            <span className="font-semibold text-[#2563EB]">{submittedResult.status}</span>
          </div>
        </div>
        {submittedResult.revisionCreated && (
          <p className="text-xs text-[#64748B]">
            Because this record was already published, the previously approved public summary remains visible until a
            reviewer approves this correction.
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to={`/police/accidents/${submittedResult.id}`}
            className="px-4 py-2.5 rounded-xl bg-[#071B36] text-white text-xs sm:text-sm font-semibold"
          >
            View Report
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmittedResult(null);
              setStep(0);
              reset();
              navigate('/police/accidents/new');
            }}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold"
          >
            Add Another Accident
          </button>
        </div>
      </div>
    );
  }

  const districtLocked = user.role !== 'state_admin';
  const stationLocked = user.role === 'station_officer';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-display font-bold text-[#071B36]">
              {isEditMode
                ? `Edit Accident Record (${editingRecord?.accidentId || id})`
                : 'Multi-Step Accident Registration'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Jurisdiction locked to authenticated officer &bull; Fictional Demo System
            </p>
          </div>
          <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-[#eef3fa] text-[#071B36]">
            {isEditMode ? editingRecord?.accidentId : generatedCodes.accidentId}
          </span>
        </div>

        {/* Step Progress Indicator */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => idx < step && setStep(idx)}
              className={`px-3 py-2.5 rounded-xl text-left text-xs font-semibold border transition ${
                step === idx
                  ? 'bg-[#071B36] text-white border-[#071B36]'
                  : idx < step
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-slate-50 text-[#64748B] border-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {submitError && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm text-[#DC2626] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={(e) => e.preventDefault()} className="space-y-5">
          {/* STEP 1: LOCATION & BASIC INFO */}
          {step === 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">State</label>
                <input type="text" readOnly value="Tamil Nadu" className="w-full rounded-xl border border-slate-300 bg-slate-100 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Police Zone</label>
                <input type="text" readOnly value={policeZoneName} className="w-full rounded-xl border border-slate-300 bg-slate-100 px-3 py-2 text-sm" />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Administrative District *</label>
                <input
                  type="text"
                  readOnly
                  value="Chennai (Tamil Nadu)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-slate-100 font-semibold text-[#071B36]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Chennai Police Station *</label>
                <select
                  {...register('policeStationId')}
                  disabled={stationLocked}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100"
                >
                  {stationsForDistrict.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                {errors.policeStationId && <p className="text-xs text-[#DC2626] mt-1">{errors.policeStationId.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Accident Date *</label>
                <input type="date" max={todayStr()} {...register('accidentDate')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                {errors.accidentDate && <p className="text-xs text-[#DC2626] mt-1">{errors.accidentDate.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Accident Time *</label>
                <input type="time" {...register('accidentTime')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                {errors.accidentTime && <p className="text-xs text-[#DC2626] mt-1">{errors.accidentTime.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Chennai Area / General Location *</label>
                <input
                  type="text"
                  list="chennai-areas-list"
                  {...register('generalLocation')}
                  placeholder="e.g. Anna Nagar, Guindy, T Nagar"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <datalist id="chennai-areas-list">
                  {CHENNAI_GENERAL_AREAS.map((a) => (
                    <option key={a.id} value={a.name} />
                  ))}
                </datalist>
                {errors.generalLocation && <p className="text-xs text-[#DC2626] mt-1">{errors.generalLocation.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Road Name / Corridor *</label>
                <input type="text" {...register('roadName')} placeholder="e.g. 2nd Avenue Roundtana" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                {errors.roadName && <p className="text-xs text-[#DC2626] mt-1">{errors.roadName.message}</p>}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Road Type *</label>
                <select {...register('roadType')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
                  {ROAD_TYPES.map((rt) => <option key={rt} value={rt}>{rt}</option>)}
                </select>
              </div>
            </div>
          )}

          {/* STEP 2: ACCIDENT & VEHICLES */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-2">
                  Vehicle Categories Involved (Select one or more) *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {VEHICLE_CATEGORIES.map((vc) => {
                    const checked = (values.vehicleCategories || []).includes(vc);
                    return (
                      <button
                        key={vc}
                        type="button"
                        onClick={() => toggleVehicleCategory(vc)}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition ${
                          checked
                            ? 'bg-[#eef3fa] border-[#2563EB] text-[#071B36]'
                            : 'bg-white border-slate-300 text-[#64748B]'
                        }`}
                      >
                        {checked ? '✓ ' : ''}
                        {vc}
                      </button>
                    );
                  })}
                </div>
                {errors.vehicleCategories && <p className="text-xs text-[#DC2626] mt-1">{errors.vehicleCategories.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Accident Type *</label>
                  <select {...register('accidentType')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
                    {ACCIDENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Number of Vehicles Involved *</label>
                  <input type="number" min={1} {...register('vehiclesInvolved')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  {errors.vehiclesInvolved && <p className="text-xs text-[#DC2626] mt-1">{errors.vehiclesInvolved.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Weather Conditions *</label>
                  <select {...register('weatherConditions')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
                    {WEATHER_CONDITIONS.map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Road Conditions *</label>
                  <select {...register('roadConditions')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
                    {ROAD_CONDITIONS.map((rc) => <option key={rc} value={rc}>{rc}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: CASUALTIES & DESCRIPTIONS */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Injured Persons *</label>
                  <input type="number" min={0} step={1} {...register('injuredCount')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  {errors.injuredCount && <p className="text-xs text-[#DC2626] mt-1">{errors.injuredCount.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Fatalities *</label>
                  <input type="number" min={0} step={1} {...register('fatalityCount')} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  {errors.fatalityCount && <p className="text-xs text-[#DC2626] mt-1">{errors.fatalityCount.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Auto-Calculated Severity</label>
                  <div className="rounded-xl border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-bold text-[#071B36]">
                    {computedSeverity}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs text-[#14213D] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
                <span>Reporting Officer automatically linked: <strong>{user.fullName}</strong> ({user.badgeNumber}). Do not enter personal phone numbers, Aadhaar, or victim names.</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Internal Police Description (Confidential) *</label>
                <textarea rows={3} {...register('internalDescription')} placeholder="Station operational notes and traffic clearance details..." className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                {errors.internalDescription && <p className="text-xs text-[#DC2626] mt-1">{errors.internalDescription.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] uppercase mb-1">Privacy-Safe Public Summary *</label>
                <textarea rows={2} {...register('publicSummary')} placeholder="e.g. Two vehicles were involved in a road collision in Anna Nagar." className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                {errors.publicSummary && <p className="text-xs text-[#DC2626] mt-1">{errors.publicSummary.message}</p>}
              </div>

              {isEditMode && (
                <div>
                  <label className="block text-xs font-bold text-[#DC2626] uppercase mb-1">Reason for Correction (Required for Audit) *</label>
                  <input type="text" {...register('correctionReason')} placeholder="e.g. Updated injured count after hospital discharge verification" className="w-full rounded-xl border border-red-300 px-3 py-2 text-sm" />
                </div>
              )}
            </div>
          )}

          {/* STEP 4: REVIEW & SUBMIT */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F4F7FB] border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <p><strong>District:</strong> {getDistrictName(values.adminDistrictId)}</p>
                <p><strong>Police Station:</strong> {selectedStation?.name}</p>
                <p><strong>Date &amp; Time:</strong> {values.accidentDate} at {values.accidentTime}</p>
                <p><strong>Location:</strong> {values.generalLocation} ({values.roadName})</p>
                <p><strong>Vehicles:</strong> {(values.vehicleCategories || []).join(', ')} ({values.vehiclesInvolved})</p>
                <p><strong>Type / Severity:</strong> {values.accidentType} &bull; <strong>{computedSeverity}</strong></p>
                <p><strong>Injured / Fatalities:</strong> {values.injuredCount} Injured, {values.fatalityCount} Fatal</p>
                <p><strong>Weather / Road:</strong> {values.weatherConditions} / {values.roadConditions}</p>
                <p className="sm:col-span-2"><strong>Public Summary:</strong> {values.publicSummary}</p>
                <p className="sm:col-span-2"><strong>Internal Description:</strong> {values.internalDescription}</p>
              </div>
              {editingRecord?.isPublished && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  Note: Because this record is already published, saving edits will create a <strong>Proposed Revision</strong> for District/State approval while keeping the current public summary intact.
                </p>
              )}
            </div>
          )}

          {/* Step Navigation & Action Buttons */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {step > 0 && (
                <button type="button" onClick={() => setStep((s) => s - 1)} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold">
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
              )}
              <button type="button" onClick={() => navigate('/police/accidents')} className="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-[#64748B]">
                Cancel
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {step < 3 ? (
                <button type="button" onClick={goNextStep} className="inline-flex items-center gap-1 px-5 py-2.5 rounded-xl bg-[#071B36] hover:bg-[#123B70] text-white text-xs sm:text-sm font-semibold">
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => setStep(0)} className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold">
                    Edit Information
                  </button>
                  {!isEditMode && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmit((d) => onFormSubmit(d, false))}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#071B36] text-[#071B36] text-xs sm:text-sm font-semibold"
                    >
                      <Save className="w-4 h-4" /> Save Draft
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmit((d) => onFormSubmit(d, true, false))}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold"
                  >
                    {isEditMode ? <FileCheck className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                    {submitting ? 'Processing...' : isEditMode ? 'Save Revision / Update' : 'Submit for Approval'}
                  </button>
                  {isEditMode && user.permissions?.canPublish && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmit((d) => onFormSubmit(d, true, true))}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {submitting ? 'Publishing...' : 'Update & Publish to Public Portal'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
