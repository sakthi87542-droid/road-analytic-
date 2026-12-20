import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, Tooltip } from 'react-leaflet';
import { AlertTriangle, Layers, MapPin, Navigation, ShieldCheck } from 'lucide-react';
import { CHENNAI_GENERAL_AREAS } from '../../data/tamilNaduHierarchy';

const HIGH_TRAFFIC_ROAD_TYPES = new Set([
  'National Highway',
  'Commercial Arterial',
  'Urban Ring Road',
  'State Highway',
  'Port Corridor',
]);

// Generalized arterial corridor polylines linking verified high-traffic Chennai hubs
const HIGH_TRAFFIC_CORRIDOR_LINES = [
  {
    name: 'GST Road – Anna Salai Arterial Corridor (Guindy → T Nagar → Egmore)',
    color: '#DC2626',
    positions: [
      [13.0067, 80.2206], // Guindy Kathipara
      [13.0418, 80.2341], // T Nagar / Anna Salai
      [13.0732, 80.2609], // Egmore / PH Road
    ],
  },
  {
    name: 'Velachery Bypass – OMR/ECR Connector (Guindy → Velachery → Thiruvanmiyur)',
    color: '#EA580C',
    positions: [
      [13.0067, 80.2206], // Guindy
      [12.9815, 80.2180], // Velachery Bypass
      [12.9830, 80.2594], // Thiruvanmiyur OMR/ECR
    ],
  },
  {
    name: 'Inner Ring & Port Freight Corridor (Anna Nagar → Egmore → Royapuram)',
    color: '#2563EB',
    positions: [
      [13.0850, 80.2101], // Anna Nagar Roundtana
      [13.0732, 80.2609], // Egmore PH Road
      [13.1137, 80.2954], // Royapuram Ennore High Rd
    ],
  },
];

