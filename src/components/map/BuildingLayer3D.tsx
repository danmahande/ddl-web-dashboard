"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { useMap } from "./MapContainer";
import { getTimeOfDay } from "../../lib/building-styles";

type BuildingProperties = {
  height?: number | string;
  render_height?: number | string;
  min_height?: number | string;
  render_min_height?: number | string;
  "building:levels"?: number | string;
  building?: string;
};

type BuildingFeature = {
  type: "Feature";
  id?: string | number;
  properties?: BuildingProperties;
  geometry: unknown;
};

type BuildingFeatureCollection = {
  type: "FeatureCollection";
  features: BuildingFeature[];
};

/**
 * BuildingLayer3D - Renders 3D building extrusions from local GeoJSON footprints.
 * Uses MapLibre fill-extrusion for stable, high-quality 3D buildings without unsupported model layers.
 * Enhanced with time-of-day lighting and improved visual effects.
 */
export default function BuildingLayer3D() {
  const map = useMap();
  const addedRef = useRef(false);
  const [geojson, setGeojson] = useState<BuildingFeatureCollection | null>(
    null,
  );

  useEffect(() => {
    const controller = new AbortController();

    fetch("/kampala_buildings_test_3d.geojson", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load GeoJSON: ${res.status}`);
        }

        return res.json();
      })
      .then((data: unknown) => {
        if (
          data &&
          typeof data === "object" &&
          "type" in data &&
          (data as { type?: string }).type === "FeatureCollection"
        ) {
          setGeojson(data as BuildingFeatureCollection);
        } else {
          throw new Error("Invalid GeoJSON payload");
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }

        console.warn("[3D Buildings] Failed to load GeoJSON:", err);
        setGeojson({
          type: "FeatureCollection",
          features: [],
        });
      });

    return () => controller.abort();
  }, []);

  const addExtrusionLayer = useCallback(() => {
    if (!map || !geojson) return;

    const sourceId = "buildings-source";
    const extrusionLayerId = "3d-buildings-extrusion";
    const outlineLayerId = "3d-buildings-outline";

    const timeOfDay = getTimeOfDay();
    const isNight = timeOfDay < 0.15 || timeOfDay > 0.85;

    const colorExpr: (string | number | unknown[])[] = [
      "interpolate",
      ["linear"],
      ["coalesce", ["get", "render_height"], ["get", "height"], 0],
      6,
      isNight ? "#1a2332" : "#263246",
      18,
      isNight ? "#253045" : "#334155",
      32,
      isNight ? "#324054" : "#475569",
      50,
      isNight ? "#4a5a74" : "#64748b",
      80,
      isNight ? "#5a6b8a" : "#94add4",
    ];

    const heightExpr: (string | number | unknown[])[] = [
      "coalesce",
      ["to-number", ["get", "render_height"]],
      ["to-number", ["get", "height"]],
      ["*", ["coalesce", ["to-number", ["get", "building:levels"]], 1], 3.2],
      6,
    ];

    const baseExpr: (string | number | unknown[])[] = [
      "coalesce",
      ["to-number", ["get", "render_min_height"]],
      ["to-number", ["get", "min_height"]],
      0,
    ];

    try {
      const existingSource = map.getSource(sourceId) as
        | {
            setData?: (data: BuildingFeatureCollection) => void;
          }
        | undefined;

      if (existingSource?.setData) {
        existingSource.setData(geojson);
      } else {
        map.addSource(sourceId, {
          type: "geojson",
          data: geojson as unknown as string,
        });
      }
    } catch (err) {
      console.warn("[3D Buildings] Error adding source:", err);
      return;
    }

    if (!map.getLayer(extrusionLayerId)) {
      try {
        map.addLayer({
          id: extrusionLayerId,
          source: sourceId,
          type: "fill-extrusion",
          minzoom: 12,
          paint: {
            "fill-extrusion-color": colorExpr,
            "fill-extrusion-height": heightExpr,
            "fill-extrusion-base": baseExpr,
            "fill-extrusion-opacity": isNight ? 0.85 : 0.94,
            "fill-extrusion-vertical-gradient": true,
          },
          layout: {
            visibility: "visible",
          },
        } as Parameters<typeof map.addLayer>[0]);
      } catch (err) {
        console.warn("[3D Buildings] Error adding extrusion layer:", err);
      }
    }

    if (!map.getLayer(outlineLayerId)) {
      try {
        map.addLayer(
          {
            id: outlineLayerId,
            source: sourceId,
            type: "line",
            minzoom: 12,
            paint: {
              "line-color": isNight ? "rgba(180, 200, 255, 0.25)" : "rgba(15, 23, 42, 0.35)",
              "line-width": [
                "interpolate",
                ["linear"],
                ["zoom"],
                12,
                0.2,
                16,
                0.9,
              ],
            },
          },
          extrusionLayerId,
        );
      } catch (err) {
        console.warn("[3D Buildings] Error adding outline layer:", err);
      }
    }
  }, [geojson, map]);

  const addBuildingLayer = useCallback(() => {
    if (!map || !geojson) return;

    if (map.getLayer("3d-buildings-extrusion")) {
      return;
    }

    addExtrusionLayer();
  }, [map, geojson, addExtrusionLayer]);

  useEffect(() => {
    if (!map || !geojson || addedRef.current) return;

    const onStyleData = () => {
      if (addedRef.current) return;
      addBuildingLayer();
      addedRef.current = true;
    };

    if (map.isStyleLoaded()) {
      onStyleData();
    } else {
      map.on("styledata", onStyleData);
      return () => {
        map.off("styledata", onStyleData);
      };
    }
  }, [map, geojson, addBuildingLayer]);

  useEffect(() => {
    if (!map) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handleMouseMove = (e: any) => {
      if (e.features && e.features.length > 0) {
        map.getCanvas().style.cursor = "pointer";
        const f = e.features[0];
        console.log("Building:", {
          height: f.properties?.height,
          building_type: f.properties?.building,
          model: "prism",
        });
      }
    };

    const handleMouseLeave = () => {
      map.getCanvas().style.cursor = "";
    };

    map.on("mousemove", "3d-buildings-extrusion", handleMouseMove);
    map.on("mouseleave", "3d-buildings-extrusion", handleMouseLeave);
    map.on("mousemove", "3d-buildings-outline", handleMouseMove);
    map.on("mouseleave", "3d-buildings-outline", handleMouseLeave);

    return () => {
      map.off("mousemove", "3d-buildings-extrusion", handleMouseMove);
      map.off("mouseleave", "3d-buildings-extrusion", handleMouseLeave);
      map.off("mousemove", "3d-buildings-outline", handleMouseMove);
      map.off("mouseleave", "3d-buildings-outline", handleMouseLeave);
    };
  }, [map]);

  return null;
}
