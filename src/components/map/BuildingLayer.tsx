"use client";

import { useEffect } from "react";
import * as maplibregl from "maplibre-gl";
import { useMap } from "./MapContainer";

export default function BuildingLayer() {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    // In dev, React StrictMode can invoke effects twice. Guard both layers.
    if (map.getLayer("3d-buildings-base") || map.getLayer("3d-buildings-roof"))
      return;

    // MapTiler style (from your console) includes at least:
    // - id: "Building" (type: fill) with source-layer: "building"
    // - id: "Building 3D" (type: fill-extrusion) with source-layer: "building"
    const styleLayers = map.getStyle().layers ?? [];

    const buildingLayers = styleLayers.filter(
      (l) =>
        (l as unknown as { "source-layer"?: string })["source-layer"] ===
        "building",
    );

    // Prefer fill-extrusion layer if present.
    const preferred =
      buildingLayers.find(
        (l) => (l as { type?: string }).type === "fill-extrusion",
      ) ?? buildingLayers[0];

    const sourceId = (preferred as { source?: string } | undefined)?.source;
    if (!sourceId) return;

    // OpenMapTiles / MapTiler building height fields (often present)
    const heightFromLevels: unknown[] = [
      "*",
      ["coalesce", ["to-number", ["get", "building:levels"]], 1],
      3.2,
    ];

    const heightExpr: unknown[] = [
      "coalesce",
      ["get", "render_height"],
      ["get", "height"],
      heightFromLevels,
      6,
    ];

    const baseExpr: unknown[] = [
      "coalesce",
      ["get", "render_min_height"],
      ["get", "min_height"],
      0,
    ];

    const roofHeightExpr: unknown[] = ["+", heightExpr, 0.35];

    const buildingColorIndex: unknown[] = ["%", ["to-number", ["id"]], 7];

    const bodyColorExpr: unknown[] = [
      "match",
      buildingColorIndex,
      0,
      "#d7c9b0",
      1,
      "#baaa8a",
      2,
      "#d6b98c",
      3,
      "#b0926e",
      4,
      "#c7b194",
      5,
      "#d7c3a1",
      6,
      "#bfa783",
      "#c5af92",
    ];

    const roofColorExpr: unknown[] = [
      "match",
      buildingColorIndex,
      0,
      "#e2d4b8",
      1,
      "#d1c1a0",
      2,
      "#e4d3b2",
      3,
      "#c9b09b",
      4,
      "#ddc9ae",
      5,
      "#eee0b6",
      6,
      "#d4c4a4",
      "#dfd1b0",
    ];

    map.addLayer({
      id: "3d-buildings-base",
      type: "fill-extrusion",
      source: sourceId,
      "source-layer": "building",
      minzoom: 12,
      paint: {
        "fill-extrusion-color": bodyColorExpr,
        "fill-extrusion-height": heightExpr,
        "fill-extrusion-base": baseExpr,
        "fill-extrusion-opacity": 0.95,
        "fill-extrusion-vertical-gradient": true,
      } as Record<string, unknown>,
    } as Parameters<typeof map.addLayer>[0]);

    map.addLayer({
      id: "3d-buildings-roof",
      type: "fill-extrusion",
      source: sourceId,
      "source-layer": "building",
      minzoom: 14,
      paint: {
        "fill-extrusion-color": roofColorExpr,
        "fill-extrusion-height": roofHeightExpr,
        "fill-extrusion-base": heightExpr,
        "fill-extrusion-opacity": 0.95,
        "fill-extrusion-vertical-gradient": false,
      } as Record<string, unknown>,
    } as Parameters<typeof map.addLayer>[0]);

    map.addLayer(
      {
        id: "3d-buildings-outline",
        type: "line",
        source: sourceId,
        "source-layer": "building",
        minzoom: 12,
        paint: {
          "line-color": "rgba(24, 24, 24, 0.18)",
          "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.4, 16, 1.2],
        },
      },
      "3d-buildings-base",
    );
  }, [map]);

  return null;
}
