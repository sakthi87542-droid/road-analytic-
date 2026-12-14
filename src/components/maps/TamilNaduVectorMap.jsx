import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { ADMIN_DISTRICTS } from '../../data/tamilNaduHierarchy';
import { useLanguage } from '../../context/LanguageContext';

// Accurate 38-District Tamil Nadu Interactive Vector Map driven by /data/tn_districts.geojson
export default function TamilNaduVectorMap({ districtStatsMap, heightClass = 'h-[420px] sm:h-[480px]' }) {
  const navigate = useNavigate();
  const { t, getLocalizedDistrictName } = useLanguage();
  const [geoFeatures, setGeoFeatures] = useState([]);
  const [loadError, setLoadError] = useState(false);
  const [metric, setMetric] = useState('accidents'); // 'accidents' | 'fatalities' | 'injuries'
  const [hoveredDistrict, setHoveredDistrict] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let active = true;
    fetch('/data/tn_districts.geojson')
      .then((res) => {
        if (!res.ok) throw new Error('GeoJSON unavailable');
        return res.json();
      })
      .then((data) => {
        if (active && Array.isArray(data?.features)) {
          setGeoFeatures(data.features);
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Project GeoJSON lon/lat into clean SVG 500x600 viewport
  const projected = useMemo(() => {
    if (!geoFeatures.length) return { paths: [], width: 500, height: 600 };

    let minLon = Infinity,
      maxLon = -Infinity,
      minLat = Infinity,
      maxLat = -Infinity;

    const scanRing = (ring) => {
      ring.forEach(([lon, lat]) => {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      });
    };

    geoFeatures.forEach((f) => {
      if (f.geometry?.type === 'Polygon') {
        f.geometry.coordinates.forEach(scanRing);
      } else if (f.geometry?.type === 'MultiPolygon') {
        f.geometry.coordinates.forEach((p) => p.forEach(scanRing));
      }
    });

    const width = 500;
    const height = 600;
    const pad = 22;
    const scaleX = (width - pad * 2) / (maxLon - minLon || 1);
    const scaleY = (height - pad * 2) / (maxLat - minLat || 1);
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (width - (maxLon - minLon) * scale) / 2;
    const offsetY = (height - (maxLat - minLat) * scale) / 2;

    const projectPt = ([lon, lat]) => {
      const x = offsetX + (lon - minLon) * scale;
      const y = height - offsetY - (lat - minLat) * scale;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };

    const ringToPath = (ring) => `M${ring.map(projectPt).join('L')}Z`;

    const paths = geoFeatures.map((f) => {
      const district = ADMIN_DISTRICTS.find(
        (d) => d.name.toLowerCase() === (f.properties?.name || '').toLowerCase()
      );
      let dAttr = '';
      if (f.geometry?.type === 'Polygon') {
        dAttr = f.geometry.coordinates.map(ringToPath).join(' ');
      } else if (f.geometry?.type === 'MultiPolygon') {
        dAttr = f.geometry.coordinates.map((poly) => poly.map(ringToPath).join(' ')).join(' ');
      }
      return {
        name: f.properties?.name || district?.name || 'District',
        district,
        dAttr,
      };
    });

    return { paths, width, height };
  }, [geoFeatures]);

  const maxVal = useMemo(() => {
    let m = 1;
    ADMIN_DISTRICTS.forEach((d) => {
      const s = districtStatsMap.get(d.id);
      if (s) m = Math.max(m, s[metric] || 0);
    });
    return m;
  }, [districtStatsMap, metric]);

  function getFillColor(districtId, isHovered) {
    if (isHovered) return '#0D9488';
    const stat = districtStatsMap.get(districtId);
    const val = stat?.[metric] || 0;
    const ratio = val / (maxVal || 1);

    if (metric === 'fatalities') {
      if (ratio > 0.65) return '#DC2626';
      if (ratio > 0.35) return '#EF4444';
      if (ratio > 0.18) return '#FCA5A5';
      return '#DCE7F7';
    }
    if (metric === 'injuries') {
      if (ratio > 0.65) return '#D97706';
      if (ratio > 0.35) return '#EA8A15';
      if (ratio > 0.18) return '#FCD34D';
      return '#DCE7F7';
    }
    if (ratio > 0.65) return '#123B70';
    if (ratio > 0.35) return '#2563EB';
    if (ratio > 0.18) return '#60A5FA';
    return '#BFDBFE';
  }

  if (loadError) {
    return (
      <div className="bg-white/10 border border-white/20 rounded-2xl p-6 text-white text-sm">
        <p className="font-semibold">District Map Boundary Asset Unavailable</p>
        <p className="text-xs text-slate-300 mt-1">
          Please use the 38-district selector below to view any district&apos;s statistics and Leaflet map.
        </p>
      </div>
    );
  }

  return (
    <div className="relative bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 sm:p-5 text-white shadow-xl">
      {/* Top Controls: Metric Switcher + Zoom */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Map Metric">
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

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
            aria-label="Zoom in map"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.9, Number((z - 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
            aria-label="Zoom out map"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
            aria-label="Reset map zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* SVG Map Canvas */}
      <div className={`relative w-full ${heightClass} overflow-hidden rounded-xl bg-[#041124]/60 border border-white/10 flex items-center justify-center`}>
        {projected.paths.length === 0 ? (
          <div className="text-xs text-slate-300 animate-pulse">Loading 38 Tamil Nadu districts...</div>
        ) : (
          <svg
            viewBox={`0 0 ${projected.width} ${projected.height}`}
            className="w-full h-full transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
            role="img"
            aria-label="Interactive map of all 38 districts of Tamil Nadu"
          >
            {projected.paths.map((item) => {
              const d = item.district;
              const isHover = hoveredDistrict?.id === d?.id;
              return (
                <path
                  key={item.name}
                  d={item.dAttr}
                  fill={getFillColor(d?.id, isHover)}
                  stroke="#071B36"
                  strokeWidth={isHover ? 1.8 : 0.8}
                  className="cursor-pointer transition-colors duration-150 focus:outline-none"
                  tabIndex={d ? 0 : -1}
                  aria-label={d ? `${d.name} district` : item.name}
                  onMouseEnter={(e) => {
                    if (!d) return;
                    setHoveredDistrict(d);
                    const rect = e.currentTarget.ownerSVGElement.getBoundingClientRect();
                    setTooltipPos({
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                    });
                  }}
                  onMouseMove={(e) => {
                    if (!d) return;
                    const rect = e.currentTarget.ownerSVGElement.getBoundingClientRect();
                    setTooltipPos({
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                    });
                  }}
                  onMouseLeave={() => setHoveredDistrict(null)}
                  onFocus={() => d && setHoveredDistrict(d)}
                  onClick={() => d && navigate(`/district/${d.slug}`)}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && d) {
                      e.preventDefault();
                      navigate(`/district/${d.slug}`);
                    }
                  }}
                />
              );
            })}
          </svg>
        )}

        {/* Floating Tooltip */}
        {hoveredDistrict && (() => {
          const st = districtStatsMap.get(hoveredDistrict.id) || {
            accidents: 0,
            fatalities: 0,
            injuries: 0,
          };
          return (
            <div
              className="pointer-events-none absolute z-20 w-52 rounded-xl bg-white text-[#14213D] shadow-2xl border border-slate-200 p-3 text-xs"
              style={{
                left: Math.min(Math.max(10, tooltipPos.x + 12), 210),
                top: Math.min(Math.max(10, tooltipPos.y - 16), 310),
              }}
            >
              <p className="font-display font-bold text-sm uppercase text-[#071B36]">
                {getLocalizedDistrictName(hoveredDistrict.id, hoveredDistrict.name)}
              </p>
              <div className="mt-1.5 space-y-0.5 text-[11px]">
                <p className="flex justify-between">
                  <span className="text-slate-500">{t.hero.mapMetricAccidents}:</span>
                  <span className="font-bold">{st.accidents.toLocaleString('en-IN')}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-500">{t.hero.mapMetricFatalities}:</span>
                  <span className="font-bold text-[#DC2626]">{st.fatalities.toLocaleString('en-IN')}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-500">{t.hero.mapMetricInjuries}:</span>
                  <span className="font-bold text-[#EA8A15]">{st.injuries.toLocaleString('en-IN')}</span>
                </p>
              </div>
              <p className="mt-2 pt-1.5 border-t border-slate-100 text-[11px] font-semibold text-[#2563EB]">
                {t.hero.viewDetailsArrow}
              </p>
            </div>
          );
        })()}
      </div>

      {/* Legend & Tap Instruction */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-200">
        <div className="flex items-center gap-2">
          <span>{t.hero.mapLegendLow}</span>
          <span className="flex items-center gap-1">
            {(metric === 'fatalities'
              ? ['#DCE7F7', '#FCA5A5', '#EF4444', '#DC2626']
              : metric === 'injuries'
              ? ['#DCE7F7', '#FCD34D', '#EA8A15', '#D97706']
              : ['#BFDBFE', '#60A5FA', '#2563EB', '#123B70']
            ).map((c) => (
              <span key={c} className="w-4 h-2.5 rounded-xs inline-block" style={{ backgroundColor: c }} />
            ))}
          </span>
          <span>{t.hero.mapLegendHigh}</span>
        </div>
        <span className="text-slate-300">Click / tap any of 38 districts</span>
      </div>
    </div>
  );
}
