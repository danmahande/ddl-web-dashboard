export const KAMPALA_CENTER: [number, number] = [32.5825, 0.3476];

export const KAMPALA_ZOOM = 12;

export const KAMPALA_MIN_ZOOM = 9;
export const KAMPALA_MAX_ZOOM = 20;

// Bounds widened slightly so high zoom levels don't hit the edge when panning
export const KAMPALA_BOUNDS: [[number, number], [number, number]] = [
  [32.2, 0.0], // Southwest (wider)
  [33.0, 0.7], // Northeast (wider)
];

// Free tier: register at https://cloud.maptiler.com (100K tiles/month free)
// Set NEXT_PUBLIC_MAPTILER_KEY in frontend/.env.local to enable 3D buildings + better basemap
export const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY ?? "";

// CARTO Dark Matter — free, no API key, OpenMapTiles schema (has "building" source-layer)
export const MAP_STYLE =
  MAPTILER_KEY
    ? `https://api.maptiler.com/maps/streets-v2-dark/style.json?key=${MAPTILER_KEY}`
    : "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

// OpenTopoMap - free terrain/hillshading style (no API key)
export const OPENTOPO_TERRAIN = "https://tile.opentopomap.org/{z}/{x}/{y}.png";
