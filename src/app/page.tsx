"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";
import MapContainer from "@/components/map/MapContainer";
import BuildingLayer from "@/components/map/BuildingLayer";
import BuildingLayer3D from "@/components/map/BuildingLayer3D";
import GeofenceLayer from "@/components/map/GeofenceLayer";
import DriverMarkers from "@/components/map/DriverMarkers";
import OrderLayer from "@/components/map/OrderLayer";
import RoutingLayer from "@/components/map/RoutingLayer";
import CameraFollow from "@/components/map/CameraFollow";
import GeocoderSearch from "@/components/map/GeocoderSearch";
import MapControls from "@/components/map/MapControls";
import MapStyleEnhancer from "@/components/map/MapStyleEnhancer";
import NavigationPanel from "@/components/map/NavigationPanel";
import DriverPanel from "@/components/map/DriverPanel";
import PendingOrdersPanel from "@/components/map/PendingOrdersPanel";
import RouteInfoPanel from "@/components/map/RouteInfoPanel";
import Sidebar from "@/components/sidebar/Sidebar";
import Header from "@/components/ui/Header";
import TerrainLayer from "@/components/map/TerrainLayer";
import RoadSurfaceLayer from "@/components/map/RoadSurfaceLayer";
import GrassLayer from "@/components/map/GrassLayer";
import WaterLayer from "@/components/map/WaterLayer";
export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    // Skip auth check in development for easier iteration
    if (process.env.NODE_ENV !== "development" && !isAuthenticated()) {
      router.push("/login");
    }
  }, [router]);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />

      <div className="flex flex-col flex-1 min-w-0">
        <Header />

<main className="flex-1 relative min-h-0">
           <MapContainer>
             {/* Terrain and base layers */}
             <TerrainLayer />
             <WaterLayer />
             <GrassLayer />
             {/* Map data layers */}
             <BuildingLayer />
             <BuildingLayer3D />
             <RoadSurfaceLayer />
             <GeofenceLayer />
             <DriverMarkers />
             <RoutingLayer />
             <OrderLayer />
             <CameraFollow />
             <GeocoderSearch />
             <MapStyleEnhancer />
             <MapControls />
             <DriverPanel />
             <PendingOrdersPanel />
             <NavigationPanel />
           </MapContainer>
           <RouteInfoPanel />
         </main>
      </div>
    </div>
  );
}
