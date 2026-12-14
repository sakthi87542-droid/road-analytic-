import fs from 'fs';

const outDir =
  'C:/Users/vijay/.gemini/antigravity/brain/0971eabd-ffba-4bf9-abee-e70a1d98336d/scratch/gcc_data';

const query = `[out:json][timeout:45];
(
  node["highway"="motorway_junction"]["name"](12.88,80.13,13.23,80.34);
  node["highway"="traffic_signals"]["name"](12.88,80.13,13.23,80.34);
  way["junction"="roundabout"]["name"](12.88,80.13,13.23,80.34);
);
out center;`;

const res = await fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST',
  body: 'data=' + encodeURIComponent(query),
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'User-Agent': 'ChennaiRoadAnalysisAcademicProject/1.0',
  },
});
console.log('Overpass Junctions HTTP:', res.status);
if (res.ok) {
  const txt = await res.text();
  fs.writeFileSync(`${outDir}/osm_chennai_junctions.json`, txt);
  const json = JSON.parse(txt);
  console.log('Real OSM named junctions fetched:', json.elements?.length);
  console.log(
    'Sample junctions:',
    (json.elements || []).slice(0, 10).map((e) => ({
      id: `${e.type}/${e.id}`,
      name: e.tags?.name,
      highway: e.tags?.highway || e.tags?.junction,
      lat: e.lat || e.center?.lat,
      lon: e.lon || e.center?.lon,
    }))
  );
}
