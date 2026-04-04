import { Suspense, memo, useCallback, useMemo } from "react";
import { Canvas, ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Grid, Text, Billboard, Float, Line } from "@react-three/drei";
import { Fragment } from "@/contexts/ClientContext";
import { EnvironmentAnchor } from "@/components/EnvironmentTemplate";
import { scenePresets, type SceneProp } from "@/components/somatic/scenePresets";
import type { VoiceExtractedFragment } from "@/lib/voiceExtraction";

type FragmentType = "sound" | "smell" | "haptic" | "visual" | "actor";

const typeColors: Record<FragmentType, string> = {
  sound: "hsl(205 88% 74%)",
  smell: "hsl(155 68% 66%)",
  haptic: "hsl(42 96% 64%)",
  visual: "hsl(264 82% 78%)",
  actor: "hsl(0 84% 69%)",
};

const GRID_SIZE = 5;
const DEPTH_SIZE = 2.5;
const FLOOR_Y = -2.5;

const presetAliases: Record<string, string> = {
  "urban-underground-parking": "street",
  "urban-underground": "street",
  "underground-parking": "street",
  "underground-garage": "street",
};

function normalizePresetKey(preset: string): string {
  return preset
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

function resolveScenePresetKey(preset?: string): string {
  const fallback = "street";
  if (!preset) return fallback;
  const normalized = normalizePresetKey(preset);
  if (scenePresets[normalized]) return normalized;
  if (presetAliases[normalized] && scenePresets[presetAliases[normalized]]) {
    return presetAliases[normalized];
  }
  return fallback;
}

function toScenePosition(x: number, y: number, z: number): [number, number, number] {
  return [
    (x / 100) * GRID_SIZE - GRID_SIZE / 2,
    (y / 100) * GRID_SIZE - GRID_SIZE / 2,
    (z / 100) * DEPTH_SIZE - DEPTH_SIZE / 2,
  ];
}

function SceneLabel({
  position,
  color,
  children,
  fontSize = 0.08,
}: {
  position: [number, number, number];
  color: string;
  children: string;
  fontSize?: number;
}) {
  return (
    <Billboard position={position}>
      <Suspense fallback={null}>
        <Text
          fontSize={fontSize}
          color={color}
          anchorY="bottom"
          outlineWidth={0.004}
          outlineColor="rgba(8, 12, 20, 0.9)"
        >
          {children}
        </Text>
      </Suspense>
    </Billboard>
  );
}

function ScenePropMesh({ prop, animate }: { prop: SceneProp; animate: boolean }) {
  const Wrapper = animate ? Float : "group";
  const wrapperProps = animate
    ? { floatIntensity: 0.18, rotationIntensity: 0.06, speed: 1.5 }
    : {};

  const scale = prop.scale || [1, 1, 1];
  const rotation = prop.rotation || [0, 0, 0];

  const shellColor = "hsl(212 32% 30%)";
  const accentColor = "hsl(174 70% 50%)";
  const glowColor = "hsl(210 36% 92%)";

  const content = (
    <group position={prop.position} rotation={rotation} scale={scale}>
      {prop.kind === "table" && (
        <group>
          <mesh position={[0, 0.78, 0]}>
            <boxGeometry args={[1.4, 0.12, 0.9]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          {[-0.55, 0.55].flatMap((x) => [-0.3, 0.3].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, 0.36, z]}>
              <boxGeometry args={[0.08, 0.72, 0.08]} />
              <meshStandardMaterial color={shellColor} />
            </mesh>
          )))}
        </group>
      )}

      {prop.kind === "drawer" && (
        <group>
          <mesh position={[0, 0.38, 0]}>
            <boxGeometry args={[0.72, 0.76, 0.62]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          {[0.18, 0.38, 0.58].map((y) => (
            <mesh key={y} position={[0, y, 0.32]}>
              <boxGeometry args={[0.56, 0.1, 0.04]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.08} />
            </mesh>
          ))}
        </group>
      )}

      {prop.kind === "fan" && (
        <group>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.2, 0.24, 0.14, 18]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.42, 12]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.03, 10, 26]} />
            <meshStandardMaterial color={glowColor} emissive={accentColor} emissiveIntensity={0.18} />
          </mesh>
          <mesh position={[0, 0.78, 0]}>
            <boxGeometry args={[0.26, 0.03, 0.03]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.25} />
          </mesh>
          <mesh position={[0, 0.78, 0]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.26, 0.03, 0.03]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.25} />
          </mesh>
        </group>
      )}

      {prop.kind === "bench" && (
        <group>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[1.6, 0.22, 0.72]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          <mesh position={[0, 0.62, -0.2]}>
            <boxGeometry args={[1.5, 0.28, 0.1]} />
            <meshStandardMaterial color={glowColor} emissive={accentColor} emissiveIntensity={0.1} />
          </mesh>
        </group>
      )}

      {prop.kind === "seat" && (
        <group>
          <mesh position={[0, 0.24, 0]}>
            <boxGeometry args={[0.9, 0.22, 0.8]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          <mesh position={[0, 0.72, -0.18]}>
            <boxGeometry args={[0.88, 0.74, 0.16]} />
            <meshStandardMaterial color={glowColor} emissive={accentColor} emissiveIntensity={0.08} />
          </mesh>
        </group>
      )}

      {prop.kind === "dashboard" && (
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[1.7, 0.46, 0.6]} />
          <meshStandardMaterial color={shellColor} />
        </mesh>
      )}

      {prop.kind === "lamp" && (
        <group>
          <mesh position={[0, 1.25, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 2.5, 12]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          <mesh position={[0, 2.55, 0]}>
            <sphereGeometry args={[0.14, 14, 14]} />
            <meshStandardMaterial color={glowColor} emissive={accentColor} emissiveIntensity={0.8} />
          </mesh>
        </group>
      )}

      {prop.kind === "tree" && (
        <group>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.08, 0.12, 1.2, 10]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <sphereGeometry args={[0.45, 14, 14]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.12} />
          </mesh>
        </group>
      )}

      {prop.kind === "pillar" && (
        <mesh position={[0, 1.15, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 2.3, 16]} />
          <meshStandardMaterial color={shellColor} />
        </mesh>
      )}

      {prop.kind === "frame" && (
        <group>
          <mesh position={[0, 1, 0]}>
            <boxGeometry args={[0.16, 2, 0.08]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          <mesh position={[0.38, 1, 0]}>
            <boxGeometry args={[0.16, 2, 0.08]} />
            <meshStandardMaterial color={shellColor} />
          </mesh>
          <mesh position={[0.19, 1.92, 0]}>
            <boxGeometry args={[0.54, 0.14, 0.08]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.12} />
          </mesh>
        </group>
      )}

      {prop.kind === "panel" && (
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[0.12, 1.3, 1.2]} />
          <meshStandardMaterial color={glowColor} transparent opacity={0.3} emissive={accentColor} emissiveIntensity={0.16} />
        </mesh>
      )}

      <SceneLabel position={[0, 1.45, 0]} color={accentColor}>
        {prop.label}
      </SceneLabel>
    </group>
  );

  return <Wrapper {...wrapperProps}>{content}</Wrapper>;
}

