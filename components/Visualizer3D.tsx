
import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Points, PointMaterial, Float, Text, OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import { Track } from '../types';

interface TrackNodeProps {
  track: Track;
  position: [number, number, number];
  isCurrent: boolean;
  isActiveSeed: boolean;
}

const TrackNode = ({ track, position, isCurrent, isActiveSeed }: TrackNodeProps) => {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y += 0.005;
      if (isCurrent) {
        ref.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 2) * 0.1);
      }
    }
  });

  const nodeColor = isActiveSeed ? "#00ffcc" : isCurrent ? "#22d3ee" : "#ffffff";
  const emissiveIntensity = isActiveSeed ? 4 : isCurrent ? 2 : 0.2;

  return (
    <group position={position} ref={ref}>
      <mesh>
        <sphereGeometry args={[isActiveSeed ? 0.4 : isCurrent ? 0.3 : 0.1, 32, 32]} />
        <meshStandardMaterial 
          color={nodeColor} 
          emissive={nodeColor}
          emissiveIntensity={emissiveIntensity}
          transparent
          opacity={0.9}
        />
      </mesh>
      {(isCurrent || isActiveSeed) && (
        <Text
          position={[0, isActiveSeed ? 0.8 : 0.6, 0]}
          fontSize={isActiveSeed ? 0.25 : 0.15}
          color="white"
          anchorX="center"
          anchorY="middle"
          font="https://fonts.gstatic.com/s/manrope/v13/xn7_tHE41ni1AdIRqAuZuw1q9AbWc4fF.woff"
        >
          {track.title}
        </Text>
      )}
    </group>
  );
};

const Connection = ({ start, end, intensity = 1 }: { start: [number, number, number], end: [number, number, number], intensity?: number }) => {
  const points = useMemo(() => [new THREE.Vector3(...start), new THREE.Vector3(...end)], [start, end]);
  
  return (
    <Line 
      points={points} 
      color="#22d3ee" 
      lineWidth={0.5} 
      transparent 
      opacity={0.1 * intensity} 
    />
  );
};

const Stars = () => {
  const points = useMemo(() => {
    const p = new Float32Array(3000 * 3);
    for (let i = 0; i < 3000; i++) {
      p[i * 3] = (Math.random() - 0.5) * 60;
      p[i * 3 + 1] = (Math.random() - 0.5) * 60;
      p[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    return p;
  }, []);

  return (
    <Points positions={points} stride={3}>
      <PointMaterial
        transparent
        color="#ffffff"
        size={0.03}
        sizeAttenuation={true}
        depthWrite={false}
        opacity={0.3}
      />
    </Points>
  );
};

export const Visualizer3D = ({ tracks, currentTrack, activeSeed }: { tracks: Track[]; currentTrack: Track | null, activeSeed: Track | null }) => {
  const trackPositions = useMemo(() => {
    return tracks.map((track, i) => {
      if (activeSeed && track.id === activeSeed.id) return { track, pos: [0, 0, 0] as [number, number, number] };
      
      const angle = (i / tracks.length) * Math.PI * 2;
      const radius = activeSeed ? 6 + Math.random() * 4 : 10 + Math.random() * 5;
      const x = Math.cos(angle) * radius;
      const y = (Math.random() - 0.5) * 10;
      const z = Math.sin(angle) * radius;
      return { track, pos: [x, y, z] as [number, number, number] };
    });
  }, [tracks, activeSeed]);

  return (
    <div className="w-full h-full absolute inset-0 z-0 pointer-events-auto">
      <Canvas camera={{ position: [0, 5, 20], fov: 45 }}>
        <color attach="background" args={['#020202']} />
        <fog attach="fog" args={['#020202', 10, 50]} />
        <ambientLight intensity={0.2} />
        <pointLight position={[10, 10, 10]} intensity={2} color="#22d3ee" />
        
        <Stars />
        
        {trackPositions.map(({ track, pos }) => (
          <React.Fragment key={track.id}>
            <TrackNode 
              track={track} 
              position={pos} 
              isCurrent={currentTrack?.id === track.id}
              isActiveSeed={activeSeed?.id === track.id}
            />
            {activeSeed && track.id !== activeSeed.id && (
              <Connection start={[0, 0, 0]} end={pos} intensity={currentTrack?.id === track.id ? 5 : 1} />
            )}
          </React.Fragment>
        ))}
        
        <OrbitControls 
          enableZoom={true} 
          enablePan={false} 
          autoRotate 
          autoRotateSpeed={0.2} 
          maxDistance={40}
          minDistance={5}
        />
      </Canvas>
    </div>
  );
};
