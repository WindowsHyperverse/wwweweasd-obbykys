import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { R6_SIZE } from '../../constants';
import { ItemType } from '../../types';

interface CharacterProps {
  color: string;
  heldItem?: ItemType;
  isMoving: boolean;
  isRunning: boolean;
  isAttacking?: boolean;
}

export const CharacterModel: React.FC<CharacterProps> = ({ color, heldItem, isMoving, isRunning, isAttacking }) => {
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  // Materials
  const skinMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#facc15' }), []); 
  const shirtMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: color }), [color]);
  const pantsMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1e3a8a' }), []); 

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const speed = isRunning ? 15 : 10;
    const amp = isRunning ? 0.8 : 0.5;

    if (isMoving) {
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = Math.sin(t * speed) * amp;
        rightLegRef.current.rotation.x = Math.cos(t * speed) * amp;
      }
      if (leftArmRef.current && rightArmRef.current && !isAttacking) {
        leftArmRef.current.rotation.x = Math.cos(t * speed) * amp;
        rightArmRef.current.rotation.x = Math.sin(t * speed) * amp;
      }
    } else {
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, 0.1);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.1);
      
      if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, 0.1);
      if (rightArmRef.current && !isAttacking) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, 0.1);
      
      if (headRef.current) headRef.current.position.y = 1.5 + Math.sin(t * 2) * 0.02;
    }

    // ATTACK ANIMATION
    if (rightArmRef.current) {
        if (isAttacking) {
            // Swing Logic
            if (heldItem === 'SWORD') {
                 rightArmRef.current.rotation.x = -Math.PI / 2; // Lift
                 rightArmRef.current.rotation.y = -Math.sin(t * 20); // Swipe
            } 
            else if (heldItem === 'GUN') {
                 rightArmRef.current.rotation.x = -Math.PI / 2 + 0.2; // Aim forward
                 // Recoil
                 rightArmRef.current.position.z = Math.sin(t * 30) * 0.1;
            }
        } else {
            // Reset recoil pos
            rightArmRef.current.position.z = THREE.MathUtils.lerp(rightArmRef.current.position.z, 0, 0.2);
        }
    }
  });

  return (
    <group>
      {/* TORSO */}
      <mesh position={[0, 1, 0]} castShadow>
        <boxGeometry args={R6_SIZE.Torso as [number, number, number]} />
        <primitive object={shirtMaterial} />
      </mesh>

      {/* HEAD */}
      <group ref={headRef} position={[0, 1.5, 0]}>
        <mesh castShadow position={[0, 0.25, 0]}>
            <boxGeometry args={R6_SIZE.Head as [number, number, number]} />
            <primitive object={skinMaterial} />
        </mesh>
        <mesh position={[0, 0.25, -0.26]}>
            <planeGeometry args={[0.3, 0.3]} />
            <meshBasicMaterial color="black" transparent opacity={0.8} />
        </mesh>
      </group>

      {/* LEFT ARM */}
      <group ref={leftArmRef} position={[-0.75, 1.25, 0]}>
        <mesh position={[0, -0.5, 0]} castShadow>
            <boxGeometry args={R6_SIZE.Limb as [number, number, number]} />
            <primitive object={skinMaterial} />
        </mesh>
      </group>

      {/* RIGHT ARM */}
      <group ref={rightArmRef} position={[0.75, 1.25, 0]}>
        <mesh position={[0, -0.5, 0]} castShadow>
            <boxGeometry args={R6_SIZE.Limb as [number, number, number]} />
            <primitive object={skinMaterial} />
        </mesh>
        
        {heldItem === 'GUN' && (
             <group position={[0, -0.8, -0.2]} rotation={[Math.PI/2, 0, 0]}>
                 <mesh><cylinderGeometry args={[0.05, 0.05, 0.6]} /><meshStandardMaterial color="black"/></mesh>
             </group>
        )}
        {heldItem === 'SWORD' && (
             <group position={[0, -0.8, -0.4]} rotation={[Math.PI/2, 0, -Math.PI/2]}>
                 <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.1, 1.2, 0.05]} /><meshStandardMaterial color="cyan" emissive="blue"/></mesh>
                 <mesh position={[0, -0.2, 0]}><cylinderGeometry args={[0.05, 0.05, 0.3]} /><meshStandardMaterial color="brown"/></mesh>
             </group>
        )}
        {heldItem === 'BUILD' && (
             <group position={[0, -0.8, -0.2]} rotation={[Math.PI/4, 0, 0]}>
                 <mesh position={[0, 0.2, 0]} rotation={[0,0,1.57]}><boxGeometry args={[0.2, 0.5, 0.2]} /><meshStandardMaterial color="gray"/></mesh>
                 <mesh><cylinderGeometry args={[0.04, 0.04, 0.8]} /><meshStandardMaterial color="brown"/></mesh>
             </group>
        )}
      </group>

      {/* LEFT LEG */}
      <group ref={leftLegRef} position={[-0.25, 0.5, 0]}>
        <mesh position={[0, -0.5, 0]} castShadow>
            <boxGeometry args={R6_SIZE.Limb as [number, number, number]} />
            <primitive object={pantsMaterial} />
        </mesh>
      </group>

      {/* RIGHT LEG */}
      <group ref={rightLegRef} position={[0.25, 0.5, 0]}>
        <mesh position={[0, -0.5, 0]} castShadow>
            <boxGeometry args={R6_SIZE.Limb as [number, number, number]} />
            <primitive object={pantsMaterial} />
        </mesh>
      </group>
    </group>
  );
};