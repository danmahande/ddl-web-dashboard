"use client";

import { useEffect } from "react";
import { useMap } from "./MapContainer";

export default function RoadSurfaceLayer() {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    const styleLayers = map.getStyle().layers ?? [];

    // Find road-related source layers
    const roadSourceLayer = styleLayers.find(
      (l) => (l as { "source-layer"?: string })["source-layer"] === "transportation"
    );

    if (!roadSourceLayer) return;

    const sourceId = (roadSourceLayer as { source?: string }).source;
    if (!sourceId || !map.getSource(sourceId)) return;

    // Road surface base layer for tarmac/pavers
    if (!map.getLayer("road-surface")) {
      map.addLayer(
        {
          id: "road-surface",
          type: "line",
          source: sourceId,
          "source-layer": "transportation",
          paint: {
            "line-color": [
              "match",
              ["get", "surface"],
              "paved",
              "#4a4a4a",
              "asphalt",
              "#3a3a3a",
              "concrete",
              "#5a5a5a",
              "gravel",
              "#7a6650",
              "dirt",
              "#8b7355",
              "#555555",
            ],
            "line-width": [
              "interpolate",
              ["linear"],
              ["zoom"],
              13,
              4,
              18,
              8,
            ],
          },
        },
        roadSourceLayer.id,
      );
    }

    // Road casing for main roads
    if (!map.getLayer("road-casing")) {
      map.addLayer(
        {
          id: "road-casing",
          type: "line",
          source: sourceId,
          "source-layer": "transportation",
          minzoom: 11,
          paint: {
            "line-color": "#000000",
            "line-width": [
              "interpolate",
              ["linear"],
              ["zoom"],
              11,
              2,
              15,
              4,
              18,
              6,
            ],
          },
        },
        "road-surface",
      );
    }
  }, [map]);

  return null;
}