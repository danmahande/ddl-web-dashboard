"use client";

import { useEffect } from "react";
import { useMap } from "./MapContainer";

export default function TerrainLayer() {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    const terrainSourceId = "terrain-hillshade";

    // Add terrain hillshade using OpenTopoMap (free, no API key)
    // Provides built-in hillshading for terrain depth visualization
    try {
      if (!map.getSource(terrainSourceId)) {
        map.addSource(terrainSourceId, {
          type: "raster",
          tiles: ["https://tile.opentopomap.org/{z}/{x}/{y}.png"],
          tileSize: 256,
          maxzoom: 18,
        });

        map.addLayer(
          {
            id: "terrain-overlay",
            type: "raster",
            source: terrainSourceId,
            paint: {
              "raster-opacity": 0.2,
              "raster-contrast": 0.7,
              "raster-brightness-min": 0.2,
            },
          },
          map.getStyle().layers?.[0]?.id,
        );
      }
    } catch (err) {
      console.warn("Terrain layer setup failed:", err);
    }

    return () => {
      try {
        if (map.getLayer("terrain-overlay")) map.removeLayer("terrain-overlay");
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [map]);

  return null;
}