function EnvironmentWireframe({ preset, animateContext }: { preset: string; animateContext: boolean }) {
  const scene = scenePresets[preset];
  if (!scene) return null;

  return (
    <group>
      <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={scene.floor} />
        <meshStandardMaterial color="hsl(214 32% 14%)" emissive="hsl(174 70% 50%)" emissiveIntensity={0.04} transparent opacity={0.9} />
      </mesh>

      {scene.walls.map((wall, i) => (
        <mesh key={i} position={wall.position}>
          <boxGeometry args={wall.size} />
          <meshStandardMaterial
            color="hsl(212 34% 28%)"
            transparent
            opacity={0.34}
            wireframe
          />
        </mesh>
      ))}

      {scene.props.map((prop) => (
        <ScenePropMesh key={prop.id} prop={prop} animate={animateContext} />
      ))}
    </group>
  );
}

const AnchorMarker = memo(function AnchorMarker({ anchor }: { anchor: EnvironmentAnchor }) {
  const position = useMemo(() => toScenePosition(anchor.x, anchor.y, anchor.z), [anchor.x, anchor.y, anchor.z]);

  return (
    <group position={position}>
      <mesh>
        <coneGeometry args={[0.08, 0.2, 4]} />
        <meshStandardMaterial color="hsl(174 70% 50%)" emissive="hsl(174 70% 50%)" emissiveIntensity={0.5} transparent opacity={0.7} />
      </mesh>
      <SceneLabel position={[0, 0.25, 0]} color="hsl(174 70% 50%)">
        {anchor.label}
      </SceneLabel>
    </group>
  );
});

