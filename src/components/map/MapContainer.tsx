"use client";

import { useRef, useEffect, useState, createContext, useContext } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  KAMPALA_CENTER,
  KAMPALA_ZOOM,
  KAMPALA_MIN_ZOOM,
  KAMPALA_MAX_ZOOM,
  MAP_STYLE,
  KAMPALA_BOUNDS,
} from "../../lib/map-config";

const MapContext = createContext<maplibregl.Map | null>(null);

export const useMap = () => useContext(MapContext);

export default function MapContainer({
  children,
}: {
  children: React.ReactNode;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    maplibregl.setWorkerUrl?.("/maplibre-gl-worker.mjs");

    const mapInstance = new maplibregl.Map({
      container: mapRef.current,
      style: MAP_STYLE,
      center: KAMPALA_CENTER,
      zoom: KAMPALA_ZOOM,
      pitch: 65,
      bearing: -25,
      minZoom: KAMPALA_MIN_ZOOM,
      maxZoom: KAMPALA_MAX_ZOOM,
      maxBounds: KAMPALA_BOUNDS,
      attributionControl: false,
    });

    const supportsGeolocation =
      typeof window !== "undefined" &&
      "geolocation" in navigator &&
      navigator.geolocation !== undefined;

    if (supportsGeolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
            mapInstance.flyTo({
              center: [longitude, latitude],
              zoom: Math.max(KAMPALA_ZOOM, 16),
              essential: true,
            });

            new maplibregl.Marker({ color: "#1d4ed8" })
              .setLngLat([longitude, latitude])
              .addTo(mapInstance);
          }
        },
        (err) => {
          console.warn("Geolocation failed:", err);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 10_000,
          timeout: 10_000,
        },
      );
    } else {
      console.warn(
        "Geolocation is not available in this browser or context. GeolocateControl will be disabled.",
      );
    }

    const geolocateControl = supportsGeolocation
      ? new maplibregl.GeolocateControl({
          positionOptions: {
            enableHighAccuracy: true,
          },
          fitBoundsOptions: {
            maxZoom: 16,
          },
          trackUserLocation: true,
          showAccuracyCircle: true,
          showUserLocation: true,
        })
      : null;

    mapInstance.addControl(new maplibregl.NavigationControl(), "top-right");
    if (geolocateControl) {
      mapInstance.addControl(geolocateControl, "top-right");
      geolocateControl.on("error", (error) => {
        console.warn("GeolocateControl failed:", error);
      });
    }

    mapInstance.addControl(new maplibregl.ScaleControl(), "bottom-left");
    mapInstance.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      "bottom-right",
    );

    mapInstance.on("load", () => {
      if (!geolocateControl) return;
      try {
        geolocateControl.trigger();
      } catch (e) {
        console.warn("GeolocateControl trigger failed:", e);
      }
    });

    mapInstance.on(
      "styleimagemissing",
      (e: maplibregl.MapStyleImageMissingEvent) => {
        if (!mapInstance.hasImage(e.id)) {
          const blank = { width: 1, height: 1, data: new Uint8Array(4) };
          mapInstance.addImage(e.id, blank);
        }
      },
    );

    mapInstance.on("load", () => {
      // Enhanced multi-light API (MapLibre 4+) — strong directional lighting for premium depth.
      // Falls back silently if the API is unavailable.
      try {
        (
          mapInstance as unknown as {
            setLights: (lights: unknown[]) => void;
          }
        ).setLights([
          {
            id: "ambient",
            type: "ambient",
            properties: { color: "#ffffff", intensity: 0.25 },
          },
          {
            id: "sun",
            type: "directional",
            properties: {
              color: "#fffbf0",
              intensity: 1.15,
              direction: [275, 30],
            },
          },
          {
            id: "fill-light",
            type: "directional",
            properties: {
              color: "#a8d4ff",
              intensity: 0.35,
              direction: [85, 10],
            },
          },
        ]);
      } catch {
        // Older build — fall back to legacy single-light API
        try {
          mapInstance.setLight({
            anchor: "map",
            color: "#fffbf0",
            intensity: 1.0,
            position: [1.5, 275, 30],
          });
        } catch (e) {
          console.warn("setLight failed:", e);
        }
      }

      // Debug: confirm what kinds of basemap layers are present.
      // This helps verify whether the MapTiler style actually loaded expected vegetation/sidewalk layers.
      try {
        const styleLayers = mapInstance.getStyle().layers ?? [];
        const watchedSourceLayers = new Set([
          "landuse",
          "park",
          "natural",
          "vegetation",
          "sidewalk",
          "footway",
          "pedestrian",
          "path",
          "road",
        ]);

        const hits = styleLayers.reduce<Record<string, number>>(
          (acc, l) => {
            const sl = (l as { "source-layer"?: string })["source-layer"];
            if (sl && watchedSourceLayers.has(sl)) {
              acc[sl] = (acc[sl] ?? 0) + 1;
            }
            return acc;
          },
          {} as Record<string, number>,
        );

        console.debug("[Map basemap layer coverage]", hits);
      } catch (e) {
        console.warn("Could not debug basemap layer coverage:", e);
      }

      // Hide all basemap building layers (fill + fill-extrusion) — we render our own
      try {
        const styleLayers = mapInstance.getStyle().layers ?? [];
        for (const layer of styleLayers) {
          const sl = (layer as { "source-layer"?: string })["source-layer"];
          if (
            sl === "building" &&
            (layer.type === "fill" ||
              layer.type === "fill-extrusion" ||
              layer.type === "line")
          ) {
            mapInstance.setLayoutProperty(layer.id, "visibility", "none");
          }
        }
      } catch (e) {
        console.warn("Could not hide basemap building layers:", e);
      }

      setMap(mapInstance);
    });

    return () => {
      mapInstance.remove();
    };
  }, []);

  return (
    <MapContext.Provider value={map}>
      {/* Relative container so absolute-positioned overlays anchor here */}
      <div className="relative w-full h-full">
        <div ref={mapRef} className="w-full h-full" />
        {map && children}
      </div>
    </MapContext.Provider>
  );
}
