import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Float, Text, Billboard } from "@react-three/drei";
import * as THREE from "three";
import type { Fragment } from "@/contexts/ClientContext";

interface RCWNode {
  label: string;
  type: string;
  resonance: number;
  variance: boolean;
  sessions: number[];
  fragments?: string[];
}

interface Props {
  fragments: Fragment[];
  rcwNodes: RCWNode[];
  sessionCount: number;
}

const GRID = 5;
const FLOOR_Y = -2.5;

function toScene(x: number, y: number, z: number): [number, number, number] {
  return [
    (x / 100) * GRID - GRID / 2,
    (y / 100) * GRID - GRID / 2,
    (z / 100) * (GRID / 2) - GRID / 4,
  ];
}

function PointCloudMesh({ fragments, rcwNodes }: { fragments: Fragment[]; rcwNodes: RCWNode[] }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const glowRef = useRef<THREE.InstancedMesh>(null);

  // Map fragment labels to RCW nodes since fragments array isn't always available
  const rcwByLabel = useMemo(() => {
    const map = new Map<string, RCWNode>();
    for (const node of rcwNodes) {
      map.set(node.label, node);
    }
    return map;
  }, [rcwNodes]);

  const data = useMemo(() => {
    const positions: [number, number, number][] = [];
    const colors: [number, number, number][] = [];
    const scales: number[] = [];
    const isSpectral: boolean[] = [];

    for (const f of fragments) {
      const pos = toScene(f.x, f.y, f.z);
      positions.push(pos);

      const node = rcwByLabel.get(f.label || "");
      const resonance = node?.resonance ?? f.confidence;
      const variance = node?.variance ?? false;

      if (variance) {
        colors.push([0.55, 0.55, 0.6]);
        scales.push(0.06);
        isSpectral.push(true);
      } else if (resonance >= 0.8) {
        const t = (resonance - 0.8) / 0.2;
        colors.push([t * 0.1, 0.82 - t * 0.2, 0.75 - t * 0.1]);
        scales.push(0.1 + resonance * 0.08);
        isSpectral.push(false);
      } else if (resonance >= 0.5) {
        colors.push([0.9, 0.6, 0.2]);
        scales.push(0.07 + resonance * 0.05);
        isSpectral.push(false);
      } else {
        colors.push([0.85, 0.25, 0.25]);
        scales.push(0.06);
        isSpectral.push(false);
      }
    }

    return { positions, colors, scales, isSpectral };
  }, [fragments, rcwByLabel]);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < data.positions.length; i++) {
      const [x, y, z] = data.positions[i];
      const pulse = data.isSpectral[i] ? 0.5 + Math.sin(t * 2 + i) * 0.3 : 1;
      const s = data.scales[i] * pulse;

      dummy.position.set(x, y, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);

      const [r, g, b] = data.colors[i];
      color.setRGB(r, g, b);
      meshRef.current.setColorAt(i, color);
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;

    // Glow shells
    if (glowRef.current) {
      for (let i = 0; i < data.positions.length; i++) {
        if (data.isSpectral[i]) {
          dummy.scale.set(0, 0, 0);
        } else {
          const [x, y, z] = data.positions[i];
          const gs = data.scales[i] * 2.5 + Math.sin(t * 1.5 + i * 0.7) * 0.03;
          dummy.position.set(x, y, z);
          dummy.scale.set(gs, gs, gs);
        }
        dummy.updateMatrix();
        glowRef.current.setMatrixAt(i, dummy.matrix);

        const [r, g, b] = data.colors[i];
        color.setRGB(r, g, b);
        glowRef.current.setColorAt(i, color);
      }
      glowRef.current.instanceMatrix.needsUpdate = true;
      if (glowRef.current.instanceColor) glowRef.current.instanceColor.needsUpdate = true;
    }
  });

  if (fragments.length === 0) return null;

  return (
    <>
      <instancedMesh ref={meshRef} args={[undefined, undefined, fragments.length]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial toneMapped={false} emissiveIntensity={0.6} emissive="white" />
      </instancedMesh>
      <instancedMesh ref={glowRef} args={[undefined, undefined, fragments.length]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial transparent opacity={0.08} />
      </instancedMesh>
    </>
  );
}

export default function VolumetricPointCloud({ fragments, rcwNodes, sessionCount }: Props) {
  return (
    <div className="relative h-80 w-full rounded-lg border border-border overflow-hidden" style={{ background: "radial-gradient(ellipse at center, hsl(216 50% 12%), hsl(216 58% 6%))" }}>
      <Canvas
        camera={{ position: [0, 1.5, 6], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        frameloop={fragments.length > 0 ? "always" : "demand"}
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 3, 0]} intensity={0.5} color="hsl(174 70% 50%)" />
        <gridHelper args={[5, 10, "hsl(174 70% 50%)", "hsl(212 34% 28%)"]} position={[0, FLOOR_Y + 0.02, 0]} />
        <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5, 5]} />
          <meshBasicMaterial transparent opacity={0.08} color="hsl(174 70% 50%)" />
        </mesh>

        {fragments.length > 0 && <PointCloudMesh fragments={fragments} rcwNodes={rcwNodes} />}

        {/* Legend labels */}
        <Billboard position={[-2.2, 2, 0]}>
          <Text fontSize={0.1} color="hsl(174 70% 50%)">HIGH RESONANCE</Text>
        </Billboard>
        <Billboard position={[2.2, 2, 0]}>
          <Text fontSize={0.1} color="hsl(210 20% 60%)">SPECTRAL VARIANCE</Text>
        </Billboard>

        <OrbitControls enablePan={false} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={10} />
      </Canvas>

      {fragments.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-full border border-primary/20 bg-background/60 px-4 py-2 font-mono text-[10px] text-primary backdrop-blur-sm">
            3D heatmap ready — add fragments to populate the point cloud
          </div>
        </div>
      )}
    </div>
  );
}
