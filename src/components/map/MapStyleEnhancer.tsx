"use client";

import { useEffect } from "react";
import { useMap } from "./MapContainer";
import { getTimeOfDay, getLightingParams } from "../../lib/building-styles";

export default function MapStyleEnhancer() {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    const updateLighting = () => {
      const time = getTimeOfDay();
      const { ambient, directional, fill } = getLightingParams(time);

      try {
        (map as unknown as { setLights?: (lights: unknown[]) => void }).setLights?.([
          { id: "ambient", type: "ambient", properties: ambient },
          { id: "sun", type: "directional", properties: directional },
          { id: "fill-light", type: "directional", properties: fill },
        ]);
      } catch {
        try {
          map.setLight({
            anchor: "map",
            color: directional.color,
            intensity: directional.intensity,
            position: [1.5, directional.direction[0], directional.direction[1]],
          });
        } catch {
          // Lighting not supported in this MapLibre version
        }
      }
    };

    updateLighting();
    const interval = setInterval(updateLighting, 60000);

    return () => clearInterval(interval);
  }, [map]);

  return null;
}