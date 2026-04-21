import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { 
  ShieldAlert, FileText, CheckCircle, Clock, Users, X, Activity, Server, Star, 
  Sun, Moon, Volume2, VolumeX, Camera, Crosshair, BarChart2, MousePointer, Hand 
} from 'lucide-react';

// --- DATA & CONSTANTS ---

const OFFICERS = [
  { id: 0, name: "Rohit Sharma", role: "Tender Drafter", dept: "Procurement", pos: [-6, 0, -3], color: "#3b82f6", dressColor: "#1e293b", gender: "male", action: "Drafting Tender Specs...", status: "active", stats: { processed: 142, avgTime: "2.1m" } },
  { id: 1, name: "Anjali Verma", role: "Vendor Scanner", dept: "Verification", pos: [-2, 0, -3], color: "#db2777", dressColor: "#4c1d95", gender: "female", action: "Scanning Vendor DB...", status: "active", stats: { processed: 89, avgTime: "1.5m" } },
  { id: 2, name: "Amit Mehta", role: "Bid Evaluator", dept: "Analysis", pos: [2, 0, -3], color: "#d97706", dressColor: "#0f766e", gender: "male", action: "Evaluating Bid Matrix...", status: "active", stats: { processed: 210, avgTime: "4.2m" } },
  { id: 3, name: "Rajiv Singh", role: "Fraud Detector", dept: "Security", pos: [6, 0, -3], color: "#ef4444", dressColor: "#3f3f46", gender: "male", action: "Running ML Fraud Models...", status: "active", isDecisionPoint: true, stats: { processed: 560, alerts: 12 } },
  { id: 4, name: "Neha Kapoor", role: "Financial Analyst", dept: "Finance", pos: [6, 0, 3], color: "#10b981", dressColor: "#065f46", gender: "female", action: "Analyzing Price Trends...", status: "active", stats: { processed: 310, avgTime: "3.8m" } },
  { id: 5, name: "Suresh Iyer", role: "Compliance Officer", dept: "Legal", pos: [2, 0, 3], color: "#6366f1", dressColor: "#172554", gender: "male", action: "Checking Rule Compliance...", status: "active", stats: { processed: 195, avgTime: "2.5m" } },
  { id: 6, name: "Vikram Chauhan", role: "Auction Monitor", dept: "Operations", pos: [-2, 0, 3], color: "#8b5cf6", dressColor: "#27272a", gender: "male", action: "Monitoring Reverse Auction...", status: "active", stats: { processed: 45, avgTime: "12m" } },
  { id: 7, name: "Kavita Nair", role: "Audit Officer", dept: "Quality", pos: [-6, 0, 3], color: "#0ea5e9", dressColor: "#082f49", gender: "female", action: "Final Signature & Audit...", status: "active", isDecisionPoint: true, stats: { processed: 420, avgTime: "1.1m" } },
];

const WORKFLOW_SPEED = 4000; 

// --- AUDIO SYNTHESIZER (Web Audio API) ---
class AudioEngine {
  constructor() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.isMuted = true;
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0;
    this.ambientGain.connect(this.ctx.destination);
    this.setupAmbient();
  }

  setupAmbient() {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 55; // Low server room hum
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 200;

    osc.connect(filter);
    filter.connect(this.ambientGain);
    osc.start();
  }

  toggleMute(isMuted) {
    this.isMuted = isMuted;
    if (!this.isMuted) {
      this.ctx.resume();
      this.ambientGain.gain.setTargetAtTime(0.05, this.ctx.currentTime, 1);
    } else {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
    }
  }

  playTyping() {
    if (this.isMuted || Math.random() > 0.4) return; // Random burst frequency
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'square'; // Mechanical click
    osc.frequency.setValueAtTime(150 + Math.random() * 200, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.05);
    
    gain.gain.setValueAtTime(0.02, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  playSwoosh() {
    if (this.isMuted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.3);
    
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.1, this.ctx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.4);
  }
}

let audioSystem = null;

