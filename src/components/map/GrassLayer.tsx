"use client";

import { useEffect } from "react";
import { useMap } from "./MapContainer";
import type { FillLayerSpecification, FilterSpecification } from "maplibre-gl";

export default function GrassLayer() {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (map.getLayer("grass-base")) return;

    try {
      const styleLayers = map.getStyle().layers ?? [];

       // Find landuse layer to get source ID
       const landuseLayer = styleLayers.find(
         (layer): layer is FillLayerSpecification =>
           (layer as { "source-layer"?: string })["source-layer"] === "landuse",
       );

      if (!landuseLayer || !landuseLayer.source) return;

      const sourceId = landuseLayer.source;

      // Extract duplicated filter to constant
      const grassFilter: FilterSpecification = [
        "any",
        ["==", ["get", "class"], "park"],
        ["==", ["get", "class"], "garden"],
        ["==", ["get", "class"], "meadow"],
        ["==", ["get", "class"], "grass"],
        ["==", ["get", "class"], "recreation_ground"],
        ["==", ["get", "class"], "pitch"],
        ["==", ["get", "class"], "track"],
      ];

      map.addLayer({
        id: "grass-base",
        type: "fill",
        source: sourceId,
        "source-layer": "landuse",
        filter: grassFilter,
        minzoom: 10,
        paint: {
          "fill-color": [
            "interpolate",
            ["linear"],
            ["zoom"],
            10,
            "#3a7a2f",
            14,
            "#4CAF50",
            18,
            "#81C784",
          ],
          "fill-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            10,
            0.35,
            14,
            0.65,
            18,
            0.85,
          ],
        },
      });

      map.addLayer({
        id: "grass-detail",
        type: "fill",
        source: sourceId,
        "source-layer": "landuse",
        filter: grassFilter,
        minzoom: 15,
        paint: {
          "fill-pattern": "grass-texture",
          "fill-opacity": 0.4,
        },
      });

      // Handle grass texture generation with cleanup function
      const handleStyleImageMissing = (e: { id: string }) => {
        if (e.id === "grass-texture" && !map.hasImage("grass-texture")) {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = 64;
            canvas.height = 64;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              const imgData = ctx.createImageData(64, 64);
              const data = imgData.data;
              for (let i = 0; i < data.length; i += 4) {
                const shade = 120 + Math.random() * 30;
                data[i] = shade;
                data[i + 1] = shade + 30;
                data[i + 2] = shade - 20;
                data[i + 3] = Math.random() * 100;
              }
               ctx.putImageData(imgData, 0, 0);
               // @ts-expect-error - Canvas element is compatible with addImage despite typing differences
               map.addImage("grass-texture", canvas);
            }
          } catch (textureError) {
            console.warn("Failed to generate grass texture:", textureError);
          }
        }
      };

      map.on("styleimagemissing", handleStyleImageMissing);

      // Cleanup function
      return () => {
        if (map.getLayer("grass-base")) {
          map.removeLayer("grass-base");
        }
        if (map.getLayer("grass-detail")) {
          map.removeLayer("grass-detail");
        }
        map.off("styleimagemissing", handleStyleImageMissing);
      };
    } catch (error) {
      console.error("Error initializing GrassLayer:", error);
    }
  }, [map]);

  return null;
}