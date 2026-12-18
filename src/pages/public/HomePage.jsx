import React, { useMemo, useState } from 'react';
import {
  Activity,
  Ambulance,
  CarFront,
  CloudRain,
  HeartPulse,
  MapPin,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Skull,
  Smartphone,
  TrendingDown,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { CHENNAI_GENERAL_AREAS, POLICE_STATIONS } from '../../data/tamilNaduHierarchy';
import { useLanguage } from '../../context/LanguageContext';
import { usePublicData } from '../../context/PublicDataContext';
import AnimatedCounter from '../../components/common/AnimatedCounter';
import ChennaiHeroMap from '../../components/maps/ChennaiHeroMap';

export default function HomePage() {
  const { t, getLocalizedDistrictName } = useLanguage();
  const { records, loading } = usePublicData();

  const [recPage, setRecPage] = useState(1);

  const chennaiStationsCount = useMemo(
    () => POLICE_STATIONS.filter((s) => s.adminDistrictId === 'dist-chennai').length,
    []
  );

  const areaStatsMap = useMemo(() => {
    const map = new Map();
    CHENNAI_GENERAL_AREAS.forEach((a) => {
      map.set(a.name, { accidents: 0, fatalities: 0, injuries: 0, recent2026: 0, prev2025: 0 });
    });
    records.forEach((r) => {
      const key = r.generalLocation;
      if (!map.has(key)) {
        map.set(key, { accidents: 0, fatalities: 0, injuries: 0, recent2026: 0, prev2025: 0 });
      }
      const entry = map.get(key);
      entry.accidents += 1;
      entry.fatalities += r.fatalityCount || 0;
      entry.injuries += r.injuredCount || 0;
      if (r.accidentDate.startsWith('2026')) entry.recent2026 += 1;
      if (r.accidentDate.startsWith('2025')) entry.prev2025 += 1;
    });
    return map;
  }, [records]);

  const chennaiKpis = useMemo(() => {
    const totalAcc = records.length;
    const totalFat = records.reduce((s, r) => s + (r.fatalityCount || 0), 0);
    const totalInj = records.reduce((s, r) => s + (r.injuredCount || 0), 0);

    const acc2026 = records.filter((r) => r.accidentDate.startsWith('2026')).length;
    const acc2025 = records.filter((r) => r.accidentDate.startsWith('2025')).length;
    const fat2026 = records.filter((r) => r.accidentDate.startsWith('2026')).reduce((s, r) => s + (r.fatalityCount || 0), 0);
    const fat2025 = records.filter((r) => r.accidentDate.startsWith('2025')).reduce((s, r) => s + (r.fatalityCount || 0), 0);
    const inj2026 = records.filter((r) => r.accidentDate.startsWith('2026')).reduce((s, r) => s + (r.injuredCount || 0), 0);
    const inj2025 = records.filter((r) => r.accidentDate.startsWith('2025')).reduce((s, r) => s + (r.injuredCount || 0), 0);

    const pctDiff = (cur, prev) => (prev > 0 ? Number((((cur - prev) / prev) * 100).toFixed(1)) : 0);

    return {
      totalAcc,
      totalFat,
      totalInj,
      accDelta: pctDiff(acc2026, acc2025),
      fatDelta: pctDiff(fat2026, fat2025),
      injDelta: pctDiff(inj2026, inj2025),
    };
  }, [records]);

  const filteredPublicRecords = records;

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filteredPublicRecords.length / pageSize));
  const safePage = Math.min(recPage, totalPages);
  const visibleRecords = filteredPublicRecords.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative bg-[#071B36] text-white overflow-hidden">
        <svg className="absolute inset-0 w-full h-full opacity-15 pointer-events-none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <pattern id="roadGrid" width="80" height="80" patternUnits="userSpaceOnUse">
              <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#60A5FA" strokeWidth="0.6" />
              <circle cx="0" cy="0" r="2" fill="#0D9488" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#roadGrid)" />
        </svg>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-teal-300 text-xs font-bold tracking-wider uppercase">
              <ShieldCheck className="w-4 h-4" />
              {t.hero.eyebrow}
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold leading-tight tracking-tight">
              {t.hero.titleBefore}
              <span className="text-[#38BDF8]">{t.hero.titleHighlight}</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
              {t.hero.subtitle}
            </p>
          </div>

          <div className="lg:col-span-6">
            <ChennaiHeroMap areaStatsMap={areaStatsMap} />
          </div>
        </div>
      </section>

      {/* 4 ANIMATED CHENNAI KPI CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-7 relative z-20">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                title: t.stats.totalAccidents,
                value: chennaiKpis.totalAcc,
                desc: t.stats.accidentsDesc,
                delta: chennaiKpis.accDelta,
                icon: Activity,
                iconBg: 'bg-blue-50 text-[#2563EB]',
                range: 'Chennai • Jan 2023 – Dec 2026',
              },
              {
                title: t.stats.totalFatalities,
                value: chennaiKpis.totalFat,
                desc: t.stats.fatalitiesDesc,
                delta: chennaiKpis.fatDelta,
                icon: Skull,
                iconBg: 'bg-red-50 text-[#DC2626]',
                range: 'Chennai • Jan 2023 – Dec 2026',
              },
              {
                title: t.stats.totalInjured,
                value: chennaiKpis.totalInj,
                desc: t.stats.injuredDesc,
                delta: chennaiKpis.injDelta,
                icon: HeartPulse,
                iconBg: 'bg-amber-50 text-[#EA8A15]',
                range: 'Chennai • Jan 2023 – Dec 2026',
              },
              {
                title: t.stats.districtsCovered,
                value: CHENNAI_GENERAL_AREAS.length,
                desc: t.stats.districtsDesc,
                delta: null,
                icon: MapPin,
                iconBg: 'bg-teal-50 text-[#0D9488]',
                range: `${chennaiStationsCount} Chennai Traffic Stations`,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">{card.title}</p>
                    <div className={`p-2 rounded-xl ${card.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="mt-2 text-3xl font-display font-extrabold text-[#071B36]">
                    <AnimatedCounter value={card.value} />
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">{card.desc}</p>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{card.range}</span>
                    {card.delta !== null && (
                      <span className={`inline-flex items-center gap-0.5 font-semibold ${card.delta > 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>
                        {card.delta > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {card.delta > 0 ? `+${card.delta}%` : `${card.delta}%`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* RUNNING EMERGENCY AMBULANCE & ROAD SAFETY TICKER */}
      <section
        aria-label="Emergency ambulance and road safety helpline ticker"
        className="max-w-7xl mx-auto px-4 sm:px-6 pt-6"
      >
        <div className="bg-[#071B36] text-white rounded-2xl border border-[#123B70] shadow-sm overflow-hidden flex items-stretch">
          <div className="bg-[#DC2626] px-3.5 sm:px-4 py-2.5 flex items-center gap-2 shrink-0 z-10 font-display font-bold text-[11px] sm:text-xs uppercase tracking-wider">
            <Siren className="w-4 h-4 animate-pulse shrink-0" />
            <span className="whitespace-nowrap">Emergency &amp; Road Safety</span>
          </div>

          <div className="flex-1 overflow-hidden relative flex items-center py-2.5">
            <div className="animate-safety-marquee items-center">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex items-center gap-6 px-3 whitespace-nowrap text-xs sm:text-sm">
                  <a
                    href="tel:108"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DC2626]/20 border border-red-400/40 text-red-200 hover:bg-[#DC2626] hover:text-white font-semibold transition"
                  >
                    <Ambulance className="w-3.5 h-3.5" />
                    <span>108 — 24×7 Emergency Ambulance</span>
                  </a>
                  <a
                    href="tel:112"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-300/40 text-blue-100 hover:bg-[#2563EB] font-semibold transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>112 — Unified Emergency (Police / Fire / Medical)</span>
                  </a>
                  <a
                    href="tel:103"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-500/20 border border-teal-300/40 text-teal-100 hover:bg-[#0D9488] font-semibold transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>103 — Greater Chennai Traffic Police</span>
                  </a>
                  <a
                    href="tel:1033"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/40 text-amber-100 hover:bg-amber-600 font-semibold transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>1033 — NHAI Highway Accident Helpline</span>
                  </a>
                  <a
                    href="tel:100"
                    className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white font-medium"
                  >
                    <span>100 — Police Control Room</span>
                  </a>
                  <a
                    href="tel:101"
                    className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white font-medium"
                  >
                    <span>101 — Fire &amp; Rescue</span>
                  </a>
                  <span className="text-teal-300 font-medium">
                    • Wear BIS/ISI Helmet with Chin Strap Fastened
                  </span>
                  <span className="text-sky-200 font-medium">
                    • Fasten Front &amp; Rear Seat Belts on Every Trip
                  </span>
                  <span className="text-amber-200 font-medium">
                    • Zero Mobile Phone Distraction &bull; Slow Down in Rain
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* RECENTLY PUBLISHED CHENNAI ACCIDENT INFORMATION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 space-y-5">
        <div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">{t.recordsTable.heading}</h2>
          <p className="text-sm text-[#64748B] mt-1">{t.recordsTable.subtitle}</p>
        </div>

        <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] uppercase">
              <tr>
                <th className="py-3 px-4">{t.recordsTable.date}</th>
                <th className="py-3 px-4">{t.recordsTable.location}</th>
                <th className="py-3 px-4">{t.recordsTable.vehicle}</th>
                <th className="py-3 px-4">{t.recordsTable.type}</th>
                <th className="py-3 px-4">{t.recordsTable.injured}</th>
                <th className="py-3 px-4">{t.recordsTable.fatalities}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRecords.map((r) => (
                <tr key={r.publicId} className="hover:bg-slate-50">
                  <td className="py-3 px-4 whitespace-nowrap text-[#64748B]">{r.accidentDate}</td>
                  <td className="py-3 px-4 font-semibold">{getLocalizedDistrictName(r.generalLocation, r.generalLocation)}</td>
                  <td className="py-3 px-4">{r.vehicleCategory}</td>
                  <td className="py-3 px-4">{r.accidentType}</td>
                  <td className="py-3 px-4 font-semibold text-[#EA8A15]">{r.injuredCount}</td>
                  <td className="py-3 px-4 font-semibold text-[#DC2626]">{r.fatalityCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="md:hidden space-y-3">
          {visibleRecords.map((r) => (
            <div key={r.publicId} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-sm text-[#14213D]">{r.generalLocation}, Chennai</p>
                <span className="text-xs text-[#64748B]">{r.accidentDate}</span>
              </div>
              <p className="text-xs text-[#64748B]">{r.vehicleCategory} &bull; {r.accidentType}</p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <span>
                  <strong className="text-[#DC2626]">{r.fatalityCount} Fatal</strong> &bull;{' '}
                  <strong className="text-[#EA8A15]">{r.injuredCount} Injured</strong>
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span>Showing {visibleRecords.length} of {filteredPublicRecords.length.toLocaleString('en-IN')} Chennai published records</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={safePage <= 1} onClick={() => setRecPage((p) => Math.max(1, p - 1))} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40">Previous</button>
            <span>Page {safePage} / {totalPages}</span>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setRecPage((p) => Math.min(totalPages, p + 1))} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>

      {/* VERIFIED EMERGENCY HELPLINES & ROAD SAFETY AWARENESS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#071B36]">
              {t.safety.heading}
            </h2>
            <p className="text-sm text-[#64748B] mt-1">{t.safety.subtitle}</p>
          </div>
        </div>

        {/* Highlighted Click-to-Call Emergency & Ambulance Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              number: '108',
              title: 'Emergency Ambulance',
              desc: 'Free 24×7 medical & road accident ambulance response across Chennai & Tamil Nadu.',
              accent: 'border-red-200 bg-red-50/70',
              badge: 'bg-[#DC2626] text-white',
              icon: Ambulance,
            },
            {
              number: '112',
              title: 'Unified Emergency (ERSS)',
              desc: 'Single national helpline connecting Police, Fire & Ambulance dispatch.',
              accent: 'border-blue-200 bg-blue-50/70',
              badge: 'bg-[#2563EB] text-white',
              icon: Siren,
            },
            {
              number: '103',
              title: 'Chennai Traffic Police',
              desc: 'Greater Chennai Traffic Police helpline for road incidents and traffic obstructions.',
              accent: 'border-teal-200 bg-teal-50/70',
              badge: 'bg-[#0D9488] text-white',
              icon: ShieldCheck,
            },
            {
              number: '1033',
              title: 'NHAI Highway Helpline',
              desc: '24×7 National Highway road accident medical & patrol assistance.',
              accent: 'border-amber-200 bg-amber-50/70',
              badge: 'bg-[#EA8A15] text-white',
              icon: PhoneCall,
            },
          ].map((em) => {
            const Icon = em.icon;
            return (
              <a
                key={em.number}
                href={`tel:${em.number}`}
                className={`rounded-2xl border p-4 shadow-xs hover:shadow-md transition flex items-start gap-3 ${em.accent}`}
              >
                <div className={`px-3 py-2 rounded-xl font-display font-extrabold text-lg shrink-0 flex items-center gap-1.5 ${em.badge}`}>
                  <Icon className="w-4 h-4" />
                  {em.number}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm text-[#071B36]">{em.title}</h3>
                  <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{em.desc}</p>
                </div>
              </a>
            );
          })}
        </div>

        {/* Road Safety Guidelines Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Helmet Awareness',
              desc: 'Always wear a certified BIS/ISI helmet properly strapped on every two-wheeler trip.',
              icon: ShieldCheck,
              color: 'text-[#2563EB] bg-blue-50',
            },
            {
              title: 'Seat Belt Awareness',
              desc: 'Fasten front and rear seat belts to reduce severe impact injuries in collisions.',
              icon: UserCheck,
              color: 'text-[#0D9488] bg-teal-50',
            },
            {
              title: 'Speed Management',
              desc: 'Follow posted urban and highway speed limits, especially near schools and junctions.',
              icon: Activity,
              color: 'text-[#EA8A15] bg-amber-50',
            },
            {
              title: 'Zero Mobile Distraction',
              desc: 'Never read messages or take handheld calls while riding or driving.',
              icon: Smartphone,
              color: 'text-[#DC2626] bg-red-50',
            },
            {
              title: 'Pedestrian Safety',
              desc: 'Use marked crosswalks and yield at pedestrian crossings and bus stops.',
              icon: CarFront,
              color: 'text-[#123B70] bg-indigo-50',
            },
            {
              title: 'Responsible Driving',
              desc: 'Never drive under the influence of alcohol or fatigue; take breaks on long journeys.',
              icon: ShieldAlert,
              color: 'text-[#16A34A] bg-emerald-50',
            },
            {
              title: 'Safe Driving During Rain',
              desc: 'Reduce speed on wet Chennai roads, keep headlights on low beam, and increase braking distance.',
              icon: CloudRain,
              color: 'text-[#0284C7] bg-sky-50',
            },
            {
              title: 'Golden Hour Response',
              desc: 'Dial 108 or 112 immediately in an emergency, share the exact landmark, and keep lanes clear for ambulances.',
              icon: PhoneCall,
              color: 'text-[#DC2626] bg-red-50',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-3 font-display font-bold text-sm text-[#071B36]">{item.title}</h3>
                <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