// --- PURE THREE.JS ENGINE COMPONENT ---
const ThreeScene = ({ currentStep, isComplete, selectedOfficerId, setSelectedOfficerId, isLightMode, cameraMode }) => {
  const mountRef = useRef(null);
  
  const stateRef = useRef({ currentStep, isComplete, selectedOfficerId, isLightMode, cameraMode });
  const objectsRef = useRef({ desks: [], characters: [], rings: [], labels: [], monitors: [], partitions: [], file: null, sceneEnv: {} });

  useEffect(() => {
    stateRef.current = { currentStep, isComplete, selectedOfficerId, isLightMode, cameraMode };
  }, [currentStep, isComplete, selectedOfficerId, isLightMode, cameraMode]);

  // Handle Theme Switching Directly in ThreeJS
  useEffect(() => {
    if (!objectsRef.current.sceneEnv.scene) return;
    const env = objectsRef.current.sceneEnv;
    
    // Made Day Mode pure bright white and removed dullness
    const bgColor = isLightMode ? 0xffffff : 0x030712;
    const floorColor = isLightMode ? 0xffffff : 0x020617;
    const gridColor = isLightMode ? 0xe2e8f0 : 0x1e293b;
    const ambientIntensity = isLightMode ? 2.5 : 0.4;
    const dirLightIntensity = isLightMode ? 3.5 : 2.0;
    const glassColor = isLightMode ? 0xffffff : 0x0f172a;

    env.scene.background.setHex(bgColor);
    env.scene.fog.color.setHex(bgColor);
    env.floor.material.color.setHex(floorColor);
    env.grid.material.color.setHex(gridColor);
    
    if (env.ambientLight) env.ambientLight.intensity = ambientIntensity;
    if (env.dirLight) env.dirLight.intensity = dirLightIntensity;
    
    // Turn off colored rim lights completely in day mode for a natural clean look
    if (env.blueLight) env.blueLight.intensity = isLightMode ? 0 : 1.5;
    if (env.purpleLight) env.purpleLight.intensity = isLightMode ? 0 : 1.5;

    objectsRef.current.partitions.forEach(p => {
      p.material.color.setHex(glassColor);
      p.material.opacity = isLightMode ? 0.3 : 0.8; // Make partitions clearer in daytime
    });

  }, [isLightMode]);

  useEffect(() => {
    if (!mountRef.current) return;

    // 1. Setup Scene & Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isLightMode ? 0xffffff : 0x030712);
    scene.fog = new THREE.FogExp2(isLightMode ? 0xffffff : 0x030712, 0.025); 

    // 2. Setup Camera
    const container = mountRef.current.parentElement;
    const cW = container.clientWidth;
    const cH = container.clientHeight;
    const camera = new THREE.PerspectiveCamera(45, cW / cH, 0.1, 1000);
    camera.position.set(0, 14, 18);
    const cameraTarget = new THREE.Vector3(0, 0, 0);

    // 3. Setup Renderer 
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(cW, cH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    mountRef.current.appendChild(renderer.domElement);

    // 4. Cinematic Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, isLightMode ? 2.5 : 0.4);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, isLightMode ? 3.5 : 2.0);
    dirLight.position.set(10, 25, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const blueLight = new THREE.PointLight('#3b82f6', isLightMode ? 0 : 1.5, 40);
    blueLight.position.set(-15, 5, -10);
    scene.add(blueLight);

    const purpleLight = new THREE.PointLight('#8b5cf6', isLightMode ? 0 : 1.5, 40);
    purpleLight.position.set(15, 5, 10);
    scene.add(purpleLight);

    // 5. Glossy Floor
    const floorGeo = new THREE.PlaneGeometry(100, 100);
    const floorMat = new THREE.MeshStandardMaterial({ 
      color: isLightMode ? 0xffffff : 0x020617, 
      roughness: 0.05, 
      metalness: 0.8 
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(100, 100, isLightMode ? 0xcbd5e1 : 0x1e293b, isLightMode ? 0xcbd5e1 : 0x020617);
    grid.position.y = 0.01;
    grid.material.opacity = 0.4;
    grid.material.transparent = true;
    scene.add(grid);

    // Save all lights to env ref to dynamically adjust them on toggle
    objectsRef.current.sceneEnv = { scene, floor, grid, ambientLight, dirLight, blueLight, purpleLight };

    // --- Dynamic Screen Code Animation Helper ---
    const createScreenTexture = (colorHex) => {
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, 256, 128);
      const texture = new THREE.CanvasTexture(canvas);
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      return { canvas, ctx, texture, color: colorHex };
    };

    const createMesh = (geo, mat, cast = true, receive = true) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      return mesh;
    };

    const createLabelSprite = (text, colorHex) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 128;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)'; // Keep labels dark for contrast even in light mode
      ctx.beginPath();
      ctx.roundRect(10, 10, 492, 108, 54);
      ctx.fill();

      ctx.strokeStyle = colorHex;
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.font = 'bold 44px Inter, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 64);

      const texture = new THREE.CanvasTexture(canvas);
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      const spriteMat = new THREE.SpriteMaterial({ map: texture, depthTest: false });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(2.2, 0.55, 1);
      sprite.position.y = 2.4; 
      return sprite;
    };

    // 6. Build Desks, Screens & Realistic Characters
    const interactables = [];

    // Glass Partitions (Separators)
    const partitionGeo = new THREE.BoxGeometry(0.1, 2.5, 3.5);
    const partitionMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.1,
      roughness: 0.1,
      transmission: 0.9, // glass effect
      opacity: 0.6,
      transparent: true,
      clearcoat: 1.0
    });

    // Place partitions between columns of desks
    [-4, 0, 4].forEach(x => {
      [-3, 3].forEach(z => {
        const partition = new THREE.Mesh(partitionGeo, partitionMat);
        partition.position.set(x, 1.25, z);
        partition.castShadow = true;
        scene.add(partition);
        objectsRef.current.partitions.push(partition);
      });
    });

    OFFICERS.forEach((officer) => {
      const deskGroup = new THREE.Group();
      deskGroup.position.set(...officer.pos);
      deskGroup.userData = { id: officer.id, isDesk: true };
      
      const deskMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1, clearcoat: 1.0 });
      const legMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8 });
      const silverMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.9, roughness: 0.2 });
      const darkMat = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.1 });
      const chairMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 });
      
      const suitMat = new THREE.MeshStandardMaterial({ color: officer.dressColor, roughness: 0.8 }); 
      const shirtMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }); 
      const skinMat = new THREE.MeshStandardMaterial({ color: '#fcd34d', roughness: 0.4 });
      const hairMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });

      // Desk
      deskGroup.add(createMesh(new THREE.BoxGeometry(2.2, 0.05, 1.2), deskMat));
      deskGroup.children[0].position.y = 0.75;

      [-1, 1].forEach(x => {
        const leg = createMesh(new THREE.BoxGeometry(0.1, 0.75, 1.1), legMat);
        leg.position.set(x, 0.375, 0);
        deskGroup.add(leg);
      });

      // Monitor
      const monitor = new THREE.Group();
      monitor.position.set(0, 0.78, -0.2);
      
      const stand = createMesh(new THREE.BoxGeometry(0.3, 0.02, 0.2), silverMat);
      const neck = createMesh(new THREE.BoxGeometry(0.1, 0.3, 0.05), silverMat);
      neck.position.set(0, 0.15, -0.05);
      neck.rotation.x = 0.1;
      
      const screenBack = createMesh(new THREE.BoxGeometry(1.2, 0.7, 0.05), silverMat);
      screenBack.position.y = 0.4;
      screenBack.rotation.x = -0.05;
      
      const screenBezel = createMesh(new THREE.BoxGeometry(1.18, 0.68, 0.06), darkMat);
      screenBezel.position.y = 0.4;
      screenBezel.rotation.x = -0.05;

      const screenData = createScreenTexture(officer.color);
      const screenMat = new THREE.MeshBasicMaterial({ map: screenData.texture });
      const screenGlow = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.64, 0.065), screenMat);
      screenGlow.position.y = 0.4;
      screenGlow.rotation.x = -0.05;
      
      monitor.userData.screenData = screenData;
      monitor.add(stand, neck, screenBack, screenBezel, screenGlow);
      deskGroup.add(monitor);
      objectsRef.current.monitors.push(monitor);

      // Keyboard
      const keyboard = createMesh(new THREE.BoxGeometry(0.6, 0.01, 0.2), silverMat);
      keyboard.position.set(0, 0.76, 0.25);
      deskGroup.add(keyboard);

      // Chair
      const chair = new THREE.Group();
      chair.position.set(0, 0.4, 0.65);
      const seat = createMesh(new THREE.BoxGeometry(0.6, 0.08, 0.5), chairMat);
      const back = createMesh(new THREE.BoxGeometry(0.55, 0.7, 0.05), chairMat);
      back.position.set(0, 0.35, 0.22);
      const cLeg = createMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 16), silverMat);
      cLeg.position.y = -0.2;
      chair.add(seat, back, cLeg);
      deskGroup.add(chair);

      // Character Rig
      const character = new THREE.Group();
      character.position.set(0, 0.45, 0.55); 
      
      const torso = createMesh(new THREE.BoxGeometry(0.55, 0.65, 0.35), suitMat);
      torso.position.y = 0.4;
      
      const neckCyl = createMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 16), shirtMat);
      neckCyl.position.y = 0.75;
      
      const head = new THREE.Group();
      head.position.y = 0.95;
      const face = createMesh(new THREE.SphereGeometry(0.18, 32, 32), skinMat);
      const hair = createMesh(new THREE.SphereGeometry(0.19, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2), hairMat);
      hair.position.y = 0.02;
      head.add(face, hair);

      if (officer.gender === 'female') {
        const longHair = createMesh(new THREE.CapsuleGeometry(0.14, 0.25, 4, 16), hairMat);
        longHair.position.set(0, -0.15, -0.12);
        longHair.rotation.x = -Math.PI / 8;
        head.add(longHair);
      }
      
      const createArm = (isLeft) => {
        const armGroup = new THREE.Group();
        armGroup.position.set(isLeft ? -0.32 : 0.32, 0.65, 0); 
        
        const upperArm = createMesh(new THREE.CylinderGeometry(0.07, 0.06, 0.35, 16), suitMat);
        upperArm.position.set(0, -0.15, 0);
        
        const forearmGroup = new THREE.Group();
        forearmGroup.position.set(0, -0.32, 0);
        
        const lowerArm = createMesh(new THREE.CylinderGeometry(0.05, 0.04, 0.35, 16), shirtMat); 
        lowerArm.position.set(0, -0.15, 0);
        
        const hand = createMesh(new THREE.BoxGeometry(0.08, 0.03, 0.12), skinMat);
        hand.position.set(0, -0.35, 0.05);
        
        forearmGroup.add(lowerArm, hand);
        armGroup.add(upperArm, forearmGroup);
        
        // Push the arms further forward to reach the keyboard accurately
        armGroup.rotation.x = -0.9;
        armGroup.rotation.z = isLeft ? 0.15 : -0.15;
        forearmGroup.rotation.x = 0.7;
        
        return { root: armGroup, forearm: forearmGroup };
      };

      const leftArm = createArm(true);
      const rightArm = createArm(false);

      character.add(torso, neckCyl, head, leftArm.root, rightArm.root);
      character.userData.forearms = [leftArm.forearm, rightArm.forearm]; 
      character.userData.armRoots = [leftArm.root, rightArm.root];
      deskGroup.add(character);

      const labelSprite = createLabelSprite(officer.role, officer.color);
      deskGroup.add(labelSprite);

      const ringMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0 });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.5, 64), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      deskGroup.add(ring);

      scene.add(deskGroup);
      interactables.push(deskGroup);
      
      objectsRef.current.desks.push(deskGroup);
      objectsRef.current.characters.push(character);
      objectsRef.current.rings.push(ring);
      objectsRef.current.labels.push(labelSprite);
    });

    // 7. Glowing Procurement File
    const fileGroup = new THREE.Group();
    const folder = createMesh(new THREE.BoxGeometry(0.35, 0.05, 0.45), new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.1, metalness: 0.5 }));
    const paper = createMesh(new THREE.BoxGeometry(0.32, 0.06, 0.42), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    const fileLight = new THREE.PointLight('#fbbf24', 2, 3);
    fileGroup.add(folder, paper, fileLight);
    fileGroup.position.copy(new THREE.Vector3(OFFICERS[0].pos[0], 1, OFFICERS[0].pos[2]));
    scene.add(fileGroup);
    objectsRef.current.file = { group: fileGroup, folderMat: folder.material, light: fileLight };

    // --- Interaction ---
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let lastClickTime = 0;

    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onClick = () => {
      const currentTime = new Date().getTime();
      const isDoubleClick = (currentTime - lastClickTime) < 300;
      lastClickTime = currentTime;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactables, true);
      
      if (intersects.length > 0) {
        let obj = intersects[0].object;
        while(obj.parent && !obj.userData.isDesk) obj = obj.parent;
        if(obj.userData.isDesk) {
          const id = obj.userData.id;
          
          if (isDoubleClick) {
            // First Person View Trigger
            setSelectedOfficerId(id);
            // We tell parent to change camera mode (handled in App)
            window.dispatchEvent(new CustomEvent('triggerFirstPerson', { detail: id }));
          } else {
            setSelectedOfficerId(id);
          }
          return;
        }
      }
      if (!isDoubleClick) setSelectedOfficerId(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('click', onClick);

    // --- Animation Loop ---
    const clock = new THREE.Clock();
    let lastFileStep = 0;
    let frameCount = 0;

    const animate = () => {
      requestAnimationFrame(animate);
      frameCount++;
      const delta = clock.getDelta();
      const t = clock.getElapsedTime();
      const state = stateRef.current;

      // Audio triggers
      if (state.currentStep !== lastFileStep && !state.isComplete) {
        if (audioSystem) audioSystem.playSwoosh();
        lastFileStep = state.currentStep;
      }

      OFFICERS.forEach((officer, idx) => {
        const isActive = state.currentStep === idx && !state.isComplete;
        const isSelected = state.selectedOfficerId === idx;
        
        const ring = objectsRef.current.rings[idx];
        if (isActive) {
          ring.material.color.setHex(0x10b981); 
          ring.material.opacity = 1;
        } else if (isSelected) {
          ring.material.color.setHex(parseInt(officer.color.replace('#', '0x')));
          ring.material.opacity = 0.8;
        } else {
          ring.material.opacity = 0;
        }

        // Screen Code Animation - throttle to every 3rd frame
        if (frameCount % 3 === 0) {
          const monitorGroup = objectsRef.current.monitors[idx];
          const screenData = monitorGroup.userData.screenData;
          const ctx = screenData.ctx;
          
          const imageData = ctx.getImageData(0, 2, 256, 126);
          ctx.putImageData(imageData, 0, 0);
          ctx.fillStyle = '#020617'; 
          ctx.fillRect(0, 126, 256, 2); 

          if (isActive && Math.random() > 0.2) {
             ctx.fillStyle = screenData.color;
             const segments = Math.floor(Math.random() * 4) + 1;
             let xPos = 10 + Math.random() * 20; 
             for(let i=0; i<segments; i++){
                const w = Math.random() * 40 + 10;
                ctx.fillRect(xPos, 126, w, 2);
                xPos += w + 10;
             }
             if(audioSystem) audioSystem.playTyping();
          } else if (!isActive && Math.random() > 0.95) {
             ctx.fillStyle = '#334155';
             ctx.fillRect(10, 126, 20, 2);
          }
          screenData.texture.needsUpdate = true;
        }

        // Fast Finger/Hand Typing Animation
        const char = objectsRef.current.characters[idx];
        const leftForearm = char.userData.forearms[0];
        const rightForearm = char.userData.forearms[1];
        const leftRoot = char.userData.armRoots[0];
        const rightRoot = char.userData.armRoots[1];

        if (isActive) {
           const typeSpeedL = 40 + Math.sin(t * 5) * 10;
           const typeSpeedR = 45 + Math.cos(t * 4) * 10;

           leftForearm.rotation.x = 0.7 + Math.sin(t * typeSpeedL) * 0.12;
           rightForearm.rotation.x = 0.7 + Math.cos(t * typeSpeedR) * 0.12;
           leftForearm.rotation.z = Math.sin(t * typeSpeedL * 0.3) * 0.08;
           rightForearm.rotation.z = Math.cos(t * typeSpeedR * 0.3) * 0.08;

           leftRoot.rotation.x = -0.9 + Math.sin(t * typeSpeedL * 0.5) * 0.03;
           rightRoot.rotation.x = -0.9 + Math.cos(t * typeSpeedR * 0.5) * 0.03;
           
           char.children[2].rotation.x = Math.sin(t * 3) * 0.05 - 0.08; 
           char.children[2].rotation.y = Math.sin(t * 1.5) * 0.05;
        } else {
           leftForearm.rotation.x = THREE.MathUtils.lerp(leftForearm.rotation.x, 0.7, 0.1);
           rightForearm.rotation.x = THREE.MathUtils.lerp(rightForearm.rotation.x, 0.7, 0.1);
           leftForearm.rotation.z = THREE.MathUtils.lerp(leftForearm.rotation.z, 0, 0.1);
           rightForearm.rotation.z = THREE.MathUtils.lerp(rightForearm.rotation.z, 0, 0.1);
           
           leftRoot.rotation.x = THREE.MathUtils.lerp(leftRoot.rotation.x, -0.9, 0.1);
           rightRoot.rotation.x = THREE.MathUtils.lerp(rightRoot.rotation.x, -0.9, 0.1);

           char.children[2].rotation.x = THREE.MathUtils.lerp(char.children[2].rotation.x, 0, 0.1);
           char.children[2].rotation.y = THREE.MathUtils.lerp(char.children[2].rotation.y, 0, 0.1);
        }

        const label = objectsRef.current.labels[idx];
        label.position.y = 2.4 + Math.sin(t * 2 + idx) * 0.05;
      });

      // File Animation
      const fileObj = objectsRef.current.file;
      let targetFilePos = new THREE.Vector3();
      
      if (state.isComplete) {
         targetFilePos.set(OFFICERS[7].pos[0], 4, OFFICERS[7].pos[2]); 
         fileObj.folderMat.color.setHex(0x10b981);
         fileObj.light.color.setHex(0x10b981);
         fileObj.group.rotation.x += delta * 2;
      } else {
         const targetOfficer = OFFICERS[Math.min(state.currentStep, OFFICERS.length - 1)];
         targetFilePos.set(targetOfficer.pos[0] + 0.7, 0.82 + Math.sin(t * 4) * 0.02, targetOfficer.pos[2] + 0.15); 
         fileObj.folderMat.color.setHex(0xfbbf24);
         fileObj.light.color.setHex(0xfbbf24);
         fileObj.group.rotation.x = THREE.MathUtils.lerp(fileObj.group.rotation.x, 0, 0.1);
      }
      
      fileObj.group.position.lerp(targetFilePos, delta * 4);
      fileObj.group.rotation.y += delta * (state.isComplete ? 3 : 0.2);

      // Advanced Camera Modes
      const camTargetPos = new THREE.Vector3();
      const lookAtTarget = new THREE.Vector3();

      if (state.cameraMode === 'firstPerson' && state.selectedOfficerId !== null) {
        const officer = OFFICERS.find(o => o.id === state.selectedOfficerId);
        camTargetPos.set(officer.pos[0], 1.6, officer.pos[2] + 0.8); // Head position
        lookAtTarget.set(officer.pos[0], 1.5, officer.pos[2] - 1); // Look at monitor
      } else if (state.cameraMode === 'tour') {
        const tourOfficer = OFFICERS[Math.floor(t / 4) % OFFICERS.length];
        camTargetPos.set(tourOfficer.pos[0] + Math.sin(t*0.5)*4, 4, tourOfficer.pos[2] + Math.cos(t*0.5)*4);
        lookAtTarget.set(tourOfficer.pos[0], 1, tourOfficer.pos[2]);
      } else if (state.selectedOfficerId !== null) {
        const officer = OFFICERS.find(o => o.id === state.selectedOfficerId);
        camTargetPos.set(officer.pos[0] - 2, officer.pos[1] + 3, officer.pos[2] + 4); 
        lookAtTarget.set(officer.pos[0], officer.pos[1] + 1, officer.pos[2]);
      } else {
        camTargetPos.set(0, 14, 18);
        lookAtTarget.set(0, 0, 0);
      }

      camera.position.lerp(camTargetPos, delta * 2.5);
      cameraTarget.lerp(lookAtTarget, delta * 3);
      camera.lookAt(cameraTarget);

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onClick);
      if (mountRef.current) mountRef.current.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, [setSelectedOfficerId]);

  return <div ref={mountRef} className="absolute inset-0 z-0 cursor-crosshair" />;
};


