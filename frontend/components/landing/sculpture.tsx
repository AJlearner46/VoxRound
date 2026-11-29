"use client";
import * as React from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

/** Torus knot with transverse ribs: vertices are pushed along their normals by a sine of the tube position. */
function useRibbedKnot() {
  return React.useMemo(() => {
    const tubular = 420;
    const radial = 48;
    const g = new THREE.TorusKnotGeometry(1, 0.36, tubular, radial, 2, 3);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const nor = g.attributes.normal as THREE.BufferAttribute;
    const ribs = 54;
    for (let i = 0; i < pos.count; i++) {
      const u = Math.floor(i / (radial + 1)) / tubular;
      const d = 0.045 * Math.max(0, Math.sin(u * Math.PI * 2 * ribs)) ** 0.7;
      pos.setXYZ(i, pos.getX(i) + nor.getX(i) * d, pos.getY(i) + nor.getY(i) * d, pos.getZ(i) + nor.getZ(i) * d);
    }
    g.computeVertexNormals();
    return g;
  }, []);
}

function Knot() {
  const ref = React.useRef<THREE.Mesh>(null);
  const geometry = useRibbedKnot();
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    m.rotation.y += dt * 0.14;
    m.rotation.x = 0.35 + Math.sin(performance.now() / 6000) * 0.06;
  });
  return (
    <mesh ref={ref} geometry={geometry} rotation={[0.35, 0, 0.2]}>
      <meshPhysicalMaterial color="#17171c" metalness={1} roughness={0.3} clearcoat={0.5} clearcoatRoughness={0.35} envMapIntensity={1.15} />
    </mesh>
  );
}

/** Default export so it can be loaded with next/dynamic. `visible` pauses the render loop off-screen. */
export default function Sculpture({ visible, onReady }: { visible: boolean; onReady: () => void }) {
  return (
    <Canvas
      frameloop={visible ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 4.3], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        onReady();
      }}
      aria-hidden
    >
      <ambientLight intensity={0.15} />
      <pointLight position={[-3, 1, 2]} intensity={14} color="#8B5CF6" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3.2} position={[0, 4, 2]} scale={[8, 1.2, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.6} position={[-4, 0, 1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#c4b5fd" />
        <Lightformer form="rect" intensity={1.4} position={[4, -1, -1]} rotation-y={-Math.PI / 2} scale={[6, 1.5, 1]} color="#5eead4" />
        <Lightformer form="ring" intensity={1} position={[0, 0, -4]} scale={5} color="#ffffff" />
      </Environment>
      <Knot />
    </Canvas>
  );
}
