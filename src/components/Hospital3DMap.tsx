import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  HOSPITAL_ROOMS,
  HOSPITAL_WALLS,
  HOSPITAL_NODES,
  QR_CHECKPOINTS,
} from '../data/hospitalLayout';
import { HospitalNode, NavigationState } from '../types';
import {
  Compass,
  Layers,
  Maximize2,
  Minimize2,
  Navigation,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Eye,
  Crosshair,
  QrCode,
} from 'lucide-react';

interface Hospital3DMapProps {
  navigationState: NavigationState;
  onSelectCheckpoint: (nodeId: string) => void;
  onSimulateScan: (nodeId: string) => void;
  onRoomClick?: (roomId: string) => void;
}

type CameraMode = 'isometric' | 'topdown' | 'follow';

export const Hospital3DMap: React.FC<Hospital3DMapProps> = ({
  navigationState,
  onSelectCheckpoint,
  onSimulateScan,
  onRoomClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const reqIdRef = useRef<number | null>(null);

  // Mesh refs for dynamic animation
  const patientMarkerGroupRef = useRef<THREE.Group | null>(null);
  const destinationMarkerGroupRef = useRef<THREE.Group | null>(null);
  const routeLineMeshRef = useRef<THREE.Line | null>(null);
  const routeTubeMeshRef = useRef<THREE.Mesh | null>(null);
  const animatedPointsGroupRef = useRef<THREE.Group | null>(null);
  const qrPedestalsGroupRef = useRef<THREE.Group | null>(null);

  const [cameraMode, setCameraMode] = useState<CameraMode>('isometric');
  const [selectedRoomInfo, setSelectedRoomInfo] = useState<any | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isHoveredNode, setIsHoveredNode] = useState<HospitalNode | null>(null);

  // Mouse drag / Orbit state
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const cameraTargetRef = useRef(new THREE.Vector3(0, 0, 2));
  const cameraSphericalRef = useRef({ radius: 65, theta: Math.PI / 4, phi: Math.PI / 3 });

  // Update camera position from spherical coordinates
  const updateCameraPosition = useCallback(() => {
    if (!cameraRef.current) return;
    const { radius, theta, phi } = cameraSphericalRef.current;
    const target = cameraTargetRef.current;

    cameraRef.current.position.x = target.x + radius * Math.sin(phi) * Math.sin(theta);
    cameraRef.current.position.y = target.y + radius * Math.cos(phi);
    cameraRef.current.position.z = target.z + radius * Math.sin(phi) * Math.cos(theta);
    cameraRef.current.lookAt(target);
  }, []);

  // Handle View Mode switches
  const setViewMode = (mode: CameraMode) => {
    setCameraMode(mode);
    if (mode === 'topdown') {
      cameraSphericalRef.current = { radius: 75, theta: 0, phi: 0.001 };
      cameraTargetRef.current.set(0, 0, 2);
    } else if (mode === 'isometric') {
      cameraSphericalRef.current = { radius: 65, theta: Math.PI / 4, phi: Math.PI / 3.2 };
      cameraTargetRef.current.set(0, 0, 2);
    } else if (mode === 'follow') {
      cameraSphericalRef.current = { radius: 32, theta: Math.PI / 4, phi: Math.PI / 3.5 };
      cameraTargetRef.current.set(navigationState.currentPosition.x, 0, navigationState.currentPosition.z);
    }
    updateCameraPosition();
  };

  // Reset view
  const handleResetView = () => {
    setViewMode('isometric');
  };

  const handleZoom = (delta: number) => {
    cameraSphericalRef.current.radius = Math.max(15, Math.min(120, cameraSphericalRef.current.radius + delta));
    updateCameraPosition();
  };

  // Setup Three.js Scene
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 500;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1329); // Deep hospital tech navy
    scene.fog = new THREE.FogExp2(0x0b1329, 0.008);
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    cameraRef.current = camera;
    updateCameraPosition();

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.75);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 1.2);
    sunLight.position.set(30, 50, 40);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 150;
    const d = 50;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    const blueFillLight = new THREE.DirectionalLight(0x38bdf8, 0.5);
    blueFillLight.position.set(-30, 20, -30);
    scene.add(blueFillLight);

    // 5. Floor Base Plane (Hospital Ground Slab)
    const floorGeo = new THREE.PlaneGeometry(84, 60);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.7,
      metalness: 0.2,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.05;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Grid Overlay for Technical CAD Blueprint feel
    const gridHelper = new THREE.GridHelper(80, 40, 0x334155, 0x1e293b);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // 6. Draw Walkable Hospital Corridors (Concourse Floors)
    const corridorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.3,
    });

    // Central horizontal concourse
    const spineGeo = new THREE.PlaneGeometry(62, 5.5);
    const spineMesh = new THREE.Mesh(spineGeo, corridorMat);
    spineMesh.rotation.x = -Math.PI / 2;
    spineMesh.position.set(0, 0.02, 0);
    spineMesh.receiveShadow = true;
    scene.add(spineMesh);

    // South Entrance concourse
    const southHallGeo = new THREE.PlaneGeometry(5.5, 24);
    const southHallMesh = new THREE.Mesh(southHallGeo, corridorMat);
    southHallMesh.rotation.x = -Math.PI / 2;
    southHallMesh.position.set(0, 0.02, 11);
    southHallMesh.receiveShadow = true;
    scene.add(southHallMesh);

    // North Central corridor (Pathology Lab / Elevators)
    const northHallGeo = new THREE.PlaneGeometry(5.5, 18);
    const northHallMesh = new THREE.Mesh(northHallGeo, corridorMat);
    northHallMesh.rotation.x = -Math.PI / 2;
    northHallMesh.position.set(0, 0.02, -10);
    northHallMesh.receiveShadow = true;
    scene.add(northHallMesh);

    // North-West Corridor (Radiology)
    const nwHallGeo = new THREE.PlaneGeometry(4.5, 22);
    const nwHallMesh = new THREE.Mesh(nwHallGeo, corridorMat);
    nwHallMesh.rotation.x = -Math.PI / 2;
    nwHallMesh.position.set(-14, 0.02, -10);
    nwHallMesh.receiveShadow = true;
    scene.add(nwHallMesh);

    // South-West Corridor (OPD)
    const swHallGeo = new THREE.PlaneGeometry(4.5, 22);
    const swHallMesh = new THREE.Mesh(swHallGeo, corridorMat);
    swHallMesh.rotation.x = -Math.PI / 2;
    swHallMesh.position.set(-14, 0.02, 10);
    swHallMesh.receiveShadow = true;
    scene.add(swHallMesh);

    // North-East Corridor (Cardiology)
    const neHallGeo = new THREE.PlaneGeometry(4.5, 22);
    const neHallMesh = new THREE.Mesh(neHallGeo, corridorMat);
    neHallMesh.rotation.x = -Math.PI / 2;
    neHallMesh.position.set(14, 0.02, -10);
    neHallMesh.receiveShadow = true;
    scene.add(neHallMesh);

    // South-East Corridor (Physiotherapy)
    const seHallGeo = new THREE.PlaneGeometry(4.5, 22);
    const seHallMesh = new THREE.Mesh(seHallGeo, corridorMat);
    seHallMesh.rotation.x = -Math.PI / 2;
    seHallMesh.position.set(14, 0.02, 10);
    seHallMesh.receiveShadow = true;
    scene.add(seHallMesh);

    // 7. Architectural Cyan Rotunda Floor Hubs (Matching Blueprint Circles!)
    const rotundaGeo = new THREE.RingGeometry(1, 4.2, 32);
    const rotundaCenterGeo = new THREE.CircleGeometry(1.8, 32);
    const rotundaMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    });
    const rotundaCenterMat = new THREE.MeshBasicMaterial({
      color: 0x0891b2,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
    });

    const rotundaPositions = [
      { x: -14, z: 0 }, // West Rotunda
      { x: 0, z: 0 },   // Center Spine Hub
      { x: 14, z: 0 },  // East Rotunda
    ];

    rotundaPositions.forEach((pos) => {
      const ring = new THREE.Mesh(rotundaGeo, rotundaMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.03, pos.z);
      scene.add(ring);

      const centerDisc = new THREE.Mesh(rotundaCenterGeo, rotundaCenterMat);
      centerDisc.rotation.x = -Math.PI / 2;
      centerDisc.position.set(pos.x, 0.035, pos.z);
      scene.add(centerDisc);
    });

    // 8. Construct 3D Hospital Rooms (Department Slabs & Translucent Partitions)
    const roomMeshGroup = new THREE.Group();
    scene.add(roomMeshGroup);

    HOSPITAL_ROOMS.forEach((room) => {
      const roomWidth = room.maxX - room.minX;
      const roomDepth = room.maxZ - room.minZ;
      const centerX = (room.minX + room.maxX) / 2;
      const centerZ = (room.minZ + room.maxZ) / 2;

      // Department Colored Floor Slab
      const roomFloorGeo = new THREE.PlaneGeometry(roomWidth - 0.2, roomDepth - 0.2);
      const roomColor = new THREE.Color(room.color);
      const roomFloorMat = new THREE.MeshStandardMaterial({
        color: roomColor.multiplyScalar(0.7),
        roughness: 0.6,
        metalness: 0.1,
      });
      const roomFloor = new THREE.Mesh(roomFloorGeo, roomFloorMat);
      roomFloor.rotation.x = -Math.PI / 2;
      roomFloor.position.set(centerX, 0.025, centerZ);
      roomFloor.receiveShadow = true;
      roomMeshGroup.add(roomFloor);

      // Glass Perimeter Low Divider Walls
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.35,
        roughness: 0.1,
        transmission: 0.6,
        thickness: 0.5,
      });

      // Box outline for room
      const outlineGeo = new THREE.BoxGeometry(roomWidth, 1.6, roomDepth);
      const outlineMesh = new THREE.Mesh(outlineGeo, glassMat);
      outlineMesh.position.set(centerX, 0.8, centerZ);
      outlineMesh.castShadow = true;
      outlineMesh.receiveShadow = true;
      roomMeshGroup.add(outlineMesh);

      // Room Top Colored Header Border
      const borderGeo = new THREE.EdgesGeometry(outlineGeo);
      const borderMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(room.color),
        linewidth: 2,
      });
      const borderLines = new THREE.LineSegments(borderGeo, borderMat);
      borderLines.position.set(centerX, 0.8, centerZ);
      roomMeshGroup.add(borderLines);
    });

    // 9. Construct Architectural Solid Walls from Blueprint
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0, // Clean architectural white/slate
      roughness: 0.7,
      metalness: 0.1,
    });
    const exteriorWallMat = new THREE.MeshStandardMaterial({
      color: 0x64748b, // Darker exterior framing
      roughness: 0.8,
      metalness: 0.2,
    });

    HOSPITAL_WALLS.forEach((wall) => {
      const dx = wall.endX - wall.startX;
      const dz = wall.endZ - wall.startZ;
      const length = Math.hypot(dx, dz);
      const height = wall.height || 2.4;
      const thickness = wall.thickness || (wall.isInterior ? 0.3 : 0.5);

      const wallGeo = new THREE.BoxGeometry(length, height, thickness);
      const activeMat = wall.isInterior ? wallMat : exteriorWallMat;
      const wallMesh = new THREE.Mesh(wallGeo, activeMat);

      const midX = (wall.startX + wall.endX) / 2;
      const midZ = (wall.startZ + wall.endZ) / 2;
      wallMesh.position.set(midX, height / 2, midZ);

      const angle = Math.atan2(dz, dx);
      wallMesh.rotation.y = -angle;

      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      scene.add(wallMesh);
    });

    // 10. QR Checkpoint Pedestals & Holographic Beacons
    const qrGroup = new THREE.Group();
    qrPedestalsGroupRef.current = qrGroup;
    scene.add(qrGroup);

    QR_CHECKPOINTS.forEach((node) => {
      // Base pedestal
      const pedGeo = new THREE.CylinderGeometry(0.5, 0.7, 1.0, 16);
      const pedMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.8,
        roughness: 0.2,
      });
      const pedestal = new THREE.Mesh(pedGeo, pedMat);
      pedestal.position.set(node.x, 0.5, node.z);
      pedestal.castShadow = true;
      qrGroup.add(pedestal);

      // Glowing QR Cube Icon
      const qrCubeGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
      const qrCubeMat = new THREE.MeshStandardMaterial({
        color: node.type === 'emergency' ? 0xef4444 : 0x06b6d4,
        emissive: node.type === 'emergency' ? 0x991b1b : 0x0891b2,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      });
      const qrCube = new THREE.Mesh(qrCubeGeo, qrCubeMat);
      qrCube.position.set(node.x, 1.4, node.z);
      qrCube.name = `qr_cube_${node.id}`;
      qrGroup.add(qrCube);

      // Beacon Ring on floor
      const ringGeo = new THREE.RingGeometry(0.7, 0.9, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: node.type === 'emergency' ? 0xef4444 : 0x06b6d4,
        side: THREE.DoubleSide,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(node.x, 0.04, node.z);
      qrGroup.add(ringMesh);
    });

    // 11. Patient Marker ("YOU ARE HERE")
    const patientGroup = new THREE.Group();
    patientMarkerGroupRef.current = patientGroup;
    scene.add(patientGroup);

    // Human avatar / Medical locator cone
    const avatarGeo = new THREE.ConeGeometry(0.6, 1.8, 16);
    avatarGeo.rotateX(Math.PI); // Point down
    const avatarMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6, // Blue
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    });
    const avatarCone = new THREE.Mesh(avatarGeo, avatarMat);
    avatarCone.position.set(0, 1.8, 0);
    patientGroup.add(avatarCone);

    // Glowing Sphere on top of pin
    const avatarHeadGeo = new THREE.SphereGeometry(0.4, 16, 16);
    const avatarHeadMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.9,
    });
    const avatarHead = new THREE.Mesh(avatarHeadGeo, avatarHeadMat);
    avatarHead.position.set(0, 2.7, 0);
    patientGroup.add(avatarHead);

    // Radar pulse ring on ground
    const radarRingGeo = new THREE.RingGeometry(0.8, 1.4, 32);
    const radarRingMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    });
    const radarRing = new THREE.Mesh(radarRingGeo, radarRingMat);
    radarRing.rotation.x = -Math.PI / 2;
    radarRing.position.set(0, 0.06, 0);
    radarRing.name = 'radarRing';
    patientGroup.add(radarRing);

    // 12. Destination Marker ("DESTINATION")
    const destGroup = new THREE.Group();
    destinationMarkerGroupRef.current = destGroup;
    scene.add(destGroup);

    const destConeGeo = new THREE.ConeGeometry(0.7, 2.0, 16);
    destConeGeo.rotateX(Math.PI);
    const destConeMat = new THREE.MeshStandardMaterial({
      color: 0x10b981, // Emerald Green
      emissive: 0x059669,
      emissiveIntensity: 0.8,
    });
    const destCone = new THREE.Mesh(destConeGeo, destConeMat);
    destCone.position.set(0, 2.0, 0);
    destGroup.add(destCone);

    const destSphereGeo = new THREE.SphereGeometry(0.5, 16, 16);
    const destSphereMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
    });
    const destSphere = new THREE.Mesh(destSphereGeo, destSphereMat);
    destSphere.position.set(0, 3.0, 0);
    destGroup.add(destSphere);

    const destRingGeo = new THREE.RingGeometry(1.0, 1.8, 32);
    const destRingMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    });
    const destRing = new THREE.Mesh(destRingGeo, destRingMat);
    destRing.rotation.x = -Math.PI / 2;
    destRing.position.set(0, 0.06, 0);
    destRing.name = 'destRing';
    destGroup.add(destRing);

    // 13. Dynamic Animated Particles along Route
    const animatedPointsGroup = new THREE.Group();
    animatedPointsGroupRef.current = animatedPointsGroup;
    scene.add(animatedPointsGroup);

    // 14. Animation Loop
    let clock = new THREE.Clock();

    const animate = () => {
      reqIdRef.current = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Animate QR Cubes (Rotate and Hover)
      if (qrPedestalsGroupRef.current) {
        qrPedestalsGroupRef.current.children.forEach((child) => {
          if (child.name.startsWith('qr_cube_')) {
            child.rotation.y = elapsedTime * 1.5;
            child.position.y = 1.4 + Math.sin(elapsedTime * 3) * 0.1;
          }
        });
      }

      // Animate Patient Marker (Pulse and Radar expansion)
      if (patientMarkerGroupRef.current) {
        const radar = patientMarkerGroupRef.current.getObjectByName('radarRing');
        if (radar) {
          const scale = 1 + (Math.sin(elapsedTime * 4) * 0.5 + 0.5) * 0.8;
          radar.scale.set(scale, scale, scale);
        }
        avatarCone.position.y = 1.8 + Math.sin(elapsedTime * 4) * 0.15;
        avatarHead.position.y = 2.7 + Math.sin(elapsedTime * 4) * 0.15;
      }

      // Animate Destination Marker
      if (destinationMarkerGroupRef.current) {
        const dRing = destinationMarkerGroupRef.current.getObjectByName('destRing');
        if (dRing) {
          const dScale = 1 + (Math.sin(elapsedTime * 3.5 + 1) * 0.5 + 0.5) * 0.6;
          dRing.scale.set(dScale, dScale, dScale);
        }
        destCone.position.y = 2.0 + Math.sin(elapsedTime * 3.5) * 0.2;
        destSphere.position.y = 3.0 + Math.sin(elapsedTime * 3.5) * 0.2;
      }

      // If in follow camera mode, smoothly glide camera to patient position
      if (cameraMode === 'follow' && cameraRef.current) {
        const targetX = navigationState.currentPosition.x;
        const targetZ = navigationState.currentPosition.z;
        cameraTargetRef.current.lerp(new THREE.Vector3(targetX, 0, targetZ), 0.08);
        updateCameraPosition();
      }

      renderer.render(scene, camera);
    };

    animate();

    // 15. Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        if (w > 0 && h > 0 && cameraRef.current && rendererRef.current) {
          cameraRef.current.aspect = w / h;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.setSize(w, h);
        }
      }
    });

    resizeObserver.observe(containerRef.current);

    return () => {
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
      resizeObserver.disconnect();
      renderer.dispose();
    };
  }, []);

  // Update Dynamic Patient & Destination Marker Coordinates and Route Ribbon
  useEffect(() => {
    if (!sceneRef.current) return;

    // Update Patient Position
    if (patientMarkerGroupRef.current) {
      patientMarkerGroupRef.current.position.set(
        navigationState.currentPosition.x,
        0,
        navigationState.currentPosition.z
      );
    }

    // Update Destination Marker Position
    if (destinationMarkerGroupRef.current) {
      const destNode = HOSPITAL_NODES.find((n) => n.id === navigationState.targetNodeId);
      if (destNode) {
        destinationMarkerGroupRef.current.visible = true;
        destinationMarkerGroupRef.current.position.set(destNode.x, 0, destNode.z);
      } else {
        destinationMarkerGroupRef.current.visible = false;
      }
    }

    // Reconstruct 3D Route Pathway Mesh
    if (routeTubeMeshRef.current) {
      sceneRef.current.remove(routeTubeMeshRef.current);
      routeTubeMeshRef.current.geometry.dispose();
      routeTubeMeshRef.current = null;
    }
    if (routeLineMeshRef.current) {
      sceneRef.current.remove(routeLineMeshRef.current);
      routeLineMeshRef.current.geometry.dispose();
      routeLineMeshRef.current = null;
    }
    if (animatedPointsGroupRef.current) {
      while (animatedPointsGroupRef.current.children.length > 0) {
        const obj = animatedPointsGroupRef.current.children[0];
        animatedPointsGroupRef.current.remove(obj);
      }
    }

    if (navigationState.pathCoordinates.length >= 2) {
      // Build 3D Curve points starting from current patient position
      const rawPoints = [
        new THREE.Vector3(navigationState.currentPosition.x, 0.35, navigationState.currentPosition.z),
        ...navigationState.pathCoordinates.map((c) => new THREE.Vector3(c.x, 0.35, c.z)),
      ];

      // Remove duplicate adjacent points
      const points: THREE.Vector3[] = [];
      for (let i = 0; i < rawPoints.length; i++) {
        if (i === 0 || rawPoints[i].distanceTo(rawPoints[i - 1]) > 0.3) {
          points.push(rawPoints[i]);
        }
      }

      if (points.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(points);
        curve.curveType = 'catmullrom';
        curve.tension = 0.2;

        const isWrongDirection = navigationState.status === 'wrong_direction';
        const isEmergency = navigationState.isEmergency;

        // Glowing Color for Route Ribbon
        let routeColor = 0x06b6d4; // Cyan default
        let emissiveColor = 0x0891b2;
        if (isWrongDirection) {
          routeColor = 0xef4444; // Crimson Red for Wrong Direction!
          emissiveColor = 0xb91c1c;
        } else if (isEmergency) {
          routeColor = 0xf59e0b; // Amber warning for Emergency
          emissiveColor = 0xd97706;
        }

        const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.35, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: routeColor,
          emissive: emissiveColor,
          emissiveIntensity: 1.0,
          roughness: 0.2,
          metalness: 0.3,
        });

        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        tubeMesh.castShadow = true;
        sceneRef.current.add(tubeMesh);
        routeTubeMeshRef.current = tubeMesh;

        // Add Floating Directional Waypoint Glyphs
        if (animatedPointsGroupRef.current) {
          navigationState.pathCoordinates.forEach((coord, idx) => {
            const sphereGeo = new THREE.SphereGeometry(0.4, 12, 12);
            const sphereMat = new THREE.MeshBasicMaterial({
              color: isWrongDirection ? 0xf87171 : 0x38bdf8,
            });
            const sphere = new THREE.Mesh(sphereGeo, sphereMat);
            sphere.position.set(coord.x, 0.45, coord.z);
            animatedPointsGroupRef.current?.add(sphere);
          });
        }
      }
    }
  }, [
    navigationState.currentPosition,
    navigationState.targetNodeId,
    navigationState.pathCoordinates,
    navigationState.status,
    navigationState.isEmergency,
  ]);

  // Mouse & Touch Orbit Interaction Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) {
      // Raycasting for Hover Detection
      if (!cameraRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, cameraRef.current);

      // Check hover on QR Checkpoints
      let foundNode: HospitalNode | null = null;
      for (const node of QR_CHECKPOINTS) {
        const nodeVec = new THREE.Vector3(node.x, 1.0, node.z);
        const screenPos = nodeVec.clone().project(cameraRef.current);
        const dist = Math.hypot(screenPos.x - mouse.x, screenPos.y - mouse.y);
        if (dist < 0.08) {
          foundNode = node;
          break;
        }
      }
      setIsHoveredNode(foundNode);
      return;
    }

    const deltaX = e.clientX - previousMousePositionRef.current.x;
    const deltaY = e.clientY - previousMousePositionRef.current.y;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };

    if (e.buttons === 2 || e.shiftKey) {
      // Pan
      const panSpeed = 0.05;
      const forward = new THREE.Vector3();
      cameraRef.current?.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();

      cameraTargetRef.current.addScaledVector(right, deltaX * panSpeed);
      cameraTargetRef.current.addScaledVector(forward, deltaY * panSpeed);
    } else {
      // Rotate
      const rotSpeed = 0.006;
      cameraSphericalRef.current.theta -= deltaX * rotSpeed;
      cameraSphericalRef.current.phi = Math.max(
        0.05,
        Math.min(Math.PI / 2.1, cameraSphericalRef.current.phi - deltaY * rotSpeed)
      );
    }

    updateCameraPosition();
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleZoom(e.deltaY * 0.04);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-950 shadow-2xl transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'h-[480px] lg:h-[580px]'
      }`}
    >
      {/* 3D WebGL Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* Top Floating Header with Blueprint Badge & Status */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2.5 pointer-events-auto">
          <div className="flex items-center gap-2 bg-[#0a0f17]/90 backdrop-blur-xl px-3.5 py-1.5 rounded-xl border border-[#1e293b] shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
            <span className="relative flex h-2.5 w-2.5">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  navigationState.status === 'wrong_direction'
                    ? 'bg-rose-400'
                    : navigationState.isEmergency
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  navigationState.status === 'wrong_direction'
                    ? 'bg-rose-500'
                    : navigationState.isEmergency
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
            </span>
            <span className="text-xs font-bold tracking-wide text-white uppercase">
              3D Hospital Ground Floor
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono font-bold border border-cyan-500/30">
              Live WebGL
            </span>
          </div>

          {/* Blueprint Verification Tag */}
          <div className="hidden sm:flex items-center gap-1.5 bg-indigo-950/60 backdrop-blur-xl px-3 py-1.5 rounded-xl border border-indigo-500/40 text-[11px] text-indigo-200 shadow-[0_0_15px_rgba(99,102,241,0.15)]">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-medium">Exact Blueprint Geometry (Double-H Layout)</span>
          </div>
        </div>

        {/* Camera View Mode Selectors */}
        <div className="flex items-center gap-1.5 bg-[#0a0f17]/90 backdrop-blur-xl p-1 rounded-xl border border-[#1e293b] shadow-[0_8px_30px_rgba(0,0,0,0.4)] pointer-events-auto">
          <button
            id="btn-cam-isometric"
            onClick={() => setViewMode('isometric')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
              cameraMode === 'isometric'
                ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_12px_rgba(6,182,212,0.35)] border border-cyan-400/30 font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626]'
            }`}
            title="3D Isometric View"
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">3D Angle</span>
          </button>

          <button
            id="btn-cam-topdown"
            onClick={() => setViewMode('topdown')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
              cameraMode === 'topdown'
                ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_12px_rgba(6,182,212,0.35)] border border-cyan-400/30 font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626]'
            }`}
            title="2D Top-Down Blueprint"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">2D Plan</span>
          </button>

          <button
            id="btn-cam-follow"
            onClick={() => setViewMode('follow')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
              cameraMode === 'follow'
                ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_12px_rgba(6,182,212,0.35)] border border-cyan-400/30 font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626]'
            }`}
            title="Track Patient Camera"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Track Patient</span>
          </button>

          <div className="h-4 w-px bg-[#1e293b] mx-1" />

          <button
            id="btn-fullscreen-toggle"
            onClick={toggleFullscreen}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-[#0e1626] rounded-lg transition-colors border border-transparent hover:border-[#1e293b]"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Floating QR Hover Tooltip & Fast Action */}
      {isHoveredNode && (
        <div className="absolute top-16 left-4 bg-[#0a0f17]/95 backdrop-blur-xl p-3.5 rounded-xl border border-cyan-500/50 shadow-[0_0_25px_rgba(6,182,212,0.25)] max-w-xs pointer-events-auto animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-cyan-400" />
                <h4 className="text-xs font-bold text-white">{isHoveredNode.name}</h4>
              </div>
              <p className="text-[11px] text-slate-300 mt-1 font-medium">{isHoveredNode.description}</p>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#1e293b] flex items-center justify-between gap-2">
            <button
              onClick={() => onSimulateScan(isHoveredNode.id)}
              className="w-full text-center py-1 px-2.5 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white text-[11px] font-bold rounded-lg shadow-[0_0_10px_rgba(6,182,212,0.3)] transition-all border border-cyan-400/30"
            >
              Simulate QR Scan Here
            </button>
          </div>
        </div>
      )}

      {/* 3D Map Visual Legend (Requirement 17) */}
      <div className="absolute bottom-4 left-4 bg-[#0a0f17]/90 backdrop-blur-xl px-3.5 py-2.5 rounded-xl border border-[#1e293b] shadow-[0_8px_30px_rgba(0,0,0,0.4)] pointer-events-auto">
        <div className="text-[10px] font-black text-cyan-400 uppercase tracking-wider mb-1.5">
          Map Legend
        </div>
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-x-3.5 gap-y-1.5 text-xs text-slate-200 font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
            <span>📍 You Are Here</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            <span>🎯 Destination</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.8)]" />
            <span>🟢 Correct Route</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
            <span>🔴 Wrong Direction</span>
          </div>
          <div className="flex items-center gap-1.5 col-span-2 sm:col-span-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 border border-cyan-200" />
            <span>📍 QR Checkpoint</span>
          </div>
        </div>
      </div>

      {/* Camera Controls Dock (Zoom In, Zoom Out, Reset) */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1.5 bg-[#0a0f17]/90 backdrop-blur-xl p-1.5 rounded-xl border border-[#1e293b] shadow-[0_8px_30px_rgba(0,0,0,0.4)] pointer-events-auto">
        <button
          id="btn-map-zoom-in"
          onClick={() => handleZoom(-10)}
          className="p-2 text-slate-300 hover:text-white hover:bg-[#0e1626] rounded-lg transition-colors border border-transparent hover:border-[#1e293b]"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          id="btn-map-zoom-out"
          onClick={() => handleZoom(10)}
          className="p-2 text-slate-300 hover:text-white hover:bg-[#0e1626] rounded-lg transition-colors border border-transparent hover:border-[#1e293b]"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div className="h-px w-full bg-[#1e293b] my-0.5" />
        <button
          id="btn-map-reset-view"
          onClick={handleResetView}
          className="p-2 text-slate-300 hover:text-white hover:bg-[#0e1626] rounded-lg transition-colors border border-transparent hover:border-[#1e293b]"
          title="Reset Camera View"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Interactive Helper Overlay: Drag to Orbit */}
      <div className="absolute top-16 right-4 hidden md:flex items-center gap-2 bg-[#030508]/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-[#1e293b] text-[10px] text-slate-400 pointer-events-none font-medium">
        <span>Left Drag: Rotate • Right Drag: Pan • Scroll: Zoom</span>
      </div>
    </div>
  );
};