// --- UI COMPONENTS ---

const Minimap = ({ currentStep, fileComplete }) => {
  return (
    <div className="absolute bottom-32 right-6 w-48 h-32 bg-black/60 backdrop-blur-md border border-white/20 rounded-xl p-2 hidden lg:block z-10 shadow-2xl">
      <div className="relative w-full h-full">
        {OFFICERS.map(off => {
          // Map 3D coords [-8, 8] x [-6, 6] to percentage [0, 100]
          const left = ((off.pos[0] + 8) / 16) * 100;
          const top = ((off.pos[2] + 6) / 12) * 100;
          return (
            <div key={off.id} className="absolute w-2 h-2 rounded-full transform -translate-x-1/2 -translate-y-1/2" 
                 style={{ left: `${left}%`, top: `${top}%`, backgroundColor: off.color }}>
            </div>
          )
        })}
        {/* File Tracker */}
        {!fileComplete && OFFICERS[currentStep] && (() => {
          const fileOff = OFFICERS[currentStep];
          const left = ((fileOff.pos[0] + 8) / 16) * 100;
          const top = ((fileOff.pos[2] + 6) / 12) * 100;
          return (
             <div className="absolute w-3 h-3 bg-yellow-400 rounded-full animate-ping transform -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${left}%`, top: `${top}%`, transition: 'all 0.5s' }} />
          )
        })()}
      </div>
      <div className="absolute top-1 left-2 text-[8px] text-white/50 uppercase font-bold tracking-widest">Live Radar</div>
    </div>
  );
}

