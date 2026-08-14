import React, { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { SimulationConfig, VideoRecordingState } from '../types';
import { curlNoise } from '../utils/math3d';
import { createProceduralRockGeometry, THEME_CONFIGS } from '../utils/rockGeometry';
import { stoneAudio } from '../utils/audio';

interface StoneSimulationProps {
  config: SimulationConfig;
  recordingState: VideoRecordingState;
  onRecordingComplete: (blob: Blob, url: string) => void;
  onRecordingProgress: (elapsed: number) => void;
  onAutoRecordStop: () => void;
}

export const StoneSimulation: React.FC<StoneSimulationProps> = ({
  config,
  recordingState,
  onRecordingComplete,
  onRecordingProgress,
  onAutoRecordStop,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Three.js references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const instancedMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const dustMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const mouseLightRef = useRef<THREE.PointLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);

  // Physics arrays
  const positionsRef = useRef<Float32Array | null>(null);
  const velocitiesRef = useRef<Float32Array | null>(null);
  const originalPosRef = useRef<Float32Array | null>(null);
  const rotationsRef = useRef<Float32Array | null>(null);
  const rotVelocitiesRef = useRef<Float32Array | null>(null);
  const scalesRef = useRef<Float32Array | null>(null);

  // Mouse tracking
  const mousePos3D = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const targetMouse3D = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const prevMouse3D = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const mouseSpeed = useRef<number>(0);
  const isMouseDown = useRef<boolean>(false);
  const clickImpulse = useRef<number>(0);

  // Animation & Recording references
  const reqIdRef = useRef<number>(0);
  const clockRef = useRef<THREE.Clock>(new THREE.Clock());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);
  const recordingTimerRef = useRef<number | null>(null);

  // Initialize or Reconfigure simulation
  const initSimulation = useCallback(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const width = containerRef.current.clientWidth || window.innerWidth;
    const height = containerRef.current.clientHeight || window.innerHeight;

    // 1. Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const theme = THEME_CONFIGS[config.colorTheme] || THEME_CONFIGS.volcanic_magma;
    scene.background = new THREE.Color(theme.background);
    scene.fog = new THREE.FogExp2(theme.fogColor, 0.018);

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 200);
    camera.position.set(0, 0, 48);
    cameraRef.current = camera;

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Needed for recording & snapshots
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    rendererRef.current = renderer;

    // 4. Lighting setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(theme.lightPrimary, 2.5);
    keyLight.position.set(25, 35, 30);
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const rimLight = new THREE.DirectionalLight(theme.lightSecondary, 1.8);
    rimLight.position.set(-30, -20, -25);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    // Interactive Point Light attached to the cursor
    const mouseLight = new THREE.PointLight(theme.lightPrimary, 4.0, 35, 1.2);
    mouseLight.position.set(0, 0, 8);
    scene.add(mouseLight);
    mouseLightRef.current = mouseLight;

    // 5. Build Stone Instanced Mesh
    const count = config.particleCount;
    const rockGeo = createProceduralRockGeometry(1, config.rockRoughness, 77);

    // Realistic PBR Stone Material with Faceted Highlights
    const rockMat = new THREE.MeshStandardMaterial({
      roughness: theme.roughness,
      metalness: theme.metalness,
      flatShading: true,
    });

    const instancedMesh = new THREE.InstancedMesh(rockGeo, rockMat, count);
    instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(instancedMesh);
    instancedMeshRef.current = instancedMesh;

    // Initialize Physics Buffers
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const origPos = new Float32Array(count * 3);
    const rots = new Float32Array(count * 3);
    const rotVels = new Float32Array(count * 3);
    const scales = new Float32Array(count * 3);

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const emissiveColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;

      // Distribute in a spherical/torus cloud around the center
      const radius = 6 + Math.pow(Math.random(), 0.6) * 32;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.85;

      const x = radius * Math.cos(theta) * Math.cos(phi);
      const y = radius * Math.sin(theta) * Math.cos(phi) * 0.65;
      const z = radius * Math.sin(phi) * 0.8;

      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;

      origPos[i3] = x;
      origPos[i3 + 1] = y;
      origPos[i3 + 2] = z;

      vel[i3] = (Math.random() - 0.5) * 0.05;
      vel[i3 + 1] = (Math.random() - 0.5) * 0.05;
      vel[i3 + 2] = (Math.random() - 0.5) * 0.05;

      rots[i3] = Math.random() * Math.PI * 2;
      rots[i3 + 1] = Math.random() * Math.PI * 2;
      rots[i3 + 2] = Math.random() * Math.PI * 2;

      rotVels[i3] = (Math.random() - 0.5) * 0.04;
      rotVels[i3 + 1] = (Math.random() - 0.5) * 0.04;
      rotVels[i3 + 2] = (Math.random() - 0.5) * 0.04;

      // Varied scale for rocks (boulders vs pebbles)
      const baseScale = config.stoneSize * (0.35 + Math.pow(Math.random(), 2.2) * 1.8);
      const stretch = 0.8 + Math.random() * 0.4;
      scales[i3] = baseScale;
      scales[i3 + 1] = baseScale * stretch;
      scales[i3 + 2] = baseScale * (0.8 + Math.random() * 0.4);

      dummy.position.set(x, y, z);
      dummy.rotation.set(rots[i3], rots[i3 + 1], rots[i3 + 2]);
      dummy.scale.set(scales[i3], scales[i3 + 1], scales[i3 + 2]);
      dummy.updateMatrix();
      instancedMesh.setMatrixAt(i, dummy.matrix);

      // Color variation
      const isEmissive = Math.random() < 0.22;
      if (isEmissive) {
        const hex = theme.emissivePalette[Math.floor(Math.random() * theme.emissivePalette.length)];
        emissiveColor.set(hex).multiplyScalar(config.glowIntensity);
        instancedMesh.setColorAt(i, emissiveColor);
      } else {
        const hex = theme.palette[Math.floor(Math.random() * theme.palette.length)];
        color.set(hex);
        instancedMesh.setColorAt(i, color);
      }
    }

    instancedMesh.instanceColor!.needsUpdate = true;
    instancedMesh.instanceMatrix.needsUpdate = true;

    positionsRef.current = pos;
    velocitiesRef.current = vel;
    originalPosRef.current = origPos;
    rotationsRef.current = rots;
    rotVelocitiesRef.current = rotVels;
    scalesRef.current = scales;

    // 6. Dust / Ember Particles (small floating motes)
    if (config.dustEmbers) {
      const dustCount = Math.min(1200, Math.floor(count * 0.25));
      const dustGeo = new THREE.TetrahedronGeometry(0.12, 0);
      const dustMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(theme.emissivePalette[0]),
        transparent: true,
        opacity: 0.65,
      });

      const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
      for (let j = 0; j < dustCount; j++) {
        const dx = (Math.random() - 0.5) * 80;
        const dy = (Math.random() - 0.5) * 50;
        const dz = (Math.random() - 0.5) * 50;
        dummy.position.set(dx, dy, dz);
        dummy.scale.setScalar(0.4 + Math.random() * 1.2);
        dummy.updateMatrix();
        dustMesh.setMatrixAt(j, dummy.matrix);
      }
      dustMesh.instanceMatrix.needsUpdate = true;
      scene.add(dustMesh);
      dustMeshRef.current = dustMesh;
    }
  }, [config]);

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Update Theme / Material when theme changes
  useEffect(() => {
    initSimulation();
  }, [initSimulation]);

  // Handle Mouse / Touch interaction
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current || !cameraRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    // Raycast onto 3D plane at Z=0
    const camera = cameraRef.current;
    const vector = new THREE.Vector3(ndcX, ndcY, 0.5);
    vector.unproject(camera);

    const dir = vector.sub(camera.position).normalize();
    const distance = -camera.position.z / dir.z;
    const worldPos = camera.position.clone().add(dir.multiplyScalar(distance));

    targetMouse3D.current.copy(worldPos);

    // Audio interaction initialization on first touch
    if (config.soundEnabled) {
      stoneAudio.init();
    }
  }, [config.soundEnabled]);

  const handlePointerDown = useCallback(() => {
    isMouseDown.current = true;
    clickImpulse.current = 2.5;
    if (config.soundEnabled) {
      stoneAudio.triggerBurst();
    }
  }, [config.soundEnabled]);

  const handlePointerUp = useCallback(() => {
    isMouseDown.current = false;
  }, []);

  // Video Recording Logic
  useEffect(() => {
    if (recordingState.isRecording && !mediaRecorderRef.current && canvasRef.current) {
      recordedChunksRef.current = [];
      const canvas = canvasRef.current;

      try {
        const stream = canvas.captureStream(60);

        // Add synthesized audio stream if enabled
        if (config.soundEnabled) {
          const audioTrack = stoneAudio.getAudioStreamTrack();
          if (audioTrack) {
            stream.addTrack(audioTrack);
          }
        }

        // Check best supported mime type
        const mimeTypes = [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm;codecs=h264',
          'video/webm',
          'video/mp4'
        ];

        let selectedMime = '';
        for (const mime of mimeTypes) {
          if (MediaRecorder.isTypeSupported(mime)) {
            selectedMime = mime;
            break;
          }
        }

        const options = selectedMime ? { mimeType: selectedMime, videoBitsPerSecond: 12000000 } : undefined;
        const recorder = new MediaRecorder(stream, options);

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            recordedChunksRef.current.push(event.data);
          }
        };

        recorder.onstop = () => {
          const finalBlob = new Blob(recordedChunksRef.current, { type: selectedMime || 'video/webm' });
          const url = URL.createObjectURL(finalBlob);
          onRecordingComplete(finalBlob, url);
        };

        recorder.start(100);
        mediaRecorderRef.current = recorder;
        recordingStartTimeRef.current = Date.now();

        // Progress timer
        recordingTimerRef.current = window.setInterval(() => {
          const elapsed = (Date.now() - recordingStartTimeRef.current) / 1000;
          onRecordingProgress(elapsed);

          if (recordingState.autoStopDuration && elapsed >= recordingState.autoStopDuration) {
            onAutoRecordStop();
          }
        }, 100);

      } catch (err) {
        console.error('Error starting video recording:', err);
      }
    } else if (!recordingState.isRecording && mediaRecorderRef.current) {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      if (mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaRecorderRef.current = null;
    }

    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, [recordingState.isRecording, recordingState.autoStopDuration, config.soundEnabled, onRecordingComplete, onRecordingProgress, onAutoRecordStop]);

  // Main Render & Physics Loop
  useEffect(() => {
    let animFrame: number;
    const dummy = new THREE.Object3D();

    const animate = () => {
      animFrame = requestAnimationFrame(animate);

      const delta = Math.min(clockRef.current.getDelta(), 0.1);
      const time = clockRef.current.getElapsedTime() * config.flowSpeed;

      // Smooth mouse interpolation
      prevMouse3D.current.copy(mousePos3D.current);
      mousePos3D.current.lerp(targetMouse3D.current, 0.14);

      const dx = mousePos3D.current.x - prevMouse3D.current.x;
      const dy = mousePos3D.current.y - prevMouse3D.current.y;
      const distMoved = Math.sqrt(dx * dx + dy * dy);
      mouseSpeed.current = THREE.MathUtils.lerp(mouseSpeed.current, distMoved / (delta || 0.016), 0.1);

      // Audio update
      if (config.soundEnabled) {
        stoneAudio.updateInteraction(Math.min(mouseSpeed.current * 0.05 + (isMouseDown.current ? 0.8 : 0.2), 1), mouseSpeed.current * 0.03);
      }

      // Update Cursor Light
      if (mouseLightRef.current) {
        mouseLightRef.current.position.set(mousePos3D.current.x, mousePos3D.current.y, 6);
        mouseLightRef.current.intensity = 3.5 + Math.min(mouseSpeed.current * 0.2, 5.0) + (isMouseDown.current ? 4.0 : 0);
      }

      // Camera Modes
      if (cameraRef.current) {
        const cam = cameraRef.current;
        if (config.cameraMode === 'cinematic_orbit') {
          const orbitAngle = time * 0.25;
          const radius = 45 + Math.sin(time * 0.2) * 8;
          cam.position.x = Math.cos(orbitAngle) * radius + mousePos3D.current.x * 0.15;
          cam.position.y = Math.sin(time * 0.3) * 12 + mousePos3D.current.y * 0.15;
          cam.position.z = Math.sin(orbitAngle) * radius;
          cam.lookAt(mousePos3D.current.x * 0.4, mousePos3D.current.y * 0.4, 0);
        } else if (config.cameraMode === 'macro_zoom') {
          cam.position.set(mousePos3D.current.x * 0.6, mousePos3D.current.y * 0.6, 22);
          cam.lookAt(mousePos3D.current.x, mousePos3D.current.y, 0);
        } else if (config.cameraMode === 'top_down') {
          cam.position.set(0, 0.1, 55);
          cam.lookAt(0, 0, 0);
        } else {
          // Interactive smooth parallax follow
          const targetCamX = mousePos3D.current.x * 0.2;
          const targetCamY = mousePos3D.current.y * 0.2;
          cam.position.x += (targetCamX - cam.position.x) * 0.05;
          cam.position.y += (targetCamY - cam.position.y) * 0.05;
          cam.position.z += (48 - cam.position.z) * 0.05;
          cam.lookAt(0, 0, 0);
        }
      }

      // Physics Simulation for Instanced Stones
      const instancedMesh = instancedMeshRef.current;
      const pos = positionsRef.current;
      const vel = velocitiesRef.current;
      const origPos = originalPosRef.current;
      const rots = rotationsRef.current;
      const rotVels = rotVelocitiesRef.current;
      const scales = scalesRef.current;

      if (instancedMesh && pos && vel && origPos && rots && rotVels && scales) {
        const count = config.particleCount;
        const mX = mousePos3D.current.x;
        const mY = mousePos3D.current.y;
        const mZ = mousePos3D.current.z;

        const effectiveRadius = config.mouseRadius * (isMouseDown.current ? 1.6 : 1.0);
        const forceMultiplier = config.mouseForce * (isMouseDown.current ? 2.5 : 1.0);
        const impulse = clickImpulse.current;
        clickImpulse.current *= 0.92; // Decay impulse

        const mode = config.interactionMode;
        const turbulence = config.noiseTurbulence;

        for (let i = 0; i < count; i++) {
          const i3 = i * 3;

          let px = pos[i3];
          let py = pos[i3 + 1];
          let pz = pos[i3 + 2];

          let vx = vel[i3];
          let vy = vel[i3 + 1];
          let vz = vel[i3 + 2];

          // 1. Calculate distance to mouse cursor
          const dmx = px - mX;
          const dmy = py - mY;
          const dmz = pz - mZ;
          const distSq = dmx * dmx + dmy * dmy + dmz * dmz;
          const dist = Math.sqrt(distSq) + 0.001;

          // 2. Mouse Interaction Field
          if (dist < effectiveRadius) {
            const factor = Math.pow(1 - dist / effectiveRadius, 1.5) * forceMultiplier;

            if (mode === 'vortex') {
              // Tangential rotational force (whirlpool around cursor)
              const angle = Math.atan2(dmy, dmx) + Math.PI * 0.5;
              const tangX = Math.cos(angle);
              const tangY = Math.sin(angle);

              vx += (tangX * factor * 1.8 - (dmx / dist) * factor * 0.3);
              vy += (tangY * factor * 1.8 - (dmy / dist) * factor * 0.3);
              vz += (Math.sin(time + dist * 0.4) * factor * 0.8);
            } else if (mode === 'attract') {
              // Magnetic attractor to mouse
              vx -= (dmx / dist) * factor * 2.2;
              vy -= (dmy / dist) * factor * 2.2;
              vz -= (dmz / dist) * factor * 2.2;
            } else if (mode === 'repel') {
              // Shockwave repulsion
              vx += (dmx / dist) * factor * 2.8;
              vy += (dmy / dist) * factor * 2.8;
              vz += (dmz / dist) * factor * 2.0;
            } else if (mode === 'wave') {
              // Radial wave ripple
              const wave = Math.sin(dist * 0.6 - time * 6.0) * factor * 2.0;
              vx += (dmx / dist) * wave;
              vy += (dmy / dist) * wave;
              vz += Math.cos(dist * 0.5 - time * 5.0) * factor * 1.5;
            } else if (mode === 'spiral') {
              // Double helix spiral
              const spiralAngle = Math.atan2(dmy, dmx) + dist * 0.3 - time * 3.0;
              vx += Math.cos(spiralAngle) * factor * 1.5;
              vy += Math.sin(spiralAngle) * factor * 1.5;
              vz += Math.sin(dist * 0.2 + time * 2) * factor;
            } else if (mode === 'fluid_noise') {
              // TD Curl noise steered by mouse
              const [nx, ny, nz] = curlNoise(px * 0.06 + mX * 0.02, py * 0.06 + mY * 0.02, pz * 0.06 + time * 0.2);
              vx += nx * factor * 2.2;
              vy += ny * factor * 2.2;
              vz += nz * factor * 2.2;
            }

            // Click shockwave expansion
            if (impulse > 0.05) {
              const impForce = (1 - dist / effectiveRadius) * impulse * 4.0;
              vx += (dmx / dist) * impForce;
              vy += (dmy / dist) * impForce;
              vz += (dmz / dist) * impForce * 1.5;
            }
          }

          // 3. TouchDesigner Curl Noise / Organic Turbulence Vector Field
          if (turbulence > 0) {
            const [cx, cy, cz] = curlNoise(px * 0.04, py * 0.04 + time * 0.1, pz * 0.04);
            vx += cx * turbulence * 0.08;
            vy += cy * turbulence * 0.08;
            vz += cz * turbulence * 0.08;
          }

          // 4. Elastic Return Force to Original Orbit & Gentle Centripetal Gravity
          const ox = origPos[i3];
          const oy = origPos[i3 + 1];
          const oz = origPos[i3 + 2];

          const homeDx = ox - px;
          const homeDy = oy - py;
          const homeDz = oz - pz;
          const homeDist = Math.sqrt(homeDx * homeDx + homeDy * homeDy + homeDz * homeDz);

          // Gentle spring force bringing stones back to their home field
          const spring = 0.015 * config.gravityStrength;
          vx += homeDx * spring;
          vy += homeDy * spring;
          vz += homeDz * spring;

          // Slight ambient rotation of entire cloud
          const orbitSpeed = 0.002 * config.flowSpeed;
          const curAngle = Math.atan2(py, px) + orbitSpeed;
          const curR = Math.sqrt(px * px + py * py);
          const targetX = Math.cos(curAngle) * curR;
          const targetY = Math.sin(curAngle) * curR;
          vx += (targetX - px) * 0.02;
          vy += (targetY - py) * 0.02;

          // 5. Physics Damping / Friction
          const friction = 0.94;
          vx *= friction;
          vy *= friction;
          vz *= friction;

          // 6. Update position
          px += vx;
          py += vy;
          pz += vz;

          pos[i3] = px;
          pos[i3 + 1] = py;
          pos[i3 + 2] = pz;

          vel[i3] = vx;
          vel[i3 + 1] = vy;
          vel[i3 + 2] = vz;

          // 7. Rotation physics
          const speedMag = Math.sqrt(vx * vx + vy * vy + vz * vz);
          rotVels[i3] += (Math.random() - 0.5) * speedMag * 0.05;
          rotVels[i3 + 1] += (Math.random() - 0.5) * speedMag * 0.05;
          rotVels[i3 + 2] += (Math.random() - 0.5) * speedMag * 0.05;

          rotVels[i3] *= 0.96;
          rotVels[i3 + 1] *= 0.96;
          rotVels[i3 + 2] *= 0.96;

          rots[i3] += rotVels[i3] + 0.003;
          rots[i3 + 1] += rotVels[i3 + 1] + 0.004;
          rots[i3 + 2] += rotVels[i3 + 2] + 0.002;

          // 8. Update Matrix in InstancedMesh
          dummy.position.set(px, py, pz);
          dummy.rotation.set(rots[i3], rots[i3 + 1], rots[i3 + 2]);

          // Slight scale pulsing when affected by mouse
          const scaleBoost = 1 + Math.min(speedMag * 0.6, 0.4);
          dummy.scale.set(
            scales[i3] * scaleBoost,
            scales[i3 + 1] * scaleBoost,
            scales[i3 + 2] * scaleBoost
          );
          dummy.updateMatrix();
          instancedMesh.setMatrixAt(i, dummy.matrix);
        }

        instancedMesh.instanceMatrix.needsUpdate = true;
      }

      // Dust motes floating animation
      if (dustMeshRef.current) {
        const dust = dustMeshRef.current;
        dust.rotation.y = time * 0.05;
        dust.rotation.x = Math.sin(time * 0.03) * 0.2;
      }

      // Render Scene
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    animFrame = requestAnimationFrame(animate);
    reqIdRef.current = animFrame;

    return () => {
      cancelAnimationFrame(animFrame);
    };
  }, [config]);

  return (
    <div
      ref={containerRef}
      id="stone-simulation-canvas-container"
      className="relative w-full h-full overflow-hidden cursor-crosshair select-none bg-black touch-none"
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <canvas
        ref={canvasRef}
        id="stone-webgl-canvas"
        className="w-full h-full block"
      />
    </div>
  );
};
