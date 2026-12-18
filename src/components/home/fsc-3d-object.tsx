
"use client";

import { useMemo } from "react";
import * as THREE from "three";

import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Float,
  OrbitControls,
  RoundedBox,
} from "@react-three/drei";

import { useReducedMotion } from "framer-motion";

function ShoppingBagModel() {
  const labelTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;

    const context = canvas.getContext("2d");
    if (!context) return null;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#111111";
    context.font = "600 142px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("FSC", canvas.width / 2, canvas.height / 2 + 5);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);

  const handleGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.57, 1.16, 0.02),
      new THREE.Vector3(-0.57, 1.55, 0.02),
      new THREE.Vector3(-0.40, 1.92, 0.02),
      new THREE.Vector3(0, 2.04, 0.02),
      new THREE.Vector3(0.40, 1.92, 0.02),
      new THREE.Vector3(0.57, 1.55, 0.02),
      new THREE.Vector3(0.57, 1.16, 0.02),
    ]);

    return new THREE.TubeGeometry(
      curve,
      48,
      0.055,
      10,
      false
    );
  }, []);

  return (
    <group>

      {/* Main shopping bag body */}
      <RoundedBox
        args={[2.35, 2.65, 0.55]}
        radius={0.09}
        smoothness={8}
        position={[0, -0.12, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#111111"
          roughness={0.3}
          metalness={0.28}
          clearcoat={0.85}
          clearcoatRoughness={0.23}
        />
      </RoundedBox>

      {/* Gold border detail */}
      <mesh position={[0, 0.76, 0.284]}>
        <boxGeometry args={[1.75, 0.025, 0.025]} />
        <meshStandardMaterial
          color="#c7b99b"
          metalness={0.8}
          roughness={0.25}
        />
      </mesh>

      {/* Brand plaque */}
      <RoundedBox
        args={[1.08, 0.76, 0.075]}
        radius={0.045}
        smoothness={6}
        position={[0, -0.13, 0.31]}
      >
        <meshStandardMaterial
          color="#c7b99b"
          metalness={0.72}
          roughness={0.28}
        />
      </RoundedBox>

      {/* FSC label rendered as a texture to keep it inside the 3D scene */}
      {labelTexture && (
        <mesh position={[0, -0.13, 0.365]}>
          <planeGeometry args={[0.9, 0.45]} />
          <meshBasicMaterial
            map={labelTexture}
            transparent
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Shopping bag handle */}
      <mesh
        geometry={handleGeometry}
        castShadow
      >
        <meshStandardMaterial
          color="#c7b99b"
          metalness={0.65}
          roughness={0.3}
        />
      </mesh>

      {/* Handle attachment rings */}
      {[-0.57, 0.57].map((x) => (
        <mesh
          key={x}
          position={[x, 1.13, 0.04]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.105, 0.028, 12, 28]} />
          <meshStandardMaterial
            color="#c7b99b"
            metalness={0.8}
            roughness={0.22}
          />
        </mesh>
      ))}

      {/* Bottom accent */}
      <mesh position={[0, -1.35, 0.02]}>
        <boxGeometry args={[1.75, 0.018, 0.5]} />
        <meshStandardMaterial color="#c7b99b" />
      </mesh>

    </group>
  );
}

export function FSC3DObject() {
  const reducedMotion = useReducedMotion();

  return (
    <div
      className="hero-3d-container relative h-[205px] w-full cursor-grab active:cursor-grabbing"
      role="group"
      aria-label="Interactive three-dimensional Family Shopping Centre shopping bag. Drag to rotate."
    >
      <Canvas
        camera={{
          position: [0, 0, 7.2],
          fov: 34,
        }}
        dpr={[1, 1.5]}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        }}
        shadows
      >
        <ambientLight intensity={1.3} />

        <directionalLight
          position={[4, 6, 5]}
          intensity={2.2}
          castShadow
        />

        <pointLight
          position={[-4, 1, 3]}
          intensity={1.1}
          color="#c7b99b"
        />

        <pointLight
          position={[3, -2, -3]}
          intensity={0.7}
          color="#ffffff"
        />

        <Float
          speed={reducedMotion ? 0 : 1.25}
          rotationIntensity={reducedMotion ? 0 : 0.12}
          floatIntensity={reducedMotion ? 0 : 0.25}
        >
          <ShoppingBagModel />
        </Float>

        <ContactShadows
          position={[0, -2.0, 0]}
          opacity={0.32}
          scale={4.5}
          blur={2.5}
          far={4}
        />

        <OrbitControls
          enablePan={false}
          enableZoom={false}
          enableRotate
          autoRotate={!reducedMotion}
          autoRotateSpeed={0.7}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={1.15}
          maxPolarAngle={1.95}
          minAzimuthAngle={-0.8}
          maxAzimuthAngle={0.8}
          rotateSpeed={0.65}
        />

      </Canvas>

      <div className="pointer-events-none absolute bottom-1 left-0 right-0 text-center text-[8px] tracking-[0.25em] text-[#c7b99b]">
        DRAG TO ROTATE · FSC COLLECTION
      </div>
    </div>
  );
}