export default function DistrictLeafletMap({ district, records, showHighTrafficDefault = false }) {
  const [showHeatmapStyle, setShowHeatmapStyle] = useState(false);
  const [onlyHighTraffic, setOnlyHighTraffic] = useState(showHighTrafficDefault);

  const areaClusters = useMemo(() => {
    const map = new Map();
    CHENNAI_GENERAL_AREAS.forEach((a) => {
      map.set(a.name, {
        name: a.name,
        slug: a.slug,
        zone: a.zone,
        road: a.road,
        roadType: a.roadType,
        lat: a.lat,
        lng: a.lng,
        total: 0,
        fatal: 0,
        injured: 0,
      });
    });

    records.forEach((r) => {
      const key = r.generalLocation;
      if (!map.has(key)) {
        map.set(key, {
          name: key,
          slug: null,
          zone: 'Chennai',
          road: r.roadName || 'Arterial Corridor',
          roadType: r.roadType || 'Urban Road',
          lat: r.approxLat || district.lat,
          lng: r.approxLng || district.lng,
          total: 0,
          fatal: 0,
          injured: 0,
        });
      }
      const item = map.get(key);
      item.total += 1;
      item.fatal += r.fatalityCount || 0;
      item.injured += r.injuredCount || 0;
    });

    const list = Array.from(map.values());
    const avgAcc = list.reduce((s, x) => s + x.total, 0) / Math.max(1, list.length);

    return list.map((item) => {
      const isHighTraffic =
        HIGH_TRAFFIC_ROAD_TYPES.has(item.roadType) || item.total >= avgAcc;
      const trafficTier =
        item.roadType === 'National Highway' || item.roadType === 'Commercial Arterial' || item.total >= avgAcc * 1.15
          ? 'Peak High Traffic'
          : isHighTraffic
          ? 'High Traffic'
          : 'Moderate Traffic';
      return { ...item, isHighTraffic, trafficTier };
    });
  }, [records, district]);

  const displayedClusters = useMemo(
    () => (onlyHighTraffic ? areaClusters.filter((a) => a.isHighTraffic) : areaClusters),
    [areaClusters, onlyHighTraffic]
  );

  const maxTotal = Math.max(1, ...areaClusters.map((a) => a.total));
  const highTrafficAreas = useMemo(
    () => [...areaClusters].filter((a) => a.isHighTraffic).sort((a, b) => b.total - a.total),
    [areaClusters]
  );

  return (
    <div className="bg-[#101C18] rounded-2xl border border-[#263D34] p-5 shadow-lg space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base text-[#F5F7F6] flex items-center gap-2">
            <Navigation className="w-4 h-4 text-[#00C99A]" />
            {district.name} High-Traffic Corridors &amp; Area Incident Map
          </h3>
          <p className="text-xs text-[#A5B5AE] flex items-center gap-1.5 mt-0.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00C99A]" />
            Shows major traffic bottlenecks, incident clusters, and direct Area View navigation (demo data)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyHighTraffic((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              onlyHighTraffic
                ? 'bg-[#DC2626] text-white border-[#DC2626]'
                : 'bg-[#0B1713] text-[#F5F7F6] border-[#263D34] hover:border-[#00C99A]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {onlyHighTraffic ? `High Traffic Corridors (${highTrafficAreas.length})` : `All Areas (${areaClusters.length})`}
          </button>

          <button
            type="button"
            onClick={() => setShowHeatmapStyle((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              showHeatmapStyle
                ? 'bg-[#00C99A] text-[#050B09] border-[#00C99A]'
                : 'bg-[#0B1713] text-[#F5F7F6] border-[#263D34] hover:border-[#00C99A]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {showHeatmapStyle ? 'Heat Density View' : 'Cluster Marker View'}
          </button>
        </div>
      </div>

      <div className="h-[380px] w-full rounded-xl overflow-hidden border border-[#263D34]">
        <MapContainer
          key={`${district.id}-${onlyHighTraffic ? 'ht' : 'all'}`}
          center={[13.045, 80.245]}
          zoom={12}
          scrollWheelZoom
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* High-Traffic Arterial Corridor Lines */}
          {HIGH_TRAFFIC_CORRIDOR_LINES.map((line) => (
            <Polyline
              key={line.name}
              positions={line.positions}
              pathOptions={{
                color: line.color,
                weight: 4,
                opacity: 0.72,
                dashArray: '6 4',
              }}
            >
              <Tooltip sticky>{line.name}</Tooltip>
            </Polyline>
          ))}

          {displayedClusters.map((area) => {
            const ratio = area.total / maxTotal;
            const radius = showHeatmapStyle
              ? 18 + ratio * 28
              : 10 + ratio * 15;
            const color =
              area.trafficTier === 'Peak High Traffic'
                ? '#DC2626'
                : area.isHighTraffic
                ? '#EA8A15'
                : '#2563EB';
            return (
              <CircleMarker
                key={area.name}
                center={[area.lat, area.lng]}
                radius={radius}
                pathOptions={{
                  color,
                  fillColor: color,
                  fillOpacity: showHeatmapStyle ? 0.35 : 0.62,
                  weight: showHeatmapStyle ? 0 : 2,
                }}
              >
                <Tooltip direction="top" offset={[0, -6]}>
                  <span className="font-semibold">{area.name}</span> &bull; {area.trafficTier} ({area.total} acc.)
                </Tooltip>
                <Popup>
                  <div className="text-xs space-y-1.5 min-w-[205px] text-[#F5F7F6]">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-[#A6FFE0] text-sm">{area.name}</p>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          area.trafficTier === 'Peak High Traffic'
                            ? 'bg-red-500/20 text-red-300'
                            : area.isHighTraffic
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-[#00C99A]/20 text-[#A6FFE0]'
                        }`}
                      >
                        {area.trafficTier}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A5B5AE]">
                      {area.road} ({area.roadType})
                    </p>
                    <div className="grid grid-cols-3 gap-1 pt-1 border-t border-[#263D34] text-center">
                      <div className="bg-[#0B1713] rounded p-1">
                        <p className="font-bold text-[#F5F7F6]">{area.total}</p>
                        <p className="text-[10px] text-[#A5B5AE]">Accidents</p>
                      </div>
                      <div className="bg-red-500/15 rounded p-1">
                        <p className="font-bold text-[#F87171]">{area.fatal}</p>
                        <p className="text-[10px] text-[#A5B5AE]">Fatalities</p>
                      </div>
                      <div className="bg-amber-500/15 rounded p-1">
                        <p className="font-bold text-[#FBBF24]">{area.injured}</p>
                        <p className="text-[10px] text-[#A5B5AE]">Injured</p>
                      </div>
                    </div>
                    {area.slug && (
                      <Link
                        to={`/police/areas/${area.slug}`}
                        className="mt-1.5 inline-flex items-center justify-center w-full py-1.5 rounded-lg bg-[#00C99A] text-[#050B09] text-[11px] font-bold hover:bg-[#A6FFE0] transition"
                      >
                        Open {area.name} Area View &rarr;
                      </Link>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* High-Traffic Corridor Quick Access Strip + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px]">
        <div className="flex flex-wrap items-center gap-3 text-[#A5B5AE]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#F87171]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Peak High Traffic
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#FBBF24]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EA8A15]" /> High Traffic Corridor
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#00C99A]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00C99A]" /> Moderate Traffic
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[#F5F7F6] mr-1">Open High-Traffic Area:</span>
          {highTrafficAreas.slice(0, 5).map((a) =>
            a.slug ? (
              <Link
                key={a.name}
                to={`/police/areas/${a.slug}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B1713] hover:bg-[#00C99A] text-[#A6FFE0] hover:text-[#050B09] border border-[#263D34] font-semibold transition"
              >
                <MapPin className="w-3 h-3" />
                {a.name}
              </Link>
            ) : null
          )}
        </div>
      </div>
    </div>
  );
}