const AnalyticsDashboard = ({ onClose, isLightMode }) => {
  const maxProcessed = Math.max(...OFFICERS.map(o => o.stats.processed || 0));
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-md">
      <div className={`w-full max-w-4xl rounded-3xl p-8 shadow-2xl relative overflow-hidden transition-colors ${isLightMode ? 'bg-white text-slate-900 border border-slate-200' : 'bg-slate-900 text-white border border-slate-700'}`}>
        <button onClick={onClose} className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-500/20 transition">
          <X size={24} />
        </button>
        <h2 className="text-3xl font-black mb-8 flex items-center gap-3">
          <BarChart2 className={isLightMode ? 'text-blue-600' : 'text-blue-400'} /> System Analytics Dashboard
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Bar Chart */}
          <div className={`p-6 rounded-2xl ${isLightMode ? 'bg-slate-50' : 'bg-slate-800'}`}>
            <h3 className="text-sm font-bold uppercase tracking-widest mb-6 opacity-70">Files Processed by Dept</h3>
            <div className="space-y-4">
              {OFFICERS.map(off => (
                <div key={off.id} className="flex items-center gap-4">
                  <div className="w-24 text-xs font-semibold truncate">{off.dept}</div>
                  <div className="flex-1 h-3 rounded-full bg-slate-500/20 overflow-hidden relative">
                    <div 
                      className="absolute top-0 left-0 h-full rounded-full transition-all duration-1000"
                      style={{ width: `${(off.stats.processed / maxProcessed) * 100}%`, backgroundColor: off.color }}
                    />
                  </div>
                  <div className="w-12 text-right text-xs font-bold">{off.stats.processed}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4">
             <div className={`p-6 rounded-2xl flex flex-col justify-center ${isLightMode ? 'bg-blue-50 border border-blue-100' : 'bg-blue-900/20 border border-blue-500/20'}`}>
               <div className="text-4xl font-black text-blue-500 mb-2">1,204</div>
               <div className="text-xs font-bold uppercase tracking-widest opacity-70">Total Cycle Volume</div>
             </div>
             <div className={`p-6 rounded-2xl flex flex-col justify-center ${isLightMode ? 'bg-emerald-50 border border-emerald-100' : 'bg-emerald-900/20 border border-emerald-500/20'}`}>
               <div className="text-4xl font-black text-emerald-500 mb-2">45m</div>
               <div className="text-xs font-bold uppercase tracking-widest opacity-70">Avg Lifecycle Time</div>
             </div>
             <div className={`p-6 rounded-2xl flex flex-col justify-center col-span-2 ${isLightMode ? 'bg-red-50 border border-red-100' : 'bg-red-900/20 border border-red-500/20'}`}>
               <div className="text-4xl font-black text-red-500 mb-2">12</div>
               <div className="text-xs font-bold uppercase tracking-widest opacity-70">Critical Frauds Prevented</div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}


// --- MAIN APP COMPONENT ---

export default function App() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [selectedOfficerId, setSelectedOfficerId] = useState(null);
  const [panelOfficerId, setPanelOfficerId] = useState(0); 
  
  // New State Features
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLightMode, setIsLightMode] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [cameraMode, setCameraMode] = useState('default'); // default | tour | firstPerson
  const [isManualMode, setIsManualMode] = useState(false);
  const [pendingDecision, setPendingDecision] = useState(null); // null or officer object
  const [showAnalytics, setShowAnalytics] = useState(false);

  // Initialize AudioEngine on first user interaction
  const initAudio = () => {
    if (!audioSystem) {
      audioSystem = new AudioEngine();
    }
    const newMutedState = !isMuted;
    audioSystem.toggleMute(newMutedState);
    setIsMuted(newMutedState);
  };

  // Handle First Person trigger from ThreeScene
  useEffect(() => {
    const handleFP = (e) => {
      setCameraMode('firstPerson');
    };
    window.addEventListener('triggerFirstPerson', handleFP);
    return () => window.removeEventListener('triggerFirstPerson', handleFP);
  }, []);

  // Main Workflow Engine
  useEffect(() => {
    let timeout;
    if (isPlaying && !isManualMode && !pendingDecision) {
      if (currentStep < OFFICERS.length) {
        timeout = setTimeout(() => {
          const nextOfficer = OFFICERS[currentStep];
          
          if (nextOfficer.isDecisionPoint) {
            setPendingDecision(nextOfficer);
            // Workflow pauses until decision is made
          } else if (currentStep === OFFICERS.length - 1) {
            setIsComplete(true);
            setTimeout(() => {
               setCurrentStep(0);
               setIsComplete(false);
            }, 3000); 
          } else {
            setCurrentStep(prev => prev + 1);
          }
        }, WORKFLOW_SPEED);
      }
    }
    return () => clearTimeout(timeout);
  }, [currentStep, isPlaying, isManualMode, pendingDecision]);

  useEffect(() => {
    if (selectedOfficerId !== null) {
      setPanelOfficerId(selectedOfficerId);
    }
  }, [selectedOfficerId]);

  const activeOfficer = OFFICERS[currentStep] || OFFICERS[0];
  const displayedOfficer = OFFICERS.find(o => o.id === (selectedOfficerId !== null ? selectedOfficerId : panelOfficerId)) || OFFICERS[0];

  const handleManualMove = () => {
    if (!isManualMode || pendingDecision) return;
    const nextOfficer = OFFICERS[currentStep];
    
    if (nextOfficer.isDecisionPoint) {
      setPendingDecision(nextOfficer);
    } else if (currentStep === OFFICERS.length - 1) {
      setIsComplete(true);
      setTimeout(() => {
          setCurrentStep(0);
          setIsComplete(false);
      }, 3000); 
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleDecision = (approved) => {
    setPendingDecision(null);
    if (!approved) {
      // Revert to start if rejected
      setCurrentStep(0);
      setIsComplete(false);
      return;
    }
    
    if (currentStep === OFFICERS.length - 1) {
      setIsComplete(true);
      setTimeout(() => {
          setCurrentStep(0);
          setIsComplete(false);
      }, 3000);
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  // Dynamic Theme Classes
  const themeClasses = {
    bg: isLightMode ? 'bg-slate-50 text-slate-900' : 'bg-gray-950 text-slate-200',
    headerPanel: isLightMode ? 'bg-white/70 border-slate-200 shadow-[0_8px_32px_rgba(0,0,0,0.05)] text-slate-800' : 'bg-black/40 border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-slate-200',
    textMuted: isLightMode ? 'text-slate-500' : 'text-slate-400',
    textMain: isLightMode ? 'text-slate-900' : 'text-white',
    sidePanel: isLightMode ? 'bg-white/80 border-slate-200 shadow-[-20px_0_50px_rgba(0,0,0,0.1)]' : 'bg-black/70 border-white/10 shadow-[-20px_0_50px_rgba(0,0,0,0.5)]',
    cardBg: isLightMode ? 'bg-slate-100 border-slate-200' : 'bg-black/40 border-white/5',
    bottomBar: isLightMode ? 'bg-white/70 border-slate-200 shadow-[0_20px_50px_rgba(0,0,0,0.1)]' : 'bg-black/50 border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]'
  };

  return (
    <div className={`w-full h-full overflow-hidden flex flex-col font-sans relative transition-colors duration-1000 ${themeClasses.bg}`} style={{minHeight: '85vh'}}>
      
      {/* 3D CANVAS */}
      <ThreeScene 
        currentStep={currentStep} 
        isComplete={isComplete} 
        selectedOfficerId={selectedOfficerId}
        setSelectedOfficerId={setSelectedOfficerId}
        isLightMode={isLightMode}
        cameraMode={cameraMode}
      />

      {/* MINIMAP */}
      <Minimap currentStep={currentStep} fileComplete={isComplete} />

      {/* HEADER CONTROLS */}
      <header className="absolute top-0 left-0 w-full p-6 z-10 flex justify-between items-start pointer-events-none">
        <div className="pointer-events-auto">
          <div className={`flex items-center gap-4 backdrop-blur-sm p-4 rounded-3xl border transition-colors ${themeClasses.headerPanel}`}>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg border ${isLightMode ? 'bg-blue-600 border-blue-500 text-white' : 'bg-black border-white/20 text-white'}`}>
              <Star fill="currentColor" size={24} />
            </div>
            <div>
              <h1 className={`text-xl font-extrabold tracking-tight ${themeClasses.textMain}`}>
                Live AI Procurement Simulation
              </h1>
            </div>
          </div>

          {/* New Control Toggles */}
          <div className="mt-4 flex gap-2">
            <button onClick={() => setIsLightMode(!isLightMode)} className={`p-3 rounded-full backdrop-blur-sm border transition-all hover:scale-105 pointer-events-auto ${themeClasses.headerPanel}`}>
              {isLightMode ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button onClick={initAudio} className={`p-3 rounded-full backdrop-blur-sm border transition-all hover:scale-105 pointer-events-auto ${themeClasses.headerPanel} ${!isMuted ? 'text-blue-500' : ''}`}>
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button onClick={() => setCameraMode(prev => prev === 'tour' ? 'default' : 'tour')} className={`p-3 rounded-full backdrop-blur-sm border transition-all hover:scale-105 pointer-events-auto ${themeClasses.headerPanel} ${cameraMode === 'tour' ? 'text-blue-500' : ''}`}>
              <Camera size={18} />
            </button>
            {cameraMode === 'firstPerson' && (
              <button onClick={() => setCameraMode('default')} className={`px-4 py-2 flex items-center gap-2 text-sm font-bold rounded-full backdrop-blur-sm border transition-all hover:scale-105 pointer-events-auto bg-blue-600 text-white border-blue-500`}>
                <Crosshair size={16} /> Exit FP View
              </button>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-4">
           <div className={`backdrop-blur-sm border p-5 rounded-3xl hidden md:flex items-center gap-8 transition-colors ${themeClasses.headerPanel}`}>
             
             {/* System Status moved here */}
             <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mr-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.8)]"></span>
                <span className="text-emerald-500 text-[11px] font-bold uppercase tracking-widest">System Nominal</span>
             </div>

             <div className="flex flex-col">
               <span className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${themeClasses.textMuted}`}>Active Files</span>
               <span className={`text-3xl font-black ${themeClasses.textMain}`}>1,204</span>
             </div>
             <div className={`w-px ${isLightMode ? 'bg-slate-200' : 'bg-white/10'}`}></div>
             <div className="flex flex-col">
               <span className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${themeClasses.textMuted}`}>Fraud Detected</span>
               <span className="text-3xl font-black text-red-500">12</span>
             </div>
             <div className={`w-px ${isLightMode ? 'bg-slate-200' : 'bg-white/10'}`}></div>
             <div className="flex flex-col">
                <span className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${themeClasses.textMuted}`}>Avg Process Time</span>
                <span className="text-3xl font-black text-emerald-500">45m</span>
             </div>
           </div>
           
           <button onClick={() => setShowAnalytics(true)} className={`px-6 py-3 flex items-center gap-2 rounded-2xl backdrop-blur-sm border font-bold text-sm transition-transform hover:scale-105 ${themeClasses.headerPanel}`}>
             <BarChart2 size={18} className="text-blue-500"/> View Detailed Stats
           </button>
        </div>
      </header>

      {/* CURRENT ACTION BANNER */}
      <div className="absolute top-36 md:top-32 left-1/2 -translate-x-1/2 pointer-events-none z-10 w-11/12 max-w-md">
        <div className={`transition-all duration-700 ease-out transform ${!isComplete ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-10 opacity-0 scale-95'}`}>
          <div className={`px-6 py-4 backdrop-blur-sm border rounded-full flex items-center gap-4 ${themeClasses.headerPanel}`}>
            <div className="w-3.5 h-3.5 rounded-full animate-pulse flex-shrink-0" style={{ backgroundColor: activeOfficer.color, boxShadow: `0 0 15px ${activeOfficer.color}` }} />
            <span className={`text-sm md:text-base font-bold tracking-wide truncate ${themeClasses.textMain}`}>
               <span className={`font-normal mr-2 ${themeClasses.textMuted}`}>Status:</span>
               {activeOfficer.action}
            </span>
          </div>
        </div>
      </div>

      {/* DECISION POPUP */}
      {pendingDecision && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-auto">
          <div className={`p-8 rounded-3xl max-w-md w-full text-center shadow-2xl border ${isLightMode ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'}`}>
            <div className="w-20 h-20 mx-auto rounded-full bg-yellow-500/20 flex items-center justify-center mb-6">
              <ShieldAlert size={40} className="text-yellow-500" />
            </div>
            <h2 className="text-2xl font-black mb-2">Manual Verification Required</h2>
            <p className={`mb-8 ${isLightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              The file is currently at <strong>{pendingDecision.name}</strong> ({pendingDecision.dept}). Please review the criteria and make a decision to proceed.
            </p>
            <div className="flex gap-4">
              <button onClick={() => handleDecision(false)} className="flex-1 py-3 rounded-xl font-bold bg-red-500/10 text-red-500 hover:bg-red-500/20 transition border border-red-500/30">
                Reject File
              </button>
              <button onClick={() => handleDecision(true)} className="flex-1 py-3 rounded-xl font-bold bg-emerald-500 text-white hover:bg-emerald-600 transition shadow-lg shadow-emerald-500/30">
                Approve & Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OVERLAY UI - PREMIUM SIDE PANEL */}
      <div
        className={`absolute top-0 right-0 w-80 md:w-[400px] h-full backdrop-blur-sm border-l p-8 z-20 flex flex-col transition-transform duration-700 cubic-bezier(0.16, 1, 0.3, 1) ${themeClasses.sidePanel} ${selectedOfficerId !== null ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <button 
          onClick={() => setSelectedOfficerId(null)}
          className={`absolute top-8 right-8 p-2.5 rounded-full border transition-colors cursor-pointer ${isLightMode ? 'bg-slate-100 hover:bg-slate-200 border-slate-300' : 'bg-white/5 hover:bg-white/10 border-white/10'}`}
        >
          <X size={18} />
        </button>

        <div className="mt-12 mb-8">
          <div 
            className="w-20 h-20 rounded-3xl mb-6 flex items-center justify-center shadow-lg relative overflow-hidden"
            style={{ border: `1px solid ${displayedOfficer.color}50`, backgroundColor: `${displayedOfficer.color}15` }}
          >
            <Users size={36} style={{ color: displayedOfficer.color }} className="relative z-10" />
          </div>
          <h2 className={`text-3xl font-black mb-2 tracking-tight ${themeClasses.textMain}`}>{displayedOfficer.name}</h2>
          <p className={`text-sm font-bold uppercase tracking-widest flex items-center gap-2 ${themeClasses.textMuted}`}>
            <Server size={14} /> {displayedOfficer.role} <span className="opacity-50">•</span> {displayedOfficer.dept}
          </p>
        </div>

        <div className={`rounded-2xl p-5 mb-8 border relative overflow-hidden ${themeClasses.cardBg}`}>
          <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: displayedOfficer.color }}></div>
          <div className="flex items-center gap-3 mb-2">
            <div className={`w-2.5 h-2.5 rounded-full ${currentStep === displayedOfficer.id ? 'bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.8)]' : 'bg-slate-400'}`} />
            <span className={`text-xs font-bold uppercase tracking-widest ${themeClasses.textMuted}`}>Live Status</span>
          </div>
          <p className={`text-xl font-medium tracking-wide ${themeClasses.textMain}`}>
              {currentStep === displayedOfficer.id ? displayedOfficer.action : "Idle - Awaiting File..."}
          </p>
        </div>

        <div className="space-y-6 flex-1">
          <h3 className={`text-xs font-black uppercase tracking-[0.2em] ${themeClasses.textMuted}`}>Key Metrics</h3>
          
          <div className="grid grid-cols-2 gap-4">
            <div className={`p-5 rounded-2xl border transition-colors ${themeClasses.cardBg}`}>
              <FileText className="text-blue-500 mb-3" size={24} />
              <div className={`text-3xl font-black ${themeClasses.textMain}`}>{displayedOfficer.stats.processed || 0}</div>
              <div className={`text-xs mt-1 font-semibold uppercase tracking-wider ${themeClasses.textMuted}`}>Processed</div>
            </div>
            
            {displayedOfficer.stats.avgTime && (
              <div className={`p-5 rounded-2xl border transition-colors ${themeClasses.cardBg}`}>
                <Clock className="text-emerald-500 mb-3" size={24} />
                <div className={`text-3xl font-black ${themeClasses.textMain}`}>{displayedOfficer.stats.avgTime}</div>
                <div className={`text-xs mt-1 font-semibold uppercase tracking-wider ${themeClasses.textMuted}`}>Avg Time</div>
              </div>
            )}

            {displayedOfficer.stats.alerts !== undefined && (
              <div className={`p-5 rounded-2xl border ${isLightMode ? 'bg-red-50 border-red-200' : 'bg-red-900/10 border-red-500/20'}`}>
                <ShieldAlert className="text-red-500 mb-3" size={24} />
                <div className="text-3xl font-black text-red-500">{displayedOfficer.stats.alerts}</div>
                <div className="text-xs text-red-500/70 mt-1 font-semibold uppercase tracking-wider">Flags Raised</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM WORKFLOW PROGRESS BAR */}
      <div className="absolute bottom-0 left-0 w-full p-4 md:p-6 z-10 pointer-events-none">
        <div className={`max-w-6xl mx-auto backdrop-blur-sm p-6 rounded-[2.5rem] border pointer-events-auto relative overflow-visible transition-colors ${themeClasses.bottomBar}`}>
          
          <div className={`absolute -top-16 left-1/2 -translate-x-1/2 transition-all duration-500 transform ${isComplete ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0 pointer-events-none'}`}>
            <div className="bg-emerald-500/90 backdrop-blur-sm border border-emerald-400 px-8 py-3 rounded-full shadow-[0_0_40px_rgba(16,185,129,0.5)] flex items-center gap-3">
              <CheckCircle className="text-white" size={22} />
              <span className="text-base font-bold text-white tracking-wide">Procurement Cycle Successfully Completed</span>
            </div>
          </div>

          <div className="flex justify-between items-center mb-8 px-2">
             <div className="flex items-center gap-6">
                 <h3 className={`text-xs font-black uppercase tracking-[0.2em] flex items-center gap-3 ${themeClasses.textMuted}`}>
                   <Activity size={18} className={isPlaying && !isComplete ? 'text-emerald-500 animate-pulse' : 'text-slate-500'} /> 
                   <span className="hidden md:inline">Procurement Lifecycle Pipeline</span>
                 </h3>
                 
                 <div className="flex bg-slate-500/10 rounded-full p-1 border border-slate-500/20">
                    <button onClick={() => setIsManualMode(false)} className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${!isManualMode ? 'bg-blue-500 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>Auto</button>
                    <button onClick={() => setIsManualMode(true)} className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 transition-colors ${isManualMode ? 'bg-blue-500 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}><Hand size={12}/> Manual</button>
                 </div>
             </div>
             
             {isManualMode ? (
               <button 
                 onClick={handleManualMove}
                 disabled={isComplete || pendingDecision}
                 className="px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-xs font-bold text-white transition-all cursor-pointer shadow-lg flex items-center gap-2"
               >
                 <MousePointer size={14} /> MOVE TO NEXT DESK
               </button>
             ) : (
               <button 
                 onClick={() => setIsPlaying(!isPlaying)}
                 className={`px-6 py-2.5 rounded-full border text-xs font-bold transition-all cursor-pointer shadow-lg ${isLightMode ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800' : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'}`}
               >
                 {isPlaying ? 'PAUSE PIPELINE' : 'RESUME PIPELINE'}
               </button>
             )}
          </div>
          
          <div className="relative flex justify-between items-center w-full px-4 mb-2">
            <div className={`absolute left-4 right-4 top-1/2 -translate-y-1/2 h-1.5 rounded-full ${isLightMode ? 'bg-slate-200' : 'bg-white/5'}`}></div>
            
            <div 
              className="absolute left-4 top-1/2 -translate-y-1/2 h-1.5 rounded-full origin-left transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ 
                width: `calc(${isComplete ? 100 : (currentStep / (OFFICERS.length - 1)) * 100}% - 2rem)`,
                backgroundColor: isComplete ? '#10b981' : '#3b82f6',
                boxShadow: `0 0 20px ${isComplete ? '#10b981' : '#3b82f6'}80`
              }}
            />

            {OFFICERS.map((officer, idx) => {
              const isPast = currentStep > idx || isComplete;
              const isActive = currentStep === idx && !isComplete;
              
              return (
                <div key={officer.id} className="relative z-10 flex flex-col items-center group cursor-pointer" onClick={() => setSelectedOfficerId(officer.id)}>
                  <div 
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500 ease-out ${
                      isPast ? 'bg-blue-600 border-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : 
                      isActive ? (isLightMode ? 'bg-white border-blue-500 shadow-[0_0_25px_rgba(59,130,246,0.5)] scale-125' : 'bg-black border-blue-400 shadow-[0_0_25px_rgba(59,130,246,0.8)] scale-125') : 
                      (isLightMode ? 'bg-slate-100 border-slate-300' : 'bg-slate-900 border-slate-700/50')
                    }`}
                  >
                    {isPast ? <CheckCircle size={16} className="text-white" /> : 
                     isActive ? <div className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse" /> : 
                     <span className={`text-xs font-black ${isLightMode ? 'text-slate-400' : 'text-slate-600'}`}>{idx + 1}</span>}
                  </div>
                  
                  <div className={`absolute top-14 w-max text-center transition-all duration-300 ${isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'}`}>
                    <div className={`text-[10px] font-bold uppercase tracking-widest ${isActive ? themeClasses.textMain : themeClasses.textMuted}`}>{officer.dept}</div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </div>

      {/* FULL ANALYTICS MODAL */}
      {showAnalytics && <AnalyticsDashboard onClose={() => setShowAnalytics(false)} isLightMode={isLightMode} />}

    </div>
  );
}