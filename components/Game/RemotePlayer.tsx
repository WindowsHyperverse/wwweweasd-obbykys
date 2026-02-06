import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { PlayerState } from '../../types';
import { CharacterModel } from './CharacterModel';

interface Props {
  data: PlayerState;
}

export const RemotePlayer: React.FC<Props> = ({ data }) => {
  const groupRef = useRef<THREE.Group>(null);
  const prevPos = useRef(new THREE.Vector3(...data.position));
  const [isMoving, setIsMoving] = useState(false);
  
  useFrame((state, delta) => {
    if (groupRef.current) {
      const targetPos = new THREE.Vector3(...data.position);
      
      const dist = targetPos.distanceTo(prevPos.current);
      const speed = dist / delta;
      setIsMoving(speed > 0.1);
      
      groupRef.current.position.lerp(targetPos, 0.2);
      
      const currentRotY = groupRef.current.rotation.y;
      const targetRotY = data.rotation[1];
      
      let diff = (targetRotY - currentRotY + Math.PI) % (Math.PI * 2) - Math.PI;
      groupRef.current.rotation.y += diff * 0.2;

      prevPos.current.copy(groupRef.current.position);
    }
  });

  return (
    <group ref={groupRef} position={data.position}>
      <CharacterModel 
        color={data.color} 
        heldItem={data.heldItem} 
        isMoving={isMoving}
        isRunning={isMoving}
        isAttacking={data.isAttacking}
      />

      {/* Username Tag Billboard */}
      <Billboard
         position={[0, 2.8, 0]}
         follow={true}
         lockX={false}
         lockY={false}
         lockZ={false}
      >
        {/* Background pill for text readability */}
        <mesh position={[0, 0, -0.01]}>
            <planeGeometry args={[data.username.length * 0.2 + 0.5, 0.6]} />
            <meshBasicMaterial color="black" transparent opacity={0.4} />
        </mesh>
        
        <Text
            fontSize={0.35}
            color="white"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.02}
            outlineColor="black"
            fontWeight="bold"
        >
            {data.username} {data.role === 'ADMIN' ? '🛡️' : data.role === 'OWNER' ? '👑' : ''}
        </Text>
      </Billboard>
    </group>
  );
};