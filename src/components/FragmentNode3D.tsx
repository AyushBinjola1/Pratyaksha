import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type FragmentConfidence = "high" | "partial" | "contradiction";

interface FragmentNodeProps {
  position: [number, number, number];
  confidence: FragmentConfidence;
  floatOffset?: number;
  onClick?: () => void;
  onHover?: (hovering: boolean) => void;
  selected?: boolean;
}

const COLORS: Record<FragmentConfidence, string> = {
  high: "#00E5C0",
  partial: "#FFB03B",
  contradiction: "#FF5C5C",
};

const EMISSIVE_INTENSITY: Record<FragmentConfidence, number> = {
  high: 0.35,
  partial: 0.25,
  contradiction: 0.4,
};

export function FragmentNode({
  position,
  confidence,
  floatOffset = 0,
  onClick,
  onHover,
  selected = false,
}: FragmentNodeProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const wireRef = useRef<THREE.LineSegments>(null);
  const targetScale = useRef(1);
  const currentScale = useRef(1);

  const color = COLORS[confidence];
  const emissiveInt = EMISSIVE_INTENSITY[confidence];

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const t = performance.now() * 0.001;
    meshRef.current.position.y = position[1] + Math.sin(t * 0.8 + floatOffset) * 0.12;

    // Smooth scale interpolation
    currentScale.current += (targetScale.current - currentScale.current) * 0.12;
    if (selected) {
      meshRef.current.scale.setScalar(currentScale.current * 1.25);
    } else {
      meshRef.current.scale.setScalar(currentScale.current);
    }

    // Rotate wireframe slowly
    if (wireRef.current) {
      wireRef.current.rotation.y += delta * 0.3;
      wireRef.current.rotation.x += delta * 0.15;
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
        onPointerEnter={() => { targetScale.current = 1.2; onHover?.(true); }}
        onPointerLeave={() => { targetScale.current = 1.0; onHover?.(false); }}
      >
        <sphereGeometry args={[0.22, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveInt}
          metalness={0.7}
          roughness={0.25}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Outer wireframe shell */}
      <lineSegments ref={wireRef}>
        <wireframeGeometry args={[new THREE.SphereGeometry(0.3, 12, 12)]} />
        <lineBasicMaterial
          color={color}
          transparent
          opacity={selected ? 0.35 : 0.12}
        />
      </lineSegments>

      {/* Glow halo */}
      <mesh>
        <sphereGeometry args={[selected ? 0.38 : 0.32, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={selected ? 0.07 : 0.03} />
      </mesh>

      {/* Point light for node illumination */}
      <pointLight color={color} intensity={selected ? 0.8 : 0.4} distance={1.5} decay={2} />
    </group>
  );
}
