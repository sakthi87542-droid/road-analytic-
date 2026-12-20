import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import { Crosshair, Layers, LocateFixed, MapPin, ShieldAlert } from 'lucide-react';

const CHENNAI_CENTER = [13.065, 80.245];
const MAX_MAP_ROADS = 800;

export const CATEGORY_COLORS = {
  'National Highways': '#DC2626',
  'State Highways': '#EA580C',
  'Bus Route Roads': '#2563EB',
  'Main Roads': '#0D9488',
  'Corporation Roads': '#4F46E5',
  'Service Roads': '#0891B2',
  'Interior Roads': '#64748B',
  'Residential Streets': '#475569',
  'Junctions': '#9333EA',
};

function MapController({ selectedRoad, selectedZone, zonesGeoJson, resetNonce }) {
  const map = useMap();
  const prevZoneRef = useRef(null);
  const prevRoadIdRef = useRef(null);

  useEffect(() => {
    if (selectedRoad && selectedRoad.id !== prevRoadIdRef.current && selectedRoad.lat && selectedRoad.lng) {
      prevRoadIdRef.current = selectedRoad.id;
      map.flyTo([selectedRoad.lat, selectedRoad.lng], 15, { duration: 0.65 });
      return;
    }
    if (!selectedRoad) {
      prevRoadIdRef.current = null;
    }
  }, [selectedRoad, map]);

  useEffect(() => {
    if (selectedZone && selectedZone !== prevZoneRef.current && zonesGeoJson?.features) {
      prevZoneRef.current = selectedZone;
      const feat = zonesGeoJson.features.find(
        (f) => Number(f.properties?.zone_number) === Number(selectedZone)
      );
      if (feat?.properties?.centroid_lat && feat?.properties?.centroid_lng) {
        map.flyTo([feat.properties.centroid_lat, feat.properties.centroid_lng], 13, { duration: 0.6 });
      }
    } else if (!selectedZone && prevZoneRef.current !== null) {
      prevZoneRef.current = null;
      map.flyTo(CHENNAI_CENTER, 11, { duration: 0.55 });
    }
  }, [selectedZone, zonesGeoJson, map]);

  useEffect(() => {
    if (resetNonce > 0) {
      map.flyTo(CHENNAI_CENTER, 11, { duration: 0.5 });
    }
  }, [resetNonce, map]);

  return null;
}

