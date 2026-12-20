import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  Ambulance,
  ArrowRight,
  BarChart3,
  Building2,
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
import { StateAnalyticsPreviewGrid } from '../../components/public/PublicCharts';

export default function HomePage() {
  const { t } = useLanguage();
  const { records, loading } = usePublicData();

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

  return (
    <div className="bg-[#050B09]">
      {/* HERO SECTION */}
      <section className="relative bg-gradient-to-br from-[#050B09] via-[#0B1713] to-[#050B09] text-[#F5F7F6] overflow-hidden border-b border-[#263D34]">
        {/* Soft mint/emerald ambient radial glows */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#00C99A]/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-[#A6FFE0]/10 blur-3xl pointer-events-none" />

        <svg className="absolute inset-0 w-full h-full opacity-15 pointer-events-none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <pattern id="roadGrid" width="80" height="80" patternUnits="userSpaceOnUse">
              <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#263D34" strokeWidth="0.9" />
              <circle cx="0" cy="0" r="2" fill="#00C99A" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#roadGrid)" />
        </svg>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#101C18]/90 border border-[#263D34] text-[#A6FFE0] text-xs font-bold tracking-wider uppercase shadow-[0_0_24px_-10px_rgba(0,201,154,0.45)]">
              <ShieldCheck className="w-4 h-4 text-[#00C99A]" />
              {t.hero.eyebrow}
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold leading-tight tracking-tight text-[#F5F7F6]">
              {t.hero.titleBefore}
              <span className="bg-gradient-to-r from-[#A6FFE0] via-[#00C99A] to-[#A6FFE0] bg-clip-text text-transparent">
                {t.hero.titleHighlight}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#A5B5AE] max-w-xl leading-relaxed">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/accidents"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-sm font-bold shadow-[0_0_26px_-8px_rgba(0,201,154,0.75)] transition"
              >
                <MapPin className="w-4 h-4" />
                <span>Accident Records</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/police-stations"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#101C18] hover:border-[#00C99A] text-[#F5F7F6] hover:text-[#A6FFE0] border border-[#263D34] text-sm font-semibold transition"
              >
                <Building2 className="w-4 h-4 text-[#00C99A]" />
                <span>Police Station Details</span>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <ChennaiHeroMap areaStatsMap={areaStatsMap} />
          </motion.div>
        </div>
      </section>

      {/* 4 ANIMATED CHENNAI KPI CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-7 relative z-20">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-[#101C18] border border-[#263D34] animate-pulse p-5" />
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
                iconBg: 'bg-[#0B1713] border border-[#263D34] text-[#00C99A]',
                range: 'Chennai • Jan 2023 – Dec 2026',
              },
              {
                title: t.stats.totalFatalities,
                value: chennaiKpis.totalFat,
                desc: t.stats.fatalitiesDesc,
                delta: chennaiKpis.fatDelta,
                icon: Skull,
                iconBg: 'bg-red-500/15 border border-red-500/30 text-[#F87171]',
                range: 'Chennai • Jan 2023 – Dec 2026',
              },
              {
                title: t.stats.totalInjured,
                value: chennaiKpis.totalInj,
                desc: t.stats.injuredDesc,
                delta: chennaiKpis.injDelta,
                icon: HeartPulse,
                iconBg: 'bg-amber-500/15 border border-amber-500/30 text-[#FBBF24]',
                range: 'Chennai • Jan 2023 – Dec 2026',
              },
              {
                title: t.stats.districtsCovered,
                value: CHENNAI_GENERAL_AREAS.length,
                desc: t.stats.districtsDesc,
                delta: null,
                icon: MapPin,
                iconBg: 'bg-[#0B1713] border border-[#263D34] text-[#A6FFE0]',
                range: `${chennaiStationsCount} Chennai Traffic Stations`,
              },
            ].map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.06 }}
                  whileHover={{ y: -3 }}
                  className="bg-[#101C18]/95 backdrop-blur-md rounded-2xl border border-[#263D34] hover:border-[#00C99A]/55 p-5 shadow-xl transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#A5B5AE]">{card.title}</p>
                    <div className={`p-2 rounded-xl ${card.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="mt-2 text-3xl font-display font-extrabold text-[#F5F7F6]">
                    <AnimatedCounter value={card.value} />
                  </p>
                  <p className="mt-1 text-xs text-[#A5B5AE]">{card.desc}</p>
                  <div className="mt-3 pt-2.5 border-t border-[#263D34] flex items-center justify-between text-[11px]">
                    <span className="text-[#A5B5AE]">{card.range}</span>
                    {card.delta !== null && (
                      <span className={`inline-flex items-center gap-0.5 font-semibold ${card.delta > 0 ? 'text-[#F87171]' : 'text-[#00C99A]'}`}>
                        {card.delta > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {card.delta > 0 ? `+${card.delta}%` : `${card.delta}%`}
                      </span>
                    )}
                  </div>
                </motion.div>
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
        <div className="bg-[#0B1713] text-[#F5F7F6] rounded-2xl border border-[#263D34] shadow-lg overflow-hidden flex items-stretch">
          <div className="bg-[#DC2626] px-3.5 sm:px-4 py-2.5 flex items-center gap-2 shrink-0 z-10 font-display font-bold text-[11px] sm:text-xs uppercase tracking-wider text-white">
            <Siren className="w-4 h-4 animate-pulse shrink-0" />
            <span className="whitespace-nowrap">Emergency &amp; Road Safety</span>
          </div>

          <div className="flex-1 overflow-hidden relative flex items-center py-2.5">
            <div className="animate-safety-marquee items-center">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex items-center gap-6 px-3 whitespace-nowrap text-xs sm:text-sm">
                  <a
                    href="tel:108"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-400/40 text-red-200 hover:bg-[#DC2626] hover:text-white font-semibold transition"
                  >
                    <Ambulance className="w-3.5 h-3.5" />
                    <span>108 — 24×7 Emergency Ambulance</span>
                  </a>
                  <a
                    href="tel:112"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#101C18] border border-[#263D34] text-[#A6FFE0] hover:bg-[#00C99A] hover:text-[#050B09] font-semibold transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>112 — Unified Emergency (Police / Fire / Medical)</span>
                  </a>
                  <a
                    href="tel:103"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00C99A]/15 border border-[#00C99A]/40 text-[#A6FFE0] hover:bg-[#00C99A] hover:text-[#050B09] font-semibold transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>103 — Greater Chennai Traffic Police</span>
                  </a>
                  <a
                    href="tel:1033"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500 hover:text-[#050B09] font-semibold transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>1033 — NHAI Highway Accident Helpline</span>
                  </a>
                  <a
                    href="tel:100"
                    className="inline-flex items-center gap-1.5 text-[#A5B5AE] hover:text-[#A6FFE0] font-medium"
                  >
                    <span>100 — Police Control Room</span>
                  </a>
                  <a
                    href="tel:101"
                    className="inline-flex items-center gap-1.5 text-[#A5B5AE] hover:text-[#A6FFE0] font-medium"
                  >
                    <span>101 — Fire &amp; Rescue</span>
                  </a>
                  <span className="text-[#00C99A] font-medium">
                    • Wear BIS/ISI Helmet with Chin Strap Fastened
                  </span>
                  <span className="text-[#A6FFE0] font-medium">
                    • Fasten Front &amp; Rear Seat Belts on Every Trip
                  </span>
                  <span className="text-amber-300 font-medium">
                    • Zero Mobile Phone Distraction &bull; Slow Down in Rain
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ANALYTICS OVERVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101C18] border border-[#263D34] text-[#00C99A] text-[11px] font-bold uppercase tracking-wider">
              <BarChart3 className="w-3.5 h-3.5" />
              Analytics Overview
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-[#F5F7F6]">
              Chennai Traffic Intelligence &amp; Visual Trends
            </h2>
            <p className="text-sm text-[#A5B5AE] mt-1">
              Calculated directly from sanitized published Chennai demonstration records.
            </p>
          </div>
        </div>

        <StateAnalyticsPreviewGrid records={records} />
      </section>

      {/* VERIFIED EMERGENCY HELPLINES & ROAD SAFETY AWARENESS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#F5F7F6]">
              {t.safety.heading}
            </h2>
            <p className="text-sm text-[#A5B5AE] mt-1">{t.safety.subtitle}</p>
          </div>
        </div>

        {/* Highlighted Click-to-Call Emergency & Ambulance Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              number: '108',
              title: 'Emergency Ambulance',
              desc: 'Free 24×7 medical & road accident ambulance response across Chennai & Tamil Nadu.',
              accent: 'border-red-500/35 bg-[#101C18] hover:border-red-400',
              badge: 'bg-[#DC2626] text-white',
              icon: Ambulance,
            },
            {
              number: '112',
              title: 'Unified Emergency (ERSS)',
              desc: 'Single national helpline connecting Police, Fire & Ambulance dispatch.',
              accent: 'border-[#263D34] bg-[#101C18] hover:border-[#00C99A]',
              badge: 'bg-[#00C99A] text-[#050B09]',
              icon: Siren,
            },
            {
              number: '103',
              title: 'Chennai Traffic Police',
              desc: 'Greater Chennai Traffic Police helpline for road incidents and traffic obstructions.',
              accent: 'border-[#263D34] bg-[#101C18] hover:border-[#A6FFE0]',
              badge: 'bg-[#A6FFE0] text-[#050B09]',
              icon: ShieldCheck,
            },
            {
              number: '1033',
              title: 'NHAI Highway Helpline',
              desc: '24×7 National Highway road accident medical & patrol assistance.',
              accent: 'border-amber-500/35 bg-[#101C18] hover:border-amber-400',
              badge: 'bg-amber-400 text-[#050B09]',
              icon: PhoneCall,
            },
          ].map((em) => {
            const Icon = em.icon;
            return (
              <a
                key={em.number}
                href={`tel:${em.number}`}
                className={`rounded-2xl border p-4 shadow-lg transition flex items-start gap-3 ${em.accent}`}
              >
                <div className={`px-3 py-2 rounded-xl font-display font-extrabold text-lg shrink-0 flex items-center gap-1.5 ${em.badge}`}>
                  <Icon className="w-4 h-4" />
                  {em.number}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm text-[#F5F7F6]">{em.title}</h3>
                  <p className="text-xs text-[#A5B5AE] mt-1 leading-relaxed">{em.desc}</p>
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
              color: 'text-[#00C99A] bg-[#0B1713] border border-[#263D34]',
            },
            {
              title: 'Seat Belt Awareness',
              desc: 'Fasten front and rear seat belts to reduce severe impact injuries in collisions.',
              icon: UserCheck,
              color: 'text-[#A6FFE0] bg-[#0B1713] border border-[#263D34]',
            },
            {
              title: 'Speed Management',
              desc: 'Follow posted urban and highway speed limits, especially near schools and junctions.',
              icon: Activity,
              color: 'text-[#FBBF24] bg-amber-500/10 border border-amber-500/25',
            },
            {
              title: 'Zero Mobile Distraction',
              desc: 'Never read messages or take handheld calls while riding or driving.',
              icon: Smartphone,
              color: 'text-[#F87171] bg-red-500/10 border border-red-500/25',
            },
            {
              title: 'Pedestrian Safety',
              desc: 'Use marked crosswalks and yield at pedestrian crossings and bus stops.',
              icon: CarFront,
              color: 'text-[#A6FFE0] bg-[#0B1713] border border-[#263D34]',
            },
            {
              title: 'Responsible Driving',
              desc: 'Never drive under the influence of alcohol or fatigue; take breaks on long journeys.',
              icon: ShieldAlert,
              color: 'text-[#00C99A] bg-[#0B1713] border border-[#263D34]',
            },
            {
              title: 'Safe Driving During Rain',
              desc: 'Reduce speed on wet Chennai roads, keep headlights on low beam, and increase braking distance.',
              icon: CloudRain,
              color: 'text-[#2DD4BF] bg-[#0B1713] border border-[#263D34]',
            },
            {
              title: 'Golden Hour Response',
              desc: 'Dial 108 or 112 immediately in an emergency, share the exact landmark, and keep lanes clear for ambulances.',
              icon: PhoneCall,
              color: 'text-[#F87171] bg-red-500/10 border border-red-500/25',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-[#101C18] rounded-2xl border border-[#263D34] hover:border-[#00C99A]/50 p-5 shadow-lg transition"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-3 font-display font-bold text-sm text-[#F5F7F6]">{item.title}</h3>
                <p className="mt-1.5 text-xs text-[#A5B5AE] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
