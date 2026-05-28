"use client";

import { useCallback } from "react";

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
  id?: number;
  properties?: BuildingProperties;
  geometry: unknown;
};

type BuildingFeatureCollection = {
  type: "FeatureCollection";
  features: BuildingFeature[];
};

type OverpassElement = {
  type: string;
  id: number;
  tags?: Record<string, string>;
  geometry?: Array<{ lat: number; lon: number }>;
};

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const CACHE_TTL = 5 * 60 * 1000;

const overpassCache = new Map<string, { data: BuildingFeatureCollection; timestamp: number }>();

export function useBuildings() {
  const fetchBuildingsFromOverpass = useCallback(async (bbox: [number, number, number, number]): Promise<BuildingFeatureCollection> => {
    const cacheKey = bbox.join(",");
    const cached = overpassCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }

    const [west, south, east, north] = bbox;

    const query = `
      [out:json][timeout:25];
      (
        way["building"](${south},${west},${north},${east});
      );
      out geom;
    `;

    try {
      const response = await fetch(OVERPASS_URL, {
        method: "POST",
        body: `data=${encodeURIComponent(query)}`,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      if (!response.ok) {
        throw new Error(`Overpass API error: ${response.status}`);
      }

      const data: { elements: OverpassElement[] } = await response.json();

      const features: BuildingFeature[] = data.elements
        .filter((el): el is OverpassElement & { geometry: Array<{ lat: number; lon: number }> } =>
          el.type === "way" && el.geometry !== undefined && el.geometry.length >= 3
        )
        .map((el) => {
          const height = el.tags?.height ? parseFloat(el.tags.height) : undefined;
          const levels = el.tags?.["building:levels"] ? parseFloat(el.tags["building:levels"]) : undefined;
          const minHeight = el.tags?.["min_height"] ? parseFloat(el.tags["min_height"]) : undefined;

          return {
            type: "Feature",
            id: el.id,
            properties: {
              height: height || (levels ? levels * 3.2 : undefined),
              min_height: minHeight,
              "building:levels": levels,
              building: el.tags?.building || "yes",
            },
            geometry: {
              type: "Polygon",
              coordinates: [[el.geometry.map((p) => [p.lon, p.lat])]]
            }
          };
        });

      const featureCollection: BuildingFeatureCollection = {
        type: "FeatureCollection",
        features,
      };

      overpassCache.set(cacheKey, { data: featureCollection, timestamp: Date.now() });
      return featureCollection;
    } catch (err) {
      console.warn("Overpass API failed, falling back to cache or empty:", err);

      if (cached) {
        return cached.data;
      }

      return { type: "FeatureCollection", features: [] };
    }
  }, []);

  return { fetchBuildingsFromOverpass };
}