export default function ChennaiRoadExplorerMap({
  zonesGeoJson,
  roads = [],
  junctions = [],
  accidentLocations = [],
  selectedZone = null,
  selectedRoad = null,
  onSelectRoad,
  onSelectZone,
  heightClass = 'h-[480px]',
}) {
  const [showZoneBoundaries, setShowZoneBoundaries] = useState(true);
  const [showJunctions, setShowJunctions] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [resetNonce, setResetNonce] = useState(0);

  // Prioritize selected road, accident-linked roads, and major arteries if > MAX_MAP_ROADS
  const displayedRoads = useMemo(() => {
    const priorityRank = {
      'National Highways': 1,
      'State Highways': 2,
      'Bus Route Roads': 3,
      'Main Roads': 4,
      'Corporation Roads': 5,
      'Service Roads': 6,
      'Interior Roads': 7,
      'Junctions': 8,
      'Residential Streets': 9,
    };
    const sorted = [...roads].sort((a, b) => {
      if (selectedRoad?.id === a.id) return -1;
      if (selectedRoad?.id === b.id) return 1;
      if ((b.accidentCount || 0) !== (a.accidentCount || 0)) {
        return (b.accidentCount || 0) - (a.accidentCount || 0);
      }
      return (priorityRank[a.cat] || 99) - (priorityRank[b.cat] || 99);
    });
    return sorted.slice(0, MAX_MAP_ROADS);
  }, [roads, selectedRoad]);

  const displayedJunctions = useMemo(() => {
    if (!showJunctions) return [];
    const filtered = selectedZone
      ? junctions.filter((j) => Number(j.zone_number) === Number(selectedZone))
      : junctions;
    return filtered.slice(0, 300);
  }, [junctions, showJunctions, selectedZone]);

  // Cluster accident locations onto rounded ~120m grid for clean hotspot rendering
  const hotspotClusters = useMemo(() => {
    if (!showHotspots) return [];
    const map = new Map();
    accidentLocations.forEach((loc) => {
      if (!loc.latitude || !loc.longitude) return;
      if (selectedZone && Number(loc.zoneNumber) !== Number(selectedZone)) return;
      const k = `${Number(loc.latitude).toFixed(3)}_${Number(loc.longitude).toFixed(3)}`;
      if (!map.has(k)) {
        map.set(k, {
          key: k,
          lat: Number(loc.latitude),
          lng: Number(loc.longitude),
          location: loc.generalLocation || 'Chennai Road Corridor',
          zoneNumber: loc.zoneNumber,
          wardNumber: loc.wardNumber,
          count: 0,
          fatalities: 0,
          injured: 0,
          fatalCount: 0,
        });
      }
      const c = map.get(k);
      c.count += 1;
      c.fatalities += Number(loc.fatalityCount || 0);
      c.injured += Number(loc.injuredCount || 0);
      if (loc.severity === 'Fatal') c.fatalCount += 1;
    });
    return Array.from(map.values());
  }, [accidentLocations, showHotspots, selectedZone]);

  const maxHotspot = Math.max(1, ...hotspotClusters.map((h) => h.count));

  return (
    <div className="bg-[#101C18] rounded-2xl border border-[#263D34] shadow-lg overflow-hidden">
      {/* Top Map Controls */}
      <div className="px-4 py-3 border-b border-[#263D34] bg-[#0B1713] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F7F6]">
          <Layers className="w-4 h-4 text-[#00C99A]" />
          <span>Interactive Greater Chennai Corporation Road Network</span>
          {roads.length > MAX_MAP_ROADS && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30 text-[11px] font-medium">
              Showing {MAX_MAP_ROADS.toLocaleString()} priority of {roads.length.toLocaleString()} filtered roads — select a Zone/Ward to view all streets
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowZoneBoundaries((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
              showZoneBoundaries
                ? 'bg-[#00C99A] text-[#050B09] border-[#00C99A]'
                : 'bg-[#101C18] text-[#A5B5AE] border-[#263D34] hover:border-[#00C99A]'
            }`}
          >
            15 Zone Boundaries
          </button>
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
              showHotspots
                ? 'bg-[#DC2626] text-white border-[#DC2626]'
                : 'bg-[#101C18] text-[#A5B5AE] border-[#263D34] hover:border-[#00C99A]'
            }`}
          >
            <ShieldAlert className="w-3 h-3" />
            Accident Hotspots ({hotspotClusters.length})
          </button>
          <button
            type="button"
            onClick={() => setShowJunctions((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
              showJunctions
                ? 'bg-purple-600 text-white border-purple-500'
                : 'bg-[#101C18] text-[#A5B5AE] border-[#263D34] hover:border-[#00C99A]'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            Junctions ({displayedJunctions.length})
          </button>
          <button
            type="button"
            onClick={() => {
              if (onSelectZone) onSelectZone(null);
              if (onSelectRoad) onSelectRoad(null);
              setResetNonce((n) => n + 1);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#101C18] border border-[#263D34] text-[#F5F7F6] hover:border-[#00C99A]"
          >
            <LocateFixed className="w-3 h-3" />
            Reset View
          </button>
        </div>
      </div>

      {/* Leaflet Canvas */}
      <div className={`relative w-full ${heightClass}`}>
        <MapContainer
          center={CHENNAI_CENTER}
          zoom={11}
          scrollWheelZoom
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapController
            selectedRoad={selectedRoad}
            selectedZone={selectedZone}
            zonesGeoJson={zonesGeoJson}
            resetNonce={resetNonce}
          />

          {/* 15 GCC Zone Polygons */}
          {showZoneBoundaries && zonesGeoJson?.features && (
            <GeoJSON
              key={`zones-${selectedZone || 'all'}`}
              data={zonesGeoJson}
              style={(feature) => {
                const zn = Number(feature.properties?.zone_number);
                const isSelected = selectedZone && Number(selectedZone) === zn;
                return {
                  color: isSelected ? '#071B36' : '#123B70',
                  weight: isSelected ? 2.8 : 1.3,
                  opacity: isSelected ? 0.95 : 0.65,
                  fillColor: isSelected ? '#2563EB' : '#60A5FA',
                  fillOpacity: isSelected ? 0.14 : 0.04,
                };
              }}
              onEachFeature={(feature, layer) => {
                const zn = feature.properties?.zone_number;
                const zname = feature.properties?.zone_name;
                const wr = feature.properties?.ward_range;
                layer.bindTooltip(`Zone ${zn} – ${zname} (${wr})`, {
                  sticky: true,
                  direction: 'top',
                });
                layer.on('click', () => {
                  if (onSelectZone) onSelectZone(Number(zn));
                });
              }}
            />
          )}

          {/* Road Centerlines */}
          {displayedRoads.map((r) => {
            const isSelected = selectedRoad?.id === r.id;
            const color = isSelected ? '#F59E0B' : CATEGORY_COLORS[r.cat] || '#2563EB';
            const weight = isSelected
              ? 6.5
              : r.cat === 'National Highways'
              ? 4.2
              : r.cat === 'State Highways' || r.cat === 'Bus Route Roads'
              ? 3.2
              : 2.2;

            const popupContent = (
              <Popup>
                <div className="min-w-[220px] space-y-1.5 text-xs text-[#F5F7F6]">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-[#A6FFE0] text-sm leading-tight">{r.name}</p>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                        r.status === 'verified'
                          ? 'bg-[#00C99A]/15 text-[#A6FFE0] border border-[#00C99A]/40'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-400/35'
                      }`}
                    >
                      {r.status === 'verified' ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#00C99A]">{r.cat}</p>
                  <p className="text-[#A5B5AE]">
                    {r.zn ? `Zone ${r.zn} (${r.zname || ''})` : 'Zone Unmatched'}
                    {r.wn ? ` • Ward ${r.wn}` : ' • Ward Pending'}
                  </p>
                  <div className="grid grid-cols-3 gap-1 pt-1 border-t border-[#263D34] text-center">
                    <div className="bg-[#0B1713] rounded p-1">
                      <p className="font-bold text-[#F5F7F6]">{r.accidentCount || 0}</p>
                      <p className="text-[10px] text-[#A5B5AE]">Accidents</p>
                    </div>
                    <div className="bg-red-500/15 rounded p-1">
                      <p className="font-bold text-[#F87171]">{r.fatalityCount || 0}</p>
                      <p className="text-[10px] text-[#A5B5AE]">Fatalities</p>
                    </div>
                    <div className="bg-amber-500/15 rounded p-1">
                      <p className="font-bold text-[#FBBF24]">{r.injuredCount || 0}</p>
                      <p className="text-[10px] text-[#A5B5AE]">Injured</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-[#A5B5AE]">
                    Length: {r.len ? `${Math.round(r.len)} m` : 'N/A'} • Lanes: {r.lanes || 'Not verified'}
                  </p>
                </div>
              </Popup>
            );

            if (Array.isArray(r.coords) && r.coords.length >= 2) {
              return (
                <Polyline
                  key={r.id}
                  positions={r.coords}
                  pathOptions={{
                    color,
                    weight,
                    opacity: isSelected ? 1 : r.accidentCount > 0 ? 0.92 : 0.72,
                    dashArray: r.status !== 'verified' ? '4 4' : undefined,
                  }}
                  eventHandlers={{
                    click: () => {
                      if (onSelectRoad) onSelectRoad(r);
                    },
                  }}
                >
                  <Tooltip sticky>
                    <span className="font-semibold">{r.name}</span> ({r.cat}) • {r.accidentCount || 0} linked accidents
                  </Tooltip>
                  {popupContent}
                </Polyline>
              );
            }

            if (r.lat && r.lng) {
              return (
                <CircleMarker
                  key={r.id}
                  center={[r.lat, r.lng]}
                  radius={isSelected ? 8 : 5}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.75,
                    weight: 1.5,
                  }}
                  eventHandlers={{
                    click: () => {
                      if (onSelectRoad) onSelectRoad(r);
                    },
                  }}
                >
                  {popupContent}
                </CircleMarker>
              );
            }

            return null;
          })}

          {/* Real GCC Junctions */}
          {displayedJunctions.map((j) => (
            <CircleMarker
              key={j.unique_junction_id}
              center={[j.latitude, j.longitude]}
              radius={4}
              pathOptions={{
                color: '#7C3AED',
                fillColor: '#A855F7',
                fillOpacity: 0.85,
                weight: 1,
              }}
            >
              <Popup>
                <div className="text-xs space-y-1 text-[#F5F7F6]">
                  <p className="font-bold text-[#A6FFE0]">{j.junction_name}</p>
                  <p className="text-purple-300 font-semibold capitalize">
                    Type: {String(j.junction_type || 'intersection').replace(/_/g, ' ')}
                  </p>
                  <p className="text-[#A5B5AE]">
                    {j.zone_number ? `Zone ${j.zone_number}` : 'Chennai'}
                    {j.ward_number ? ` • Ward ${j.ward_number}` : ''}
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* Accident Hotspots */}
          {hotspotClusters.map((h) => {
            const radius = 6 + (h.count / maxHotspot) * 9;
            return (
              <CircleMarker
                key={h.key}
                center={[h.lat, h.lng]}
                radius={radius}
                pathOptions={{
                  color: h.fatalCount > 0 ? '#991B1B' : '#B45309',
                  fillColor: h.fatalCount > 0 ? '#DC2626' : '#EA8A15',
                  fillOpacity: 0.45,
                  weight: 1.5,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[180px] text-[#F5F7F6]">
                    <p className="font-bold text-[#A6FFE0] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#F87171]" />
                      {h.location}
                    </p>
                    <p className="text-[#A5B5AE]">
                      {h.zoneNumber ? `Zone ${h.zoneNumber}` : 'Chennai'}
                      {h.wardNumber ? ` • Ward ${h.wardNumber}` : ''}
                    </p>
                    <div className="pt-1 border-t border-[#263D34] flex justify-between font-semibold">
                      <span>Accidents: {h.count}</span>
                      <span className="text-[#F87171]">Fatalities: {h.fatalities}</span>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Category & Layer Legend */}
      <div className="px-4 py-2.5 bg-[#0B1713] border-t border-[#263D34] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#A5B5AE]">
        <span className="font-semibold text-[#F5F7F6]">Legend:</span>
        {Object.entries(CATEGORY_COLORS).map(([label, hex]) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <span className="w-3 h-1 rounded-full inline-block" style={{ backgroundColor: hex }} />
            {label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]/70 border border-[#991B1B] inline-block" />
          Accident Hotspot
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 border-t-2 border-dashed border-slate-500 inline-block" />
          Pending Ward Verification
        </span>
      </div>
    </div>
  );
}
