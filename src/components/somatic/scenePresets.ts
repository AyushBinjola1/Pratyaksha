export interface SceneWall {
  position: [number, number, number];
  size: [number, number, number];
}

export interface SceneProp {
  id: string;
  label: string;
  kind: "table" | "drawer" | "fan" | "bench" | "seat" | "dashboard" | "lamp" | "tree" | "pillar" | "frame" | "panel";
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
}

export interface ScenePreset {
  floor: [number, number];
  camera: [number, number, number];
  walls: SceneWall[];
  props: SceneProp[];
}

export const scenePresets: Record<string, ScenePreset> = {
  "small-room": {
    floor: [4, 4],
    camera: [0, 1.2, 6],
    walls: [
      { position: [-2, 1.25, 0], size: [0.06, 2.5, 4] },
      { position: [2, 1.25, 0], size: [0.06, 2.5, 4] },
      { position: [0, 1.25, -2], size: [4, 2.5, 0.06] },
      { position: [-0.85, 1.25, 2], size: [1.7, 2.5, 0.06] },
      { position: [1.55, 1.25, 2], size: [0.9, 2.5, 0.06] },
    ],
    props: [
      { id: "desk", label: "Desk/Table", kind: "table", position: [-0.9, 0, -0.8], scale: [1.0, 0.9, 0.6] },
      { id: "drawer", label: "Drawer", kind: "drawer", position: [-1.5, 0, -0.7], scale: [0.5, 0.78, 0.5] },
      { id: "fan", label: "Table Fan", kind: "fan", position: [-0.85, 0.85, -0.75], scale: [0.55, 0.55, 0.55] },
      { id: "bed", label: "Bed", kind: "bench", position: [0.9, 0, -0.9], scale: [1.1, 0.5, 0.8] },
      { id: "door", label: "Main Door", kind: "frame", position: [1.2, 0, 1.97], scale: [0.9, 2.05, 0.08] },
      { id: "window", label: "Window", kind: "panel", position: [-1.97, 1.35, -0.5], scale: [0.08, 0.95, 1.2] },
    ],
  },
  vehicle: {
    floor: [2, 3.5],
    camera: [0, 1.1, 5],
    walls: [
      { position: [-1, 0.75, 0], size: [0.06, 1.5, 3.5] },
      { position: [1, 0.75, 0], size: [0.06, 1.5, 3.5] },
      { position: [0, 0.75, -1.75], size: [2, 1.5, 0.06] },
      { position: [0, 1.1, 1.5], size: [2, 0.8, 0.06] },
    ],
    props: [
      { id: "driver-seat", label: "Driver Seat", kind: "seat", position: [-0.45, 0, 0.4], scale: [0.7, 0.75, 0.6] },
      { id: "passenger-seat", label: "Passenger Seat", kind: "seat", position: [0.45, 0, 0.4], scale: [0.7, 0.75, 0.6] },
      { id: "rear-seat", label: "Rear Seat", kind: "bench", position: [0, 0, -0.7], scale: [1.2, 0.45, 0.7] },
      { id: "dashboard", label: "Dashboard", kind: "dashboard", position: [0, 0.55, 1.2], scale: [1.4, 0.45, 0.35] },
      { id: "windshield", label: "Windshield", kind: "panel", position: [0, 1.1, 1.45], scale: [1.8, 0.7, 0.08] },
    ],
  },
  apartment: {
    floor: [6.2, 6.2],
    camera: [0, 1.3, 7.4],
    walls: [
      { position: [-3.1, 1.25, 0], size: [0.06, 2.5, 6.2] },
      { position: [3.1, 1.25, 0], size: [0.06, 2.5, 6.2] },
      { position: [0, 1.25, -3.1], size: [6.2, 2.5, 0.06] },
      { position: [0, 1.25, 3.1], size: [6.2, 2.5, 0.06] },
      { position: [0, 1.25, 0], size: [0.06, 2.5, 3.2] },
    ],
    props: [
      { id: "table", label: "Dining Table", kind: "table", position: [-1.2, 0, -1.05], scale: [1.2, 0.85, 0.75] },
      { id: "drawer", label: "Storage Drawer", kind: "drawer", position: [-2.15, 0, -1.05], scale: [0.6, 0.78, 0.58] },
      { id: "bed", label: "Bedroom Zone", kind: "bench", position: [1.8, 0, -1.2], scale: [1.5, 0.55, 0.95] },
      { id: "kitchen-window", label: "Kitchen Window", kind: "panel", position: [-3.07, 1.4, 1.0], scale: [0.08, 0.95, 1.6] },
      { id: "door", label: "Main Entrance", kind: "frame", position: [2.0, 0, 3.08], scale: [1.0, 2.1, 0.08] },
    ],
  },
  street: {
    floor: [20, 20],
    camera: [0, 2, 14],
    walls: [],
    props: [
      { id: "lamp", label: "Street Light", kind: "lamp", position: [-4, 0, 3], scale: [0.8, 2.0, 0.8] },
      { id: "lamp-2", label: "Street Light 2", kind: "lamp", position: [4, 0, -5], scale: [0.8, 2.0, 0.8] },
      { id: "bench", label: "Bench / Barrier", kind: "bench", position: [3, 0, -2], scale: [1.5, 0.48, 0.55] },
      { id: "wall-panel", label: "Building Wall", kind: "panel", position: [9.5, 1.4, 0], scale: [0.08, 2.8, 6] },
      { id: "wall-panel-2", label: "Building Wall 2", kind: "panel", position: [-9.5, 1.4, 0], scale: [0.08, 2.8, 6] },
    ],
  },
  "open-ground": {
    floor: [20, 20],
    camera: [0, 2, 14],
    walls: [],
    props: [
      { id: "tree-1", label: "Tree / Post", kind: "tree", position: [-4, 0, -3], scale: [1.2, 1.2, 1.2] },
      { id: "tree-2", label: "Boundary Marker", kind: "tree", position: [5, 0, 4], scale: [1.0, 1.0, 1.0] },
      { id: "center-bench", label: "Center Marker", kind: "bench", position: [0.5, 0, 1.5], scale: [1.2, 0.4, 0.5] },
    ],
  },
  "large-hall": {
    floor: [8, 8],
    camera: [0, 1.6, 8.5],
    walls: [
      { position: [-4, 2, 0], size: [0.08, 4, 8] },
      { position: [4, 2, 0], size: [0.08, 4, 8] },
      { position: [0, 2, -4], size: [8, 4, 0.08] },
      { position: [0, 2, 4], size: [8, 4, 0.08] },
    ],
    props: [
      { id: "pillar-left", label: "Pillar", kind: "pillar", position: [-1.75, 0, 0.2], scale: [1.0, 1.0, 1.0] },
      { id: "pillar-right", label: "Pillar", kind: "pillar", position: [1.7, 0, -0.5], scale: [1.0, 1.0, 1.0] },
      { id: "stage", label: "Stage / Platform", kind: "bench", position: [0, 0, -2.4], scale: [2.6, 0.55, 1.2] },
      { id: "entry", label: "Main Entrance", kind: "frame", position: [0, 0, 3.95], scale: [1.4, 2.4, 0.08] },
    ],
  },
  "urban-underground-parking": {
    floor: [10, 6],
    camera: [0, 1.4, 7],
    walls: [
      { position: [-5, 1.8, 0], size: [0.06, 3.6, 6] },
      { position: [5, 1.8, 0], size: [0.06, 3.6, 6] },
      { position: [0, 1.8, -3], size: [10, 3.6, 0.06] },
    ],
    props: [
      { id: "column-left", label: "Parking Column", kind: "pillar", position: [-3.5, 0, -0.3], scale: [0.9, 1.4, 0.9] },
      { id: "column-right", label: "Parking Column", kind: "pillar", position: [3.5, 0, -0.3], scale: [0.9, 1.4, 0.9] },
      { id: "security-light", label: "Ceiling Light", kind: "lamp", position: [0, 2.5, 0], scale: [0.45, 0.45, 0.45] },
      { id: "parking-bay", label: "Parking Bay", kind: "bench", position: [0, 0, 1.2], scale: [1.8, 0.38, 1.1] },
    ],
  },
};