const FragmentSphere = memo(function FragmentSphere({
  fragment,
  isSelected,
  onClick,
}: {
  fragment: Fragment;
  isSelected: boolean;
  onClick: () => void;
}) {
  const fragType = fragment.type as string;
  const color = typeColors[fragType as FragmentType] || "#2DD4BF";
  const isActor = fragType === "actor";
  const baseScale = isActor ? 0.22 : 0.15 + fragment.confidence * 0.15;
  const position = useMemo(() => toScenePosition(fragment.x, fragment.y, fragment.z), [fragment.x, fragment.y, fragment.z]);

  return (
    <mesh
      position={position}
      scale={baseScale}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {isActor ? (
        <octahedronGeometry args={[1, 0]} />
      ) : (
        <sphereGeometry args={[1, 10, 10]} />
      )}
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={isSelected ? 0.8 : 0.3}
        transparent
        opacity={fragment.confidence * 0.9 + 0.1}
      />
      {isSelected && (
        <mesh scale={1.8}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial
            color={color}
            transparent
            opacity={0.1}
            wireframe
          />
        </mesh>
      )}
    </mesh>
  );
});

const PreviewFragmentMarker = memo(function PreviewFragmentMarker({ fragment }: { fragment: VoiceExtractedFragment }) {
  const color = typeColors[fragment.type as FragmentType] || "hsl(174 70% 50%)";
  const position = useMemo(() => toScenePosition(fragment.x, fragment.y, fragment.z), [fragment.x, fragment.y, fragment.z]);
  const floorOffset = FLOOR_Y - position[1];

  return (
    <group position={position}>
      <mesh scale={0.16}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} transparent opacity={0.45} />
      </mesh>
      <mesh scale={0.34}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial color={color} transparent opacity={0.12} wireframe />
      </mesh>
      <Line points={[[0, 0, 0], [0, floorOffset, 0]]} color={color} transparent opacity={0.32} />
      <SceneLabel position={[0, 0.28, 0]} color={color} fontSize={0.07}>
        PREVIEW
      </SceneLabel>
    </group>
  );
});

function ClickPlane({
  onPlace,
  floorSize,
}: {
  onPlace: (x: number, y: number, z: number) => void;
  floorSize?: [number, number];
}) {
  const [fw, fd] = floorSize || [GRID_SIZE, GRID_SIZE];

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      const point = e.point;
      const x = ((point.x + fw / 2) / fw) * 100;
      const z = ((point.z + fd / 2) / fd) * 100;
      const y = 10 + Math.random() * 30;
      if (x >= 0 && x <= 100 && z >= 0 && z <= 100) {
        onPlace(x, y, z);
      }
    },
    [onPlace, fw, fd]
  );

  return (
    <mesh
      position={[0, FLOOR_Y + 0.01, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      onClick={handleClick}
    >
      <planeGeometry args={[fw + 1, fd + 1]} />
      <meshBasicMaterial transparent opacity={0} side={2} />
    </mesh>
  );
}

function WallClickSurface({
  wall,
  floorSize,
  onPlace,
}: {
  wall: { position: [number, number, number]; size: [number, number, number] };
  floorSize: [number, number];
  onPlace: (x: number, y: number, z: number) => void;
}) {
  const [fw, fd] = floorSize;
  const isXWall = wall.size[0] < 0.2; // thin in X → side wall (faces X)
  const isZWall = wall.size[2] < 0.2; // thin in Z → front/back wall (faces Z)

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      const p = e.point;
      // Map world coords to 0-100. For walls, height → y, and the other axis → x or z
      if (isXWall) {
        const x = ((p.x + fw / 2) / fw) * 100;
        const y = ((p.y - FLOOR_Y) / (wall.size[1])) * 100;
        const z = ((p.z + fd / 2) / fd) * 100;
        onPlace(Math.max(0, Math.min(100, x)), Math.max(5, Math.min(95, y)), Math.max(0, Math.min(100, z)));
      } else if (isZWall) {
        const x = ((p.x + fw / 2) / fw) * 100;
        const y = ((p.y - FLOOR_Y) / (wall.size[1])) * 100;
        const z = ((p.z + fd / 2) / fd) * 100;
        onPlace(Math.max(0, Math.min(100, x)), Math.max(5, Math.min(95, y)), Math.max(0, Math.min(100, z)));
      }
    },
    [onPlace, fw, fd, isXWall, isZWall, wall.size]
  );

  return (
    <mesh position={wall.position} onClick={handleClick}>
      <boxGeometry args={[
        wall.size[0] < 0.2 ? 0.15 : wall.size[0],
        wall.size[1],
        wall.size[2] < 0.2 ? 0.15 : wall.size[2],
      ]} />
      <meshBasicMaterial transparent opacity={0} side={2} />
    </mesh>
  );
}

