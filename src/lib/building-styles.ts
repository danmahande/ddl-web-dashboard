export type BuildingType = "residential" | "commercial" | "industrial" | "retail" | "office" | "hotel" | "hospital" | "school" | "unknown";

export const BUILDING_TYPE_COLORS: Record<BuildingType, string[]> = {
  residential: ["#d7c9b0", "#baaa8a", "#d6b98c", "#c9b096"],
  commercial: ["#a8c4d4", "#8cb3d9", "#7ba3c9", "#9ab8d0"],
  industrial: ["#b8a894", "#a49480", "#bfaa91", "#a89884"],
  retail: ["#e8d4b8", "#d8c4a8", "#e0cca0", "#d4b890"],
  office: ["#c4d4e8", "#b4c4d8", "#d4e4f8", "#b8c8e0"],
  hotel: ["#d4b8c4", "#c8a8b8", "#d0a8bc", "#c0b0c8"],
  hospital: ["#f8f8f0", "#e8e8e0", "#f0f0f0", "#e0e0e0"],
  school: ["#e8d4c4", "#d8c4b4", "#e0d0c0", "#d8c8bc"],
  unknown: ["#6b7280", "#5a6474", "#7a8694", "#8b95a4"],
};

export const BUILDING_TYPE_PATTERNS: Record<BuildingType, { windows: number; floors: number }> = {
  residential: { windows: 4, floors: 6 },
  commercial: { windows: 8, floors: 12 },
  industrial: { windows: 2, floors: 4 },
  retail: { windows: 6, floors: 8 },
  office: { windows: 10, floors: 20 },
  hotel: { windows: 6, floors: 15 },
  hospital: { windows: 12, floors: 12 },
  school: { windows: 5, floors: 5 },
  unknown: { windows: 4, floors: 8 },
};

export const getBuildingType = (buildingTags: Record<string, unknown>): BuildingType => {
  const building = (buildingTags.building as string) || "";
  const tags = Object.entries(buildingTags).map(([k]) => k.toLowerCase());

  if (building.includes("residential") || tags.some(t => ["apartments", "house", "home"].includes(t))) {
    return "residential";
  }
  if (building.includes("commercial") || building.includes("office") || tags.some(t => t.includes("office"))) {
    return "office";
  }
  if (building.includes("retail") || building.includes("shop")) {
    return "retail";
  }
  if (building.includes("industrial") || building.includes("warehouse")) {
    return "industrial";
  }
  if (building.includes("hotel")) {
    return "hotel";
  }
  if (building.includes("hospital")) {
    return "hospital";
  }
  if (building.includes("school") || building.includes("college") || building.includes("university")) {
    return "school";
  }
  if (building.includes("yes") || building) {
    return "commercial";
  }
  return "unknown";
};

export const getTimeOfDay = (): number => {
  const hour = new Date().getHours() + new Date().getMinutes() / 60;
  return hour / 24;
};

export const getLightingParams = (timeOfDay: number) => {
  const sunAngle = timeOfDay * 360 - 90;
  const elevation = Math.sin((sunAngle * Math.PI) / 180) * 90;

  if (timeOfDay < 0.2 || timeOfDay > 0.85) {
    return {
      ambient: { color: "#e0e8ff", intensity: 0.15 },
      directional: { color: "#a0b0ff", intensity: 0.4, direction: [0, elevation] as [number, number] },
      fill: { color: "#ffffff", intensity: 0.2, direction: [180, elevation] as [number, number] },
    };
  }

  if (timeOfDay < 0.25) {
    return {
      ambient: { color: "#fff0e0", intensity: 0.2 },
      directional: { color: "#ffdea0", intensity: 0.8, direction: [280, elevation] as [number, number] },
      fill: { color: "#ffd4a0", intensity: 0.4, direction: [100, elevation] as [number, number] },
    };
  }

  if (timeOfDay > 0.75) {
    return {
      ambient: { color: "#ffefe0", intensity: 0.25 },
      directional: { color: "#ffb880", intensity: 0.9, direction: [260, elevation] as [number, number] },
      fill: { color: "#ffd4a0", intensity: 0.4, direction: [80, elevation] as [number, number] },
    };
  }

  return {
    ambient: { color: "#ffffff", intensity: 0.25 },
    directional: { color: "#fffbf0", intensity: 1.15, direction: [275, 30] as [number, number] },
    fill: { color: "#a8d4ff", intensity: 0.35, direction: [85, 10] as [number, number] },
  };
};

export const getHeightBasedColor = (height: number): string => {
  if (height < 10) return "#263246";
  if (height < 20) return "#334155";
  if (height < 40) return "#475569";
  if (height < 80) return "#64748b";
  return "#94add4";
};

export const getBuildingColorsByType = (buildingType: BuildingType, height: number): string[] => {
  const baseColors = BUILDING_TYPE_COLORS[buildingType];
  return baseColors.map(c => adjustBrightness(c, getHeightBrightnessFactor(height)));
};

const adjustBrightness = (hex: string, factor: number): string => {
  const r = Math.round(parseInt(hex.slice(1, 3), 16) * factor);
  const g = Math.round(parseInt(hex.slice(3, 5), 16) * factor);
  const b = Math.round(parseInt(hex.slice(5, 7), 16) * factor);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
};

const getHeightBrightnessFactor = (height: number): number => {
  if (height < 10) return 0.85;
  if (height < 30) return 0.95;
  if (height < 60) return 1.0;
  return 1.05;
};