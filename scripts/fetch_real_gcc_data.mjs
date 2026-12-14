import fs from 'fs';

const outDir =
  'C:/Users/vijay/.gemini/antigravity/brain/0971eabd-ffba-4bf9-abee-e70a1d98336d/scratch/gcc_data';
fs.mkdirSync(outDir, { recursive: true });

// 1. Inspect GCC Roads Department page links
try {
  const gccRes = await fetch('https://chennaicorporation.gov.in/departments/roads/index.htm', {
    headers: { 'User-Agent': 'ChennaiRoadAnalysisAcademicProject/1.0' },
  });
  const gccHtml = await gccRes.text();
  const matches = [...gccHtml.matchAll(/href=["']([^"']+)["']/gi)]
    .map((m) => m[1])
    .filter((u) => /\.(pdf|xls|xlsx|csv|kml|zip|geojson)|brr|road|zone|ward/i.test(u));
  console.log('GCC Roads Dept HTTP:', gccRes.status, '| Relevant links:', [...new Set(matches)].slice(0, 35));
} catch (err) {
  console.log('GCC fetch error:', err.message);
}

// 2. Query Overpass API for Chennai administrative boundaries (Zones & Wards)
try {
  const boundaryQuery = `[out:json][timeout:45];
(
  relation["boundary"="administrative"]["admin_level"~"^(6|8|9|10)$"](12.88,80.13,13.23,80.34);
);
out geom;`;
  const bRes = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: 'data=' + encodeURIComponent(boundaryQuery),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'ChennaiRoadAnalysisAcademicProject/1.0',
    },
  });
  console.log('Overpass Boundaries HTTP:', bRes.status);
  if (bRes.ok) {
    const bText = await bRes.text();
    fs.writeFileSync(`${outDir}/osm_chennai_boundaries.json`, bText);
    const bJson = JSON.parse(bText);
    console.log(
      'OSM boundary relations:',
      bJson.elements?.length,
      '| Sample names:',
      (bJson.elements || []).slice(0, 15).map((e) => `${e.tags?.admin_level}:${e.tags?.name}`)
    );
  }
} catch (err) {
  console.log('Boundary query error:', err.message);
}

// 3. Query Overpass API for real named Chennai roads (all highway categories)
try {
  const roadQuery = `[out:json][timeout:90];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service)$"]["name"](12.88,80.13,13.23,80.34);
);
out body geom;`;
  const rRes = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: 'data=' + encodeURIComponent(roadQuery),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'ChennaiRoadAnalysisAcademicProject/1.0',
    },
  });
  console.log('Overpass Roads HTTP:', rRes.status);
  if (rRes.ok) {
    const rText = await rRes.text();
    fs.writeFileSync(`${outDir}/osm_chennai_roads.json`, rText);
    const rJson = JSON.parse(rText);
    console.log('OSM raw road ways fetched:', rJson.elements?.length);
  }
} catch (err) {
  console.log('Road query error:', err.message);
}
