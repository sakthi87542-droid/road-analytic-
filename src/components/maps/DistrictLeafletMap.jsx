import React, { useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import { Layers, ShieldCheck } from 'lucide-react';

// Generalized public district map: aggregates incidents by general area centroid (never exact sensitive coordinates)
export default function DistrictLeafletMap({ district, records }) {
  const [showHeatmapStyle, setShowHeatmapStyle] = useState(false);

  const areaClusters = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      const key = r.generalLocation;
      if (!map.has(key)) {
        map.set(key, {
          name: key,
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
    return Array.from(map.values());
  }, [records, district]);

  const maxTotal = Math.max(1, ...areaClusters.map((a) => a.total));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base text-[#071B36]">
            {district.name} Generalized Public Area Map
          </h3>
          <p className="text-xs text-[#64748B] flex items-center gap-1.5 mt-0.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488]" />
            Privacy-protected approximate area clusters (no exact sensitive incident coordinates published)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHeatmapStyle((s) => !s)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
            showHeatmapStyle
              ? 'bg-[#071B36] text-white border-[#071B36]'
              : 'bg-white text-[#14213D] border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          {showHeatmapStyle ? 'Heat Density View' : 'Cluster Marker View'}
        </button>
      </div>

      <div className="h-[340px] w-full rounded-xl overflow-hidden border border-slate-200">
        <MapContainer
          key={district.id}
          center={[district.lat, district.lng]}
          zoom={district.id === 'dist-chennai' ? 12 : 10}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {areaClusters.map((area) => {
            const ratio = area.total / maxTotal;
            const radius = showHeatmapStyle
              ? 18 + ratio * 28
              : 10 + ratio * 16;
            const color =
              area.fatal > 0 ? '#DC2626' : ratio > 0.6 ? '#EA8A15' : '#2563EB';
            return (
              <CircleMarker
                key={area.name}
                center={[area.lat, area.lng]}
                radius={radius}
                pathOptions={{
                  color,
                  fillColor: color,
                  fillOpacity: showHeatmapStyle ? 0.35 : 0.55,
                  weight: showHeatmapStyle ? 0 : 2,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[160px]">
                    <p className="font-bold text-[#071B36] text-sm">{area.name}</p>
                    <p>Published Accidents: <strong>{area.total}</strong></p>
                    <p>Fatalities: <strong className="text-[#DC2626]">{area.fatal}</strong></p>
                    <p>Injured Persons: <strong className="text-[#EA8A15]">{area.injured}</strong></p>
                    <p className="text-[10px] text-slate-500 pt-1 border-t">
                      Fictional Demonstration Data
                    </p>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
