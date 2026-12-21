import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { MOON_POSITION } from '../theme'

function Window({ position, rotation = [0, 0, 0], glow }) {
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[0.42, 0.55]} />
      <meshStandardMaterial
        color={glow}
        emissive={glow}
        emissiveIntensity={2.4}
        toneMapped={false}
      />
    </mesh>
  )
}

function House({ position, width, height, depth, roofHeight, palette, windowGlow, altGlow }) {
  const roofRadius = (Math.hypot(width, depth) / 2) * 1.08
  const frontZ = depth / 2 + 0.01
  return (
    <group position={position}>
      {/* body */}
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={palette.house} roughness={0.9} />
      </mesh>
      {/* pyramid roof */}
      <mesh position={[0, height + roofHeight / 2, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[roofRadius, roofHeight, 4]} />
        <meshStandardMaterial color={palette.roof} roughness={0.85} flatShading />
      </mesh>
      {/* door */}
      <mesh position={[0, 0.45, frontZ]}>
        <boxGeometry args={[0.5, 0.9, 0.06]} />
        <meshStandardMaterial color={palette.door} roughness={0.9} />
      </mesh>
      {/* lit windows */}
      <Window position={[-width / 4, height * 0.62, frontZ]} glow={windowGlow} />
      <Window position={[width / 4, height * 0.62, frontZ]} glow={altGlow ?? windowGlow} />
      <Window
        position={[width / 2 + 0.01, height * 0.62, 0]}
        rotation={[0, Math.PI / 2, 0]}
        glow={windowGlow}
      />
    </group>
  )
}

function StreetLamp({ position, palette }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.3, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 2.6, 10]} />
        <meshStandardMaterial color={palette.metal} roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0.24, 2.56, 0]}>
        <boxGeometry args={[0.52, 0.06, 0.06]} />
        <meshStandardMaterial color={palette.metal} roughness={0.6} metalness={0.4} />
      </mesh>
      {/* lamp head */}
      <mesh position={[0.46, 2.44, 0]}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial
          color={palette.lampGlow}
          emissive={palette.lampGlow}
          emissiveIntensity={3.2}
          toneMapped={false}
        />
      </mesh>
      <pointLight
        position={[0.46, 2.4, 0]}
        color={palette.lampLight}
        intensity={palette.lampIntensity}
        distance={8}
        decay={2}
      />
    </group>
  )
}

function Bench({ position, rotationY, palette }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[1.4, 0.08, 0.42]} />
        <meshStandardMaterial color={palette.wood} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.74, -0.19]} rotation={[-0.18, 0, 0]}>
        <boxGeometry args={[1.4, 0.38, 0.06]} />
        <meshStandardMaterial color={palette.wood} roughness={0.9} />
      </mesh>
      {[-0.58, 0.58].map((x) => (
        <mesh key={x} position={[x, 0.22, 0]}>
          <boxGeometry args={[0.08, 0.44, 0.36]} />
          <meshStandardMaterial color={palette.metal} roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

function Tree({ position, scale, palette }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 0.5, 6]} />
        <meshStandardMaterial color={palette.door} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <coneGeometry args={[0.42, 1.1, 7]} />
        <meshStandardMaterial color={palette.foliage} roughness={0.95} flatShading />
      </mesh>
    </group>
  )
}

function Moon({ palette }) {
  return (
    <group position={MOON_POSITION}>
      {palette.moonHalo && (
        <mesh scale={1.28}>
          <sphereGeometry args={[1.7, 32, 32]} />
          <meshBasicMaterial
            color={palette.moonHalo}
            transparent
            opacity={palette.moonHaloOpacity ?? 0.32}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      )}
      <mesh>
        <sphereGeometry args={[1.7, 32, 32]} />
        <meshStandardMaterial
          color={palette.moon}
          emissive={palette.moon}
          emissiveIntensity={palette.moonEmissive}
          fog={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

export default function Diorama({ palette }) {
  return (
    <group>
      {/* floating diorama base */}
      <RoundedBox
        args={[11, 0.7, 8]}
        radius={0.18}
        smoothness={4}
        position={[0, -0.35, 0]}
      >
        <meshStandardMaterial color={palette.ground} roughness={0.95} />
      </RoundedBox>
      {/* darker underside so the slab reads as floating */}
      <mesh position={[0, -0.74, 0]}>
        <boxGeometry args={[10.4, 0.12, 7.4]} />
        <meshStandardMaterial color={palette.groundEdge} roughness={1} />
      </mesh>

      <House
        position={[-2.6, 0, -0.6]}
        width={2.1}
        height={1.7}
        depth={1.9}
        roofHeight={1.1}
        palette={palette}
        windowGlow={palette.windowGlow}
        altGlow={palette.windowGlowAlt}
      />
      <House
        position={[1.9, 0, -1.4]}
        width={2.5}
        height={2.1}
        depth={2.1}
        roofHeight={1.3}
        palette={palette}
        windowGlow={palette.windowGlowAlt}
        altGlow={palette.windowGlow}
      />

      <StreetLamp position={[0.4, 0, 1.7]} palette={palette} />
      <Bench position={[-1.7, 0, 2.1]} rotationY={0.35} palette={palette} />

      <Tree position={[-4.1, 0, 1.4]} scale={1.1} palette={palette} />
      <Tree position={[3.9, 0, 0.9]} scale={0.9} palette={palette} />
      <Tree position={[4.3, 0, -2.2]} scale={1.25} palette={palette} />

      <Moon palette={palette} />
    </group>
  )
}
