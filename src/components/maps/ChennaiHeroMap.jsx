import React, { useEffect, useMemo, useState } from 'react';
import { CircleMarker, GeoJSON, MapContainer, TileLayer, Tooltip } from 'react-leaflet';
import { CHENNAI_GENERAL_AREAS } from '../../data/tamilNaduHierarchy';
import { useLanguage } from '../../context/LanguageContext';

export default function ChennaiHeroMap({ areaStatsMap, heightClass = 'h-[400px] sm:h-[450px]' }) {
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
    return ratio > 0.65 ? '#059669' : ratio > 0.35 ? '#00C99A' : '#A6FFE0';
  }

  return (
    <div className="bg-[#101C18]/90 backdrop-blur-xl border border-[#263D34] rounded-2xl p-4 sm:p-5 text-[#F5F7F6] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.75)]">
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
                  ? 'bg-[#00C99A] text-[#050B09] shadow-xs'
                  : 'bg-[#0B1713] border border-[#263D34] text-[#A5B5AE] hover:text-[#A6FFE0]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-[#A6FFE0] font-semibold">
          Chennai Metro &bull; 10 Traffic Areas
        </span>
      </div>

      {/* Leaflet Chennai Map */}
      <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-[#263D34]`}>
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
                color: '#00C99A',
                weight: 2.5,
                fillColor: '#00C99A',
                fillOpacity: 0.1,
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
                  color: '#050B09',
                  weight: 2,
                  fillColor: color,
                  fillOpacity: 0.88,
                }}
              >
                <Tooltip direction="top" offset={[0, -8]} opacity={1}>
                  <div className="text-xs min-w-[165px] space-y-0.5 text-[#F5F7F6]">
                    <p className="font-bold text-sm text-[#A6FFE0]">
                      {getLocalizedDistrictName(area.id, area.name)}
                    </p>
                    <p className="text-[10px] text-[#A5B5AE]">{area.zone}</p>
                    <p>Accidents: <strong className="text-[#00C99A]">{st.accidents}</strong></p>
                    <p>Fatalities: <strong className="text-[#F87171]">{st.fatalities}</strong></p>
                    <p>Injured: <strong className="text-[#FBBF24]">{st.injuries}</strong></p>
                  </div>
                </Tooltip>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A5B5AE]">
        <div className="flex items-center gap-2">
          <span>{t.hero.mapLegendLow}</span>
          <span className="flex items-center gap-1">
            {(metric === 'fatalities'
              ? ['#F87171', '#EF4444', '#DC2626']
              : metric === 'injuries'
              ? ['#FBBF24', '#EA8A15', '#D97706']
              : ['#A6FFE0', '#00C99A', '#059669']
            ).map((c) => (
              <span key={c} className="w-4 h-2.5 rounded-xs inline-block" style={{ backgroundColor: c }} />
            ))}
          </span>
          <span>{t.hero.mapLegendHigh}</span>
        </div>
        <span className="text-[#A5B5AE]">Hover any Chennai area pin for summary</span>
      </div>
    </div>
  );
}