interface SomaticGrid3DProps {
  fragments: Fragment[];
  previewFragments?: VoiceExtractedFragment[];
  selectedFragment: string | null;
  onSelectFragment: (id: string | null) => void;
  onPlaceFragment: (x: number, y: number, z: number) => void;
  enabled: boolean;
  environmentPreset?: string;
  environmentAnchors?: EnvironmentAnchor[];
  biometricRef?: React.MutableRefObject<{
    touchStart: number;
    touchDuration: number;
  } | null>;
}

export default function SomaticGrid3D({
  fragments,
  previewFragments = [],
  selectedFragment,
  onSelectFragment,
  onPlaceFragment,
  enabled,
  environmentPreset,
  environmentAnchors = [],
  biometricRef,
}: SomaticGrid3DProps) {
  const handlePointerDown = useCallback(() => {
    if (biometricRef?.current) {
      biometricRef.current.touchStart = performance.now();
    }
  }, [biometricRef]);

  const handlePointerUp = useCallback(() => {
    if (biometricRef?.current && biometricRef.current.touchStart > 0) {
      biometricRef.current.touchDuration =
        performance.now() - biometricRef.current.touchStart;
      biometricRef.current.touchStart = 0;
    }
  }, [biometricRef]);

  const scenePresetKey = resolveScenePresetKey(environmentPreset);
  const scene = scenePresets[scenePresetKey];
  const animateContext = enabled || previewFragments.length > 0;

  return (
    <div
      className="relative h-full min-h-[36rem] w-full"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <Canvas
        frameloop={animateContext ? "always" : "demand"}
        camera={{ position: scene?.camera || [0, 1.2, 6], fov: 50, near: 0.1, far: 100 }}
        style={{ width: "100%", height: "100%", display: "block", background: "transparent" }}
        dpr={[1, 1.15]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        performance={{ min: 0.6 }}
        onPointerMissed={() => onSelectFragment(null)}
      >
        <ambientLight intensity={1.1} />
        <directionalLight position={[4, 8, 4]} intensity={1.4} />
        <pointLight position={[0, 2.2, 0]} intensity={0.7} color="hsl(174 70% 50%)" />

        <EnvironmentWireframe preset={scenePresetKey} animateContext={animateContext} />

        {environmentAnchors.map((anchor) => (
          <AnchorMarker key={anchor.id} anchor={anchor} />
        ))}

        <Grid
          args={scene?.floor || [5, 5]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="hsl(174 70% 35%)"
          sectionSize={1}
          sectionThickness={1}
          sectionColor="hsl(48 100% 75%)"
          fadeDistance={12}
          fadeStrength={0.8}
          infiniteGrid={false}
          position={[0, FLOOR_Y, 0]}
        />

        {enabled && <ClickPlane onPlace={onPlaceFragment} floorSize={scene?.floor} />}
        {enabled && scene && scene.walls.map((wall, i) => (
          <WallClickSurface key={`wall-click-${i}`} wall={wall} floorSize={scene.floor} onPlace={onPlaceFragment} />
        ))}

        {previewFragments.map((fragment, index) => (
          <PreviewFragmentMarker key={`${fragment.label}-${index}`} fragment={fragment} />
        ))}

        {fragments.map((f) => (
          <FragmentSphere
            key={f.id}
            fragment={f}
            isSelected={f.id === selectedFragment}
            onClick={() => onSelectFragment(f.id)}
          />
        ))}

        <mesh position={[0, 0.6, 0]}>
          <sphereGeometry args={[0.18, 24, 24]} />
          <meshStandardMaterial
            color="hsl(174 82% 70%)"
            emissive="hsl(174 82% 70%)"
            emissiveIntensity={0.5}
            transparent
            opacity={0.9}
          />
        </mesh>

        <OrbitControls
          enablePan={false}
          enableZoom={true}
          enableRotate={true}
          enableDamping
          dampingFactor={0.08}
          minDistance={3}
          maxDistance={11}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 1.9}
        />
      </Canvas>
    </div>
  );
}
