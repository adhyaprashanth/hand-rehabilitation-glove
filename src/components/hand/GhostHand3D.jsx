/**
 * components/hand/GhostHand3D.jsx
 *
 * Realistic 3D Skinned Human Hand (@react-three/fiber + Three.js GLTF Skeleton).
 *   - Loads /models/hand.glb (rigged human hand mesh with forearm, palm, 5 fingers, and 15 finger joints).
 *   - Drives smooth anatomical flexion for all 5 fingers including true thumb CMC opposition
 *     + MCP/IP flexion across the palm so the thumb and fingers move naturally like a real hand.
 *   - Drag anywhere on the 3D canvas to rotate 360° and inspect movement from every angle.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Color, Euler, MathUtils, MeshBasicMaterial, MeshStandardMaterial, SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';

let cachedHandGltfPromise = null;

function loadHandModelOnce() {
  if (!cachedHandGltfPromise) {
    const loader = new GLTFLoader();
    cachedHandGltfPromise = new Promise((resolve, reject) => {
      loader.load(
        '/models/hand.glb',
        (gltf) => resolve(gltf),
        undefined,
        (err) => reject(err)
      );
    });
  }
  return cachedHandGltfPromise;
}

const FINGER_BONE_CHAINS = {
  index:  ['index_01',  'index_02',  'index_03'],
  middle: ['middle_01', 'middle_02', 'middle_03'],
  ring:   ['ring_01',   'ring_02',   'ring_03'],
  little: ['pinky_01',  'pinky_02',  'pinky_03'],
};

const FINGER_FLEX_LIMITS = {
  index:  { b1: [0, 1.32],      b2: [-0.24, 1.38], b3: [0, 0.92] },
  middle: { b1: [0, 1.36],      b2: [-0.22, 1.42], b3: [0, 0.95] },
  ring:   { b1: [0, 1.32],      b2: [-0.28, 1.36], b3: [0, 0.92] },
  little: { b1: [0, 1.26],      b2: [-0.18, 1.32], b3: [0, 0.88] },
};

function HumanHandRig({ percentages, isGhost = false, ghostColor = '#06B6D4', isLight = false }) {
  const [gltf, setGltf] = useState(null);
  const currentFlex = useRef({
    thumb: 0,
    index: 0,
    middle: 0,
    ring: 0,
    little: 0,
  });

  // Reusable scratch Euler to keep useFrame GC-free
  const scratchEuler = useMemo(() => new Euler(0, 0, 0, 'XYZ'), []);

  useEffect(() => {
    let mounted = true;
    loadHandModelOnce()
      .then((loaded) => {
        if (mounted) setGltf(loaded);
      })
      .catch((err) => {
        console.error('[GhostHand3D] Failed to load /models/hand.glb:', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const rigData = useMemo(() => {
    if (!gltf) return null;

    const sceneClone = cloneSkeleton(gltf.scene);
    const bones = {};
    const restQuats = {};
    const materials = [];
    const skinnedMeshes = [];

    sceneClone.traverse((obj) => {
      if (obj.isBone && obj.name) {
        bones[obj.name] = obj;
        restQuats[obj.name] = obj.quaternion.clone();
      }
      if (obj.isMesh) {
        obj.frustumCulled = false;
        skinnedMeshes.push(obj);
      }
    });

    skinnedMeshes.forEach((obj) => {
      if (isGhost) {
        // Two-pass clean translucency: depth prepass eliminates self-overlap stippling on curled fingers
        const depthMat = new MeshBasicMaterial({
          colorWrite: false,
          depthWrite: true,
        });
        const ghostMat = new MeshStandardMaterial({
          color: new Color(ghostColor),
          emissive: new Color(ghostColor),
          emissiveIntensity: isLight ? 0.28 : 0.42,
          roughness: 0.25,
          metalness: 0.08,
          transparent: true,
          opacity: isLight ? 0.56 : 0.48,
          depthWrite: false,
        });

        if (obj.isSkinnedMesh && obj.parent) {
          const depthPrepass = new SkinnedMesh(obj.geometry, depthMat);
          depthPrepass.frustumCulled = false;
          depthPrepass.renderOrder = 1;
          depthPrepass.bind(obj.skeleton, obj.bindMatrix);
          obj.parent.add(depthPrepass);
        }

        obj.renderOrder = 2;
        obj.material = ghostMat;
        materials.push(depthMat, ghostMat);
      } else {
        const skinMat = new MeshStandardMaterial({
          color: new Color(isLight ? '#E6B494' : '#E3AF8E'),
          roughness: 0.54,
          metalness: 0.02,
        });
        obj.material = skinMat;
        materials.push(skinMat);
      }
    });

    return { sceneClone, bones, restQuats, materials };
  }, [gltf, isGhost, isLight]); // ghostColor updated dynamically in useEffect below

  // Keep ghost highlight color live (e.g. cyan -> emerald on target reached) without rebuilding rig
  useEffect(() => {
    if (!rigData || !isGhost) return;
    rigData.materials.forEach((mat) => {
      if (mat.colorWrite === false) return;
      mat.color.set(ghostColor);
      mat.emissive.set(ghostColor);
    });
  }, [rigData, isGhost, ghostColor]);

  // Dispose custom materials on unmount
  useEffect(() => {
    return () => {
      rigData?.materials.forEach((mat) => mat.dispose());
    };
  }, [rigData]);

  useFrame((_, delta) => {
    if (!rigData) return;
    const dt = Math.min(delta, 0.05);
    const { bones, restQuats } = rigData;

    // 1. Smooth flex interpolation for each finger
    ['thumb', 'index', 'middle', 'ring', 'little'].forEach((id) => {
      const target = MathUtils.clamp((percentages?.[id] ?? 0) / 100, 0, 1);
      currentFlex.current[id] = MathUtils.damp(currentFlex.current[id], target, 11, dt);
    });

    const applyBoneEuler = (boneName, rx, ry, rz) => {
      const bone = bones[boneName];
      const rest = restQuats[boneName];
      if (!bone || !rest) return;
      scratchEuler.set(rx, ry, rz, 'XYZ');
      bone.quaternion.setFromEuler(scratchEuler).premultiply(rest);
    };

    // 2. Apply flexion to Index, Middle, Ring, Little
    Object.entries(FINGER_BONE_CHAINS).forEach(([id, [b1, b2, b3]]) => {
      const f = currentFlex.current[id];
      const lim = FINGER_FLEX_LIMITS[id];
      applyBoneEuler(b1, MathUtils.lerp(lim.b1[0], lim.b1[1], f), 0, 0);
      applyBoneEuler(b2, MathUtils.lerp(lim.b2[0], lim.b2[1], f), 0, 0);
      applyBoneEuler(b3, MathUtils.lerp(lim.b3[0], lim.b3[1], f), 0, 0);
    });

    // 3. Apply true anatomical CMC opposition + MCP/IP flexion to Right-Hand Thumb
    const tf = currentFlex.current.thumb;
    applyBoneEuler(
      'thumb_01',
      MathUtils.lerp(-0.12, 0.58, tf),
      MathUtils.lerp(0.0, -0.18, tf),
      MathUtils.lerp(-0.24, 0.46, tf)
    );
    applyBoneEuler(
      'thumb_02',
      MathUtils.lerp(0.15, 0.68, tf),
      0,
      MathUtils.lerp(-0.22, 0.12, tf)
    );
    applyBoneEuler('thumb_03', tf * 0.95, 0, 0);

    // 4. Subtle natural wrist/palm cup when closing fist
    const avgFlex =
      (currentFlex.current.index +
        currentFlex.current.middle +
        currentFlex.current.ring +
        currentFlex.current.little) *
      0.25;
    applyBoneEuler('hand', avgFlex * 0.06, 0, 0);
  });

  if (!rigData) return null;

  return (
    <group position={[0, -1.06, 0]} scale={[1.05, 1.05, 1.05]}>
      <primitive object={rigData.sceneClone} />
    </group>
  );
}

function HandStage({ percentages, isGhost, ghostColor, rotationRef, isLight }) {
  const rootRef = useRef(null);

  useFrame((_, delta) => {
    if (!rootRef.current) return;
    const dt = Math.min(delta, 0.05);
    rootRef.current.rotation.y = MathUtils.damp(rootRef.current.rotation.y, rotationRef.current.y, 10, dt);
    rootRef.current.rotation.x = MathUtils.damp(rootRef.current.rotation.x, rotationRef.current.x, 10, dt);
  });

  return (
    <group ref={rootRef}>
      <HumanHandRig
        percentages={percentages}
        isGhost={isGhost}
        ghostColor={ghostColor}
        isLight={isLight}
      />
    </group>
  );
}

export default function SingleHand3DCanvas({
  percentages,
  isGhost = false,
  ghostColor = '#06B6D4',
  isLight = false,
  sharedRotationRef = null,
}) {
  const localRot = useRef({ x: 0.12, y: 0.35 });
  const activeRotRef = sharedRotationRef || localRot;
  const dragRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div
      className="relative w-full rounded-xl overflow-hidden select-none"
      style={{
        height: '340px',
        cursor: dragging ? 'grabbing' : 'grab',
        touchAction: 'none',
        background: isLight
          ? 'radial-gradient(circle at 50% 45%, rgba(219,234,254,0.6), rgba(255,255,255,0.45))'
          : 'radial-gradient(circle at 50% 45%, rgba(59,130,246,0.1), rgba(0,0,0,0.22))',
      }}
      onPointerDown={(e) => {
        dragRef.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current) return;
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        dragRef.current = { x: e.clientX, y: e.clientY };
        activeRotRef.current.y += dx * 0.012;
        activeRotRef.current.x = MathUtils.clamp(activeRotRef.current.x + dy * 0.01, -1.25, 1.25);
      }}
      onPointerUp={() => {
        dragRef.current = null;
        setDragging(false);
      }}
      onPointerCancel={() => {
        dragRef.current = null;
        setDragging(false);
      }}
    >
      <Canvas
        camera={{ position: [0, 0.02, 1.85], fov: 36 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={isLight ? 1.15 : 0.95} />
        <hemisphereLight args={['#FFF5ED', '#334155', 0.65]} />
        <directionalLight position={[2.6, 3.8, 4.2]} intensity={1.45} color="#FFF8F2" />
        <directionalLight position={[-3.2, 1.5, 2.5]} intensity={0.75} color="#BAE6FD" />
        <directionalLight position={[0, -2.5, -3.5]} intensity={0.6} color="#93C5FD" />
        <HandStage
          percentages={percentages}
          isGhost={isGhost}
          ghostColor={ghostColor}
          rotationRef={activeRotRef}
          isLight={isLight}
        />
      </Canvas>
    </div>
  );
}
