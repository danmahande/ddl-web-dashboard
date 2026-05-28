"use client";

import { useEffect } from "react";
import { useMap } from "./MapContainer";

export default function WaterLayer() {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    const styleLayers = map.getStyle().layers ?? [];

    // Find water layer to enhance
    const waterLayer = styleLayers.find(
      (l) => (l as { "source-layer"?: string })["source-layer"] === "water"
    );

    if (!waterLayer) return;

    const sourceId = (waterLayer as { source?: string }).source;
    if (!sourceId || !map.getSource(sourceId)) return;

    // Enhanced water with depth-based coloring
    if (!map.getLayer("water-enhanced")) {
      map.addLayer(
        {
          id: "water-enhanced",
          type: "fill",
          source: sourceId,
          "source-layer": "water",
          paint: {
            "fill-color": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              "#0c4a6e",
              14,
              "#07598c",
              18,
              "#0ea5e9",
            ],
            "fill-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              0.7,
              16,
              0.85,
            ],
          },
        },
        waterLayer.id,
      );
    }

    // Water edge highlight
    if (!map.getLayer("water-edge")) {
      map.addLayer(
        {
          id: "water-edge",
          type: "line",
          source: sourceId,
          "source-layer": "water",
          paint: {
            "line-color": "rgba(100, 200, 255, 0.3)",
            "line-width": 1,
          },
        },
        "water-enhanced",
      );
    }

    return () => {
      try {
        if (map.getLayer("water-edge")) map.removeLayer("water-edge");
        if (map.getLayer("water-enhanced")) map.removeLayer("water-enhanced");
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [map]);

  return null;
}