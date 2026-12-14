import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleMarker, GeoJSON, MapContainer, TileLayer, Tooltip } from 'react-leaflet';
import { CHENNAI_GENERAL_AREAS } from '../../data/tamilNaduHierarchy';
import { useLanguage } from '../../context/LanguageContext';

export default function ChennaiHeroMap({ areaStatsMap, heightClass = 'h-[400px] sm:h-[450px]' }) {
  const navigate = useNavigate();
  const { t, getLocalizedDistrictName } = useLanguage();
  const [chennaiGeo, setChennaiGeo] = useState(null);
  const [metric, setMetric] = useState('accidents'); // 'accidents' | 'fatalities' | 'injuries'

  useEffect(() => {
    let active = true;
    fetch('/data/tn_districts.geojson')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.features) return;
        const match = data.features.find(
          (f) => (f.properties?.name || '').toLowerCase() === 'chennai'
        );
        if (match) setChennaiGeo(match);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const maxVal = useMemo(() => {
    let m = 1;
    CHENNAI_GENERAL_AREAS.forEach((area) => {
      const s = areaStatsMap.get(area.name);
      if (s) m = Math.max(m, s[metric] || 0);
    });
    return m;
  }, [areaStatsMap, metric]);

  function getAreaColor(areaName) {
    const val = areaStatsMap.get(areaName)?.[metric] || 0;
    const ratio = val / (maxVal || 1);
    if (metric === 'fatalities') {
      return ratio > 0.65 ? '#DC2626' : ratio > 0.35 ? '#EF4444' : '#F87171';
    }
    if (metric === 'injuries') {
      return ratio > 0.65 ? '#D97706' : ratio > 0.35 ? '#EA8A15' : '#FBBF24';
    }
    return ratio > 0.65 ? '#123B70' : ratio > 0.35 ? '#2563EB' : '#0D9488';
  }

  return (
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 sm:p-5 text-white shadow-xl">
      {/* Metric Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chennai Map Metric">
          {[
            { id: 'accidents', label: t.hero.mapMetricAccidents },
            { id: 'fatalities', label: t.hero.mapMetricFatalities },
            { id: 'injuries', label: t.hero.mapMetricInjuries },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetric(m.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                metric === m.id
                  ? 'bg-white text-[#071B36] shadow-xs'
                  : 'bg-white/10 text-white/85 hover:bg-white/20'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-teal-300 font-semibold">
          Chennai Metro &bull; 10 Traffic Areas
        </span>
      </div>

      {/* Leaflet Chennai Map */}
      <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-white/15`}>
        <MapContainer
          center={[13.045, 80.245]}
          zoom={12}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {chennaiGeo && (
            <GeoJSON
              data={chennaiGeo}
              style={{
                color: '#071B36',
                weight: 2.5,
                fillColor: '#2563EB',
                fillOpacity: 0.08,
              }}
            />
          )}
          {CHENNAI_GENERAL_AREAS.map((area) => {
            const st = areaStatsMap.get(area.name) || { accidents: 0, fatalities: 0, injuries: 0 };
            const ratio = (st[metric] || 0) / (maxVal || 1);
            const color = getAreaColor(area.name);
            return (
              <CircleMarker
                key={area.id}
                center={[area.lat, area.lng]}
                radius={11 + ratio * 12}
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 2,
                  fillColor: color,
                  fillOpacity: 0.85,
                }}
                eventHandlers={{
                  click: () => navigate(`/area/${area.slug}`),
                }}
              >
                <Tooltip direction="top" offset={[0, -8]} opacity={1}>
                  <div className="text-xs min-w-[165px] space-y-0.5 text-[#14213D]">
                    <p className="font-bold text-sm text-[#071B36]">
                      {getLocalizedDistrictName(area.id, area.name)}
                    </p>
                    <p className="text-[10px] text-[#64748B]">{area.zone}</p>
                    <p>Accidents: <strong>{st.accidents}</strong></p>
                    <p>Fatalities: <strong className="text-[#DC2626]">{st.fatalities}</strong></p>
                    <p>Injured: <strong className="text-[#EA8A15]">{st.injuries}</strong></p>
                    <p className="text-[10px] text-[#2563EB] font-semibold pt-0.5">
                      {t.hero.viewDetailsArrow}
                    </p>
                  </div>
                </Tooltip>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-200">
        <div className="flex items-center gap-2">
          <span>{t.hero.mapLegendLow}</span>
          <span className="flex items-center gap-1">
            {(metric === 'fatalities'
              ? ['#F87171', '#EF4444', '#DC2626']
              : metric === 'injuries'
              ? ['#FBBF24', '#EA8A15', '#D97706']
              : ['#0D9488', '#2563EB', '#123B70']
            ).map((c) => (
              <span key={c} className="w-4 h-2.5 rounded-xs inline-block" style={{ backgroundColor: c }} />
            ))}
          </span>
          <span>{t.hero.mapLegendHigh}</span>
        </div>
        <span className="text-slate-300">Click any Chennai area pin to inspect</span>
      </div>
    </div>
  );
}
