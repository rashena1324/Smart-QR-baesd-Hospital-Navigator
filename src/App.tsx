import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Patient,
  NavigationState,
  JourneyStep,
  DepartmentType,
  HospitalNode,
} from './types';
import {
  HOSPITAL_NODES,
  HOSPITAL_ROOMS,
  QR_CHECKPOINTS,
  CROWD_DEPARTMENTS,
  findHospitalNode,
} from './data/hospitalLayout';
import {
  calculateShortestPath,
  checkWrongDirection,
  findNearestNode,
} from './utils/pathfinding';
import { Hospital3DMap } from './components/Hospital3DMap';
import { NavigationHUD } from './components/NavigationHUD';
import { MovementControls } from './components/MovementControls';
import { PatientRegistration } from './components/PatientRegistration';
import { QRScannerModal } from './components/QRScannerModal';
import { QRManagementView } from './components/QRManagementView';
import { JourneyTimeline } from './components/JourneyTimeline';
import { CrowdIntelligenceView } from './components/CrowdIntelligenceView';
import { AdminDashboard } from './components/AdminDashboard';
import { IndoorPositioningModal } from './components/IndoorPositioningModal';
import {
  Compass,
  QrCode,
  Users,
  BrainCircuit,
  Activity,
  Layers,
  Sparkles,
  RotateCcw,
  Camera,
  MapPin,
  Flame,
  Info,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  AlertTriangle,
  Clock,
  UserCheck,
  ArrowRight,
} from 'lucide-react';

const STORAGE_KEYS = {
  PATIENT: 'smart_qr_patient',
  NAV_STATE: 'smart_qr_nav_state',
  JOURNEY: 'smart_qr_journey',
};

export function createPatientJourney(patient: Patient): JourneyStep[] {
  const destNode = findHospitalNode(patient.destinationNodeId) || HOSPITAL_NODES[5];
  const steps: JourneyStep[] = [
    {
      id: 'step_digital_checkin',
      name: 'Digital QR Check-In (Registration Bypassed)',
      department: 'Registration',
      nodeId: 'main_entrance',
      status: 'completed',
      estimatedWaitTime: 0,
      notes: 'Bypassed physical registration line to prevent hospital crowding',
    },
    {
      id: `step_${destNode.id}`,
      name: `${destNode.name}`,
      department: patient.department,
      nodeId: destNode.id,
      status: 'current',
      estimatedWaitTime: destNode.waitTimeMin || 10,
      notes: `Service: ${patient.requiredServices[0] || destNode.department}`,
    },
  ];

  if (destNode.id !== 'pharmacy' && destNode.department !== 'Emergency') {
    steps.push({
      id: 'step_pharmacy',
      name: 'Medication Fulfillment & Pharmacy',
      department: 'Pharmacy',
      nodeId: 'pharmacy',
      status: 'upcoming',
      estimatedWaitTime: 10,
    });
  }

  return steps;
}

const DEFAULT_PATIENT: Patient = {
  id: 'MED-10492',
  name: 'Digital Patient',
  age: 34,
  gender: 'Male',
  patientType: 'New Patient',
  department: 'Pathology',
  destinationNodeId: 'laboratory',
  requiredServices: ['Diagnostic Blood Test / Phlebotomy'],
  registrationTime: '10:00 AM',
  tokenNumber: 'TK-108',
  isRegistered: true,
};

const INITIAL_JOURNEY_STEPS: JourneyStep[] = createPatientJourney(DEFAULT_PATIENT);

export default function App() {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    'navigation' | 'registration' | 'qr_codes' | 'crowd_ai' | 'admin'
  >('navigation');

  // Modals
  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
  const [isPositioningModalOpen, setIsPositioningModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'warning' | 'info' } | null>(null);

  // Patient Profile State
  const [patient, setPatient] = useState<Patient>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PATIENT);
      return saved ? JSON.parse(saved) : DEFAULT_PATIENT;
    } catch {
      return DEFAULT_PATIENT;
    }
  });

  // Journey Timeline State
  const [journeySteps, setJourneySteps] = useState<JourneyStep[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.JOURNEY);
      return saved ? JSON.parse(saved) : INITIAL_JOURNEY_STEPS;
    } catch {
      return INITIAL_JOURNEY_STEPS;
    }
  });

  const [currentJourneyStepIndex, setCurrentJourneyStepIndex] = useState(1);

  // Core 3D Navigation Engine State
  const [navigationState, setNavigationState] = useState<NavigationState>(() => {
    const startNode = findHospitalNode('main_entrance') || HOSPITAL_NODES[0];
    const targetNode = findHospitalNode('xray') || HOSPITAL_NODES[4];
    const pathCalc = calculateShortestPath(startNode.id, targetNode.id);

    return {
      currentPosition: { x: startNode.x, z: startNode.z },
      currentNodeId: startNode.id,
      targetNodeId: targetNode.id,
      pathNodeIds: pathCalc ? pathCalc.nodeIds : [startNode.id, targetNode.id],
      pathCoordinates: pathCalc ? pathCalc.coordinates : [{ x: startNode.x, z: startNode.z }],
      currentWaypointIndex: 1,
      status: 'navigating',
      isAutoWalking: false,
      walkSpeed: 2.2, // meters per second in simulation
      distanceRemainingMeters: pathCalc ? pathCalc.totalDistanceMeters : 0,
      estimatedTimeSeconds: pathCalc ? pathCalc.estimatedSeconds : 0,
      nextInstruction: pathCalc?.instructions[0]?.text || 'Proceed along marked hospital corridor',
      turnDirection: pathCalc?.instructions[0]?.turnType || 'straight',
      wrongDirectionAlert: { active: false, message: '' },
      lastScannedCheckpoint: 'main_entrance',
      isEmergency: false,
      journeyCompleted: false,
    };
  });

  const previousPositionRef = useRef<{ x: number; z: number }>(navigationState.currentPosition);
  const autoWalkIntervalRef = useRef<number | null>(null);

  // Show Temporary Toast
  const showToast = (text: string, type: 'success' | 'warning' | 'info' = 'info') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Web Audio Chime Generator
  const playAudioCue = (type: 'beep' | 'success' | 'alert') => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (type === 'alert') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320, ctx.currentTime);
        osc.frequency.setValueAtTime(240, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } else if (type === 'success') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12); // E5
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.24); // G5
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
      }
    } catch {
      // Audio context might be restricted before gesture
    }
  };

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PATIENT, JSON.stringify(patient));
      localStorage.setItem(STORAGE_KEYS.NAV_STATE, JSON.stringify(navigationState));
      localStorage.setItem(STORAGE_KEYS.JOURNEY, JSON.stringify(journeySteps));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }, [patient, navigationState, journeySteps]);

  // Recalculate route between a start node/point and target node
  const computeAndApplyRoute = useCallback(
    (startNodeId: string, targetNodeId: string, customStartPos?: { x: number; z: number }) => {
      const pathResult = calculateShortestPath(startNodeId, targetNodeId);
      if (!pathResult) {
        showToast('No walkable corridor found between selected points.', 'warning');
        return;
      }

      const startPos = customStartPos || pathResult.coordinates[0];

      setNavigationState((prev) => ({
        ...prev,
        currentPosition: startPos,
        currentNodeId: startNodeId,
        targetNodeId: targetNodeId,
        pathNodeIds: pathResult.nodeIds,
        pathCoordinates: pathResult.coordinates,
        currentWaypointIndex: 1,
        status: 'navigating',
        distanceRemainingMeters: pathResult.totalDistanceMeters,
        estimatedTimeSeconds: pathResult.estimatedSeconds,
        nextInstruction: pathResult.instructions[0]?.text || 'Proceed along marked hospital corridor',
        turnDirection: pathResult.instructions[0]?.turnType || 'straight',
        wrongDirectionAlert: { active: false, message: '' },
      }));

      previousPositionRef.current = startPos;
    },
    []
  );

  // Check Wrong-Direction Heuristics on Movement
  const verifyMovementAndHeading = useCallback(
    (newPos: { x: number; z: number }) => {
      const lastPos = previousPositionRef.current;
      const wrongCheck = checkWrongDirection(
        newPos,
        lastPos,
        navigationState.pathCoordinates,
        navigationState.currentWaypointIndex
      );

      previousPositionRef.current = newPos;

      // Update distance remaining to destination
      const destCoord =
        navigationState.pathCoordinates[navigationState.pathCoordinates.length - 1] || newPos;
      const distRemaining = Math.round(Math.hypot(destCoord.x - newPos.x, destCoord.z - newPos.z));
      const timeRemaining = Math.round(distRemaining / 1.2);

      if (wrongCheck.isWrong) {
        if (navigationState.status !== 'wrong_direction') {
          playAudioCue('alert');
        }
        setNavigationState((prev) => ({
          ...prev,
          currentPosition: newPos,
          status: 'wrong_direction',
          distanceRemainingMeters: distRemaining,
          estimatedTimeSeconds: timeRemaining,
          wrongDirectionAlert: {
            active: true,
            message:
              wrongCheck.reason ||
              'You are moving away from the recommended hospital route.',
            recommendedHeading: wrongCheck.suggestedHeading,
          },
          turnDirection: 'u_turn',
          nextInstruction: `⚠️ WRONG DIRECTION: ${wrongCheck.suggestedHeading || 'Return to corridor'}`,
        }));
      } else {
        // Check if patient reached current waypoint to advance instruction
        let nextWaypointIdx = navigationState.currentWaypointIndex;
        if (
          nextWaypointIdx < navigationState.pathCoordinates.length &&
          Math.hypot(
            newPos.x - navigationState.pathCoordinates[nextWaypointIdx].x,
            newPos.z - navigationState.pathCoordinates[nextWaypointIdx].z
          ) < 1.8
        ) {
          nextWaypointIdx = Math.min(
            navigationState.pathCoordinates.length - 1,
            nextWaypointIdx + 1
          );
        }

        // Check if arrived at destination (< 1.5m)
        if (distRemaining <= 1.5) {
          playAudioCue('success');
          setJourneySteps((prevSteps) =>
            prevSteps.map((step) =>
              step.nodeId === navigationState.targetNodeId ? { ...step, status: 'completed' } : step
            )
          );
          setNavigationState((prev) => ({
            ...prev,
            currentPosition: newPos,
            status: 'arrived',
            isAutoWalking: false,
            distanceRemainingMeters: 0,
            estimatedTimeSeconds: 0,
            turnDirection: 'arrive',
            nextInstruction: `Destination Reached! You have arrived at ${
              findHospitalNode(prev.targetNodeId)?.name || 'your department'
            }`,
            wrongDirectionAlert: { active: false, message: '' },
          }));

          showToast('🎯 Destination Reached! Milestone completed.', 'success');
          return;
        }

        setNavigationState((prev) => ({
          ...prev,
          currentPosition: newPos,
          status: 'navigating',
          currentWaypointIndex: nextWaypointIdx,
          distanceRemainingMeters: distRemaining,
          estimatedTimeSeconds: timeRemaining,
          wrongDirectionAlert: { active: false, message: '' },
        }));
      }
    },
    [
      navigationState.pathCoordinates,
      navigationState.currentWaypointIndex,
      navigationState.status,
    ]
  );

  // Manual D-Pad Movement Handler
  const handleManualMove = (direction: 'forward' | 'backward' | 'left' | 'right') => {
    const stepSize = 1.4;
    let dx = 0;
    let dz = 0;

    switch (direction) {
      case 'forward':
        dz = -stepSize; // North
        break;
      case 'backward':
        dz = stepSize; // South
        break;
      case 'left':
        dx = -stepSize; // West
        break;
      case 'right':
        dx = stepSize; // East
        break;
    }

    const newX = Math.max(-33, Math.min(33, navigationState.currentPosition.x + dx));
    const newZ = Math.max(-23, Math.min(23, navigationState.currentPosition.z + dz));

    verifyMovementAndHeading({ x: newX, z: newZ });
  };

  // Trigger Intentionally Wrong Direction Test (Requirement 9 & 18)
  const handleTriggerWrongDirectionTest = () => {
    // Intentionally move patient far in wrong lateral direction
    const current = navigationState.currentPosition;
    const wrongPos = { x: current.x + 8.0, z: current.z + 8.0 };
    previousPositionRef.current = current;

    setNavigationState((prev) => ({
      ...prev,
      isAutoWalking: false,
      currentPosition: wrongPos,
    }));

    verifyMovementAndHeading(wrongPos);
    showToast('⚠️ Simulated wrong-direction movement triggered.', 'warning');
  };

  // Auto-Walk Loop
  useEffect(() => {
    if (!navigationState.isAutoWalking || navigationState.status === 'arrived') {
      if (autoWalkIntervalRef.current) {
        clearInterval(autoWalkIntervalRef.current);
        autoWalkIntervalRef.current = null;
      }
      return;
    }

    const intervalMs = 60;
    autoWalkIntervalRef.current = window.setInterval(() => {
      setNavigationState((prev) => {
        if (!prev.isAutoWalking || prev.status === 'arrived') return prev;

        const coords = prev.pathCoordinates;
        const targetIdx = prev.currentWaypointIndex;

        if (targetIdx >= coords.length) {
          return { ...prev, isAutoWalking: false, status: 'arrived' };
        }

        const target = coords[targetIdx];
        const current = prev.currentPosition;
        const dist = Math.hypot(target.x - current.x, target.z - current.z);

        const step = (prev.walkSpeed * intervalMs) / 1000;

        if (dist <= step || dist < 0.6) {
          // Reached intermediate waypoint
          const nextIdx = targetIdx + 1;
          if (nextIdx >= coords.length) {
            playAudioCue('success');
            setJourneySteps((prevSteps) =>
              prevSteps.map((step) =>
                step.nodeId === prev.targetNodeId ? { ...step, status: 'completed' } : step
              )
            );
            return {
              ...prev,
              currentPosition: { x: target.x, z: target.z },
              isAutoWalking: false,
              status: 'arrived',
              distanceRemainingMeters: 0,
              estimatedTimeSeconds: 0,
              turnDirection: 'arrive',
              nextInstruction: `You have arrived at ${
                findHospitalNode(prev.targetNodeId)?.name || 'destination'
              }`,
            };
          }

          return {
            ...prev,
            currentPosition: { x: target.x, z: target.z },
            currentWaypointIndex: nextIdx,
          };
        } else {
          // Interpolate towards target waypoint
          const ratio = step / dist;
          const nextX = current.x + (target.x - current.x) * ratio;
          const nextZ = current.z + (target.z - current.z) * ratio;

          return {
            ...prev,
            currentPosition: { x: nextX, z: nextZ },
          };
        }
      });
    }, intervalMs);

    return () => {
      if (autoWalkIntervalRef.current) {
        clearInterval(autoWalkIntervalRef.current);
      }
    };
  }, [navigationState.isAutoWalking, navigationState.status]);

  // Recalculate Route from Current Arbitrary (x, z) Position
  const handleRecalculateFromCurrentPosition = () => {
    const nearestNode = findNearestNode(
      navigationState.currentPosition.x,
      navigationState.currentPosition.z
    );

    const pathResult = calculateShortestPath(nearestNode.id, navigationState.targetNodeId);
    if (!pathResult) return;

    // Prepend exact current point to path
    const customCoords = [navigationState.currentPosition, ...pathResult.coordinates];

    setNavigationState((prev) => ({
      ...prev,
      status: 'navigating',
      pathNodeIds: [nearestNode.id, ...pathResult.nodeIds],
      pathCoordinates: customCoords,
      currentWaypointIndex: 1,
      distanceRemainingMeters: pathResult.totalDistanceMeters,
      estimatedTimeSeconds: pathResult.estimatedSeconds,
      wrongDirectionAlert: { active: false, message: '' },
      nextInstruction: `Route recalculated: Proceed towards ${nearestNode.name}`,
      turnDirection: 'straight',
    }));

    showToast('✅ Route successfully recalculated from current spot.', 'success');
  };

  // Return to nearest corridor node
  const handleReturnToCorridor = () => {
    const nearestNode = findNearestNode(
      navigationState.currentPosition.x,
      navigationState.currentPosition.z
    );
    computeAndApplyRoute(nearestNode.id, navigationState.targetNodeId, {
      x: nearestNode.x,
      z: nearestNode.z,
    });
    showToast(`✅ Returned to corridor at ${nearestNode.name}`, 'success');
  };

  // Handle QR Checkpoint Scan or Simulation (Requirement 3 & 11)
  const handleQRScanSuccess = (locationId: string, nodeName: string) => {
    const node = findHospitalNode(locationId);
    if (!node) return;

    computeAndApplyRoute(node.id, navigationState.targetNodeId, { x: node.x, z: node.z });

    setNavigationState((prev) => ({
      ...prev,
      lastScannedCheckpoint: node.id,
      isAutoWalking: true, // Automatically start continuous simulated browser movement
      status: 'navigating',
    }));

    // Update Journey Step if applicable
    setJourneySteps((prev) =>
      prev.map((step) =>
        step.nodeId === node.id ? { ...step, status: 'completed' } : step
      )
    );

    if (locationId === 'main_entrance') {
      showToast('📍 Main Entrance Confirmed. Starting simulated continuous route movement.', 'success');
    } else if (locationId === 'hub_central') {
      showToast('📍 Location Recalibrated at Central Junction. Continuing along route.', 'success');
    } else if (locationId === 'laboratory') {
      showToast('🎯 Destination Reached: Laboratory Confirmed via QR Checkpoint!', 'success');
    } else if (locationId === 'emergency') {
      showToast('🚨 Emergency Location Confirmed at Trauma Bay!', 'warning');
    } else {
      showToast(`📍 Location Confirmed at ${node.name} via QR Checkpoint`, 'success');
    }
  };

  // Handle Emergency Mode (Requirement 15)
  const handleActivateEmergency = () => {
    const nearestNode = findNearestNode(
      navigationState.currentPosition.x,
      navigationState.currentPosition.z
    );

    computeAndApplyRoute(nearestNode.id, 'emergency', navigationState.currentPosition);

    setNavigationState((prev) => ({
      ...prev,
      isEmergency: true,
      targetNodeId: 'emergency',
      status: 'navigating',
      nextInstruction: '🚨 EMERGENCY OVERRIDE: Proceed immediately to Emergency & Trauma Bay!',
    }));

    playAudioCue('alert');
    showToast('🚨 EMERGENCY MODE ACTIVATED: Fastest route to Trauma Bay engaged', 'warning');
  };

  // Handle Patient Registration Submission (Requirement 5)
  const handlePatientRegistered = (newPatient: Patient) => {
    setPatient(newPatient);
    const updatedJourney = createPatientJourney(newPatient);
    setJourneySteps(updatedJourney);
    setCurrentJourneyStepIndex(1);

    const startNode = findHospitalNode('main_entrance') || HOSPITAL_NODES[0];
    const pathCalc = calculateShortestPath(startNode.id, newPatient.destinationNodeId);

    setNavigationState((prev) => ({
      ...prev,
      currentPosition: { x: startNode.x, z: startNode.z },
      currentNodeId: startNode.id,
      targetNodeId: newPatient.destinationNodeId,
      pathNodeIds: pathCalc?.nodeIds || [startNode.id, newPatient.destinationNodeId],
      pathCoordinates: pathCalc?.coordinates || [{ x: startNode.x, z: startNode.z }],
      currentWaypointIndex: 1,
      status: 'navigating',
      isAutoWalking: false,
      distanceRemainingMeters: pathCalc?.totalDistanceMeters || 0,
      estimatedTimeSeconds: pathCalc?.estimatedSeconds || 0,
      nextInstruction: pathCalc?.instructions[0]?.text || 'Proceed along marked hospital corridor',
      turnDirection: pathCalc?.instructions[0]?.turnType || 'straight',
      wrongDirectionAlert: { active: false, message: '' },
      lastScannedCheckpoint: 'main_entrance',
      isEmergency: false,
      journeyCompleted: false,
    }));

    previousPositionRef.current = { x: startNode.x, z: startNode.z };
    setActiveTab('navigation');
    showToast(`Patient ${newPatient.name} digitally checked in. 3D navigation route active.`, 'success');
  };

  // Complete Demonstration Reset (Requirement 18 & 20)
  const handleResetDemo = () => {
    const startNode = findHospitalNode('main_entrance')!;
    const targetNode = findHospitalNode('laboratory')!;
    const pathCalc = calculateShortestPath(startNode.id, targetNode.id);

    setPatient(DEFAULT_PATIENT);
    setJourneySteps(INITIAL_JOURNEY_STEPS);
    setCurrentJourneyStepIndex(1);

    setNavigationState({
      currentPosition: { x: startNode.x, z: startNode.z },
      currentNodeId: startNode.id,
      targetNodeId: targetNode.id,
      pathNodeIds: pathCalc?.nodeIds || [startNode.id, targetNode.id],
      pathCoordinates: pathCalc?.coordinates || [{ x: startNode.x, z: startNode.z }],
      currentWaypointIndex: 1,
      status: 'navigating',
      isAutoWalking: false,
      walkSpeed: 2.2,
      distanceRemainingMeters: pathCalc?.totalDistanceMeters || 0,
      estimatedTimeSeconds: pathCalc?.estimatedSeconds || 0,
      nextInstruction: pathCalc?.instructions[0]?.text || 'Proceed along marked hospital corridor',
      turnDirection: pathCalc?.instructions[0]?.turnType || 'straight',
      wrongDirectionAlert: { active: false, message: '' },
      lastScannedCheckpoint: 'main_entrance',
      isEmergency: false,
      journeyCompleted: false,
    });

    previousPositionRef.current = { x: startNode.x, z: startNode.z };
    showToast('🔄 Demo state completely reset to starting checkpoint.', 'info');
  };

  return (
    <div className="min-h-screen bg-[#05070a] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black immersive-radial-bg">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`px-4 py-3 rounded-2xl shadow-2xl border flex items-center gap-2.5 text-xs font-bold ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/80 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                : toastMessage.type === 'warning'
                ? 'bg-amber-950/95 border-amber-500/80 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                : 'bg-[#0a0f17]/95 border-cyan-500/80 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.3)]'
            }`}
          >
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Top Professional Healthcare Header */}
      <header className="sticky top-0 z-40 bg-[#0a0f17]/90 backdrop-blur-xl border-b border-[#1e293b] shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* System Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 via-teal-500 to-emerald-400 p-0.5 shadow-[0_0_15px_rgba(6,182,212,0.35)] flex items-center justify-center">
              <div className="w-full h-full bg-[#05070a] rounded-[14px] flex items-center justify-center">
                <Compass className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black text-white tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text">
                  SMART QR HOSPITAL NAVIGATION SYSTEM
                </h1>
                <span className="hidden md:inline text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 font-mono font-bold border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
                  AIML Prototype
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block font-medium">
                Interactive 3D Indoor Ground-Truth Positioning & Dijkstra Navigation
              </p>
            </div>
          </div>

          {/* Quick Header Action Badges */}
          <div className="flex items-center gap-2">
            <button
              id="btn-header-scan-qr"
              onClick={() => setIsQRScannerOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white text-xs font-bold shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center gap-1.5 transition-all active:scale-95 border border-cyan-400/30"
            >
              <Camera className="w-4 h-4" />
              <span>Scan QR</span>
            </button>

            <button
              onClick={() => setIsPositioningModalOpen(true)}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0e1626] hover:bg-[#142036] text-slate-300 text-xs font-medium border border-[#1e293b] hover:border-cyan-500/40 transition-all"
            >
              <Info className="w-4 h-4 text-cyan-400" />
              <span>Real Positioning Tech</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="border-t border-[#1e293b]/70 bg-[#05070a]/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto py-2 no-scrollbar">
            <button
              id="tab-btn-navigation"
              onClick={() => setActiveTab('navigation')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                activeTab === 'navigation'
                  ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.35)] border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626] border border-transparent'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>3D Navigation Map</span>
            </button>

            <button
              id="tab-btn-registration"
              onClick={() => setActiveTab('registration')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                activeTab === 'registration'
                  ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.35)] border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626] border border-transparent'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Patient Check-In</span>
            </button>

            <button
              id="tab-btn-qr-gallery"
              onClick={() => setActiveTab('qr_codes')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                activeTab === 'qr_codes'
                  ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.35)] border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626] border border-transparent'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>QR Checkpoint Hub</span>
            </button>

            <button
              id="tab-btn-crowd-ai"
              onClick={() => setActiveTab('crowd_ai')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                activeTab === 'crowd_ai'
                  ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.35)] border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626] border border-transparent'
              }`}
            >
              <BrainCircuit className="w-4 h-4" />
              <span>AIML Crowd Optimizer</span>
            </button>

            <button
              id="tab-btn-admin"
              onClick={() => setActiveTab('admin')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                activeTab === 'admin'
                  ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.35)] border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626] border border-transparent'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>Admin Operations</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main App Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Tab 1: 3D Navigation Centerpiece */}
        {activeTab === 'navigation' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Patient Info Card Bar (Requirement 6) */}
            <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-4 sm:p-5 shadow-[0_8px_30px_rgba(0,0,0,0.4)] space-y-3.5">
              {/* Row 1: Patient Identity, Token & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 flex items-center justify-center font-black text-sm shadow-[0_0_12px_rgba(6,182,212,0.2)]">
                    {patient.name.charAt(0) || 'P'}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-white">{patient.name}</h3>
                      <span className="text-[10px] px-2 py-0.5 rounded-lg bg-[#030508] text-cyan-300 font-mono border border-[#1e293b]">
                        {patient.id}
                      </span>
                      {patient.tokenNumber && (
                        <span className="text-[10px] px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono font-bold border border-emerald-500/30 shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                          Token {patient.tokenNumber}
                        </span>
                      )}
                      {patient.patientType && (
                        <span className="text-[10px] px-2 py-0.5 rounded-lg bg-[#030508] text-slate-300 border border-[#1e293b]">
                          {patient.patientType}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-medium flex flex-wrap items-center gap-2">
                      <span>Age {patient.age}</span>
                      <span>•</span>
                      <span>Service: <strong className="text-slate-200">{patient.requiredServices?.[0] || patient.department}</strong></span>
                      <span>•</span>
                      <span>Checked in at {patient.registrationTime}</span>
                    </p>
                  </div>
                </div>

                {/* Destination Selector & QR Action */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2 bg-[#030508]/80 px-3 py-1.5 rounded-xl border border-[#1e293b]">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs text-slate-400 font-medium">Destination:</span>
                    <select
                      value={navigationState.targetNodeId}
                      onChange={(e) => {
                        const newTarget = e.target.value;
                        const nearest = findNearestNode(
                          navigationState.currentPosition.x,
                          navigationState.currentPosition.z
                        );
                        computeAndApplyRoute(nearest.id, newTarget, navigationState.currentPosition);
                      }}
                      className="bg-transparent text-xs font-bold text-cyan-300 focus:outline-none cursor-pointer"
                    >
                      {HOSPITAL_NODES.filter((n) => n.type !== 'intersection').map((node) => (
                        <option key={node.id} value={node.id} className="bg-[#0a0f17] text-white">
                          {node.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={() => setActiveTab('registration')}
                    className="px-3 py-1.5 rounded-xl bg-[#0e1626] hover:bg-[#142036] text-slate-300 hover:text-white text-xs font-semibold border border-[#1e293b] flex items-center gap-1.5 transition-all"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Change Patient</span>
                  </button>

                  <button
                    id="btn-scan-qr-checkpoint-top"
                    onClick={() => setIsQRScannerOpen(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white text-xs font-bold shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center gap-1.5 transition-all border border-cyan-400/30"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Scan QR Checkpoint</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Crowd Reduction Notice & Real-time Department Telemetry */}
              {(() => {
                const targetDeptData = CROWD_DEPARTMENTS.find(
                  (d) => d.department.toLowerCase() === patient.department.toLowerCase()
                ) || {
                  name: patient.department,
                  crowdLevel: 'Low' as const,
                  waitTimeMin: 10,
                  queueCount: 4,
                  statusColor: '#06b6d4',
                };
                const targetNode = findHospitalNode(navigationState.targetNodeId);

                return (
                  <div className="pt-3 border-t border-[#1e293b] grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Crowd Reduction Notice */}
                    <div className="md:col-span-2 p-3 rounded-xl bg-gradient-to-r from-cyan-950/40 via-[#030508] to-[#0a0f17] border border-cyan-500/30 flex items-start gap-2.5">
                      <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 flex-shrink-0 mt-0.5">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-cyan-200">
                          Digital check-in helps reduce unnecessary crowding at hospital registration counters.
                        </p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
                          <Sparkles className="w-3 h-3 text-amber-400" />
                          <span>AI/ML Demonstration using simulated hospital data</span>
                        </p>
                      </div>
                    </div>

                    {/* Department Telemetry Stats */}
                    <div className="p-3 rounded-xl bg-[#030508]/80 border border-[#1e293b] flex items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-medium">
                          {targetNode?.name || targetDeptData.name}
                        </span>
                        <span
                          className={`font-black text-xs ${
                            targetDeptData.crowdLevel === 'High'
                              ? 'text-rose-400'
                              : targetDeptData.crowdLevel === 'Moderate'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          ● {targetDeptData.crowdLevel} Congestion
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-medium">Wait & Queue</span>
                        <span className="font-bold text-cyan-300 font-mono text-xs flex items-center justify-end gap-1">
                          <Clock className="w-3 h-3 text-cyan-400" />
                          ~{targetDeptData.waitTimeMin}m ({targetDeptData.queueCount} in line)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Main Navigation HUD */}
            <NavigationHUD
              navigationState={navigationState}
              onOpenQRScanner={() => setIsQRScannerOpen(true)}
              onRecalculate={handleRecalculateFromCurrentPosition}
              onReturnToRoute={handleReturnToCorridor}
            />

            {/* 3D Hospital Map & Movement Controls Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Center 3D Three.js Map (Visual Centerpiece - 2 Cols on Desktop) */}
              <div className="lg:col-span-2">
                <Hospital3DMap
                  navigationState={navigationState}
                  onSelectCheckpoint={(nodeId) => {
                    const nearest = findNearestNode(
                      navigationState.currentPosition.x,
                      navigationState.currentPosition.z
                    );
                    computeAndApplyRoute(nearest.id, nodeId, navigationState.currentPosition);
                  }}
                  onSimulateScan={(nodeId) => {
                    const node = findHospitalNode(nodeId);
                    if (node) handleQRScanSuccess(node.id, node.name);
                  }}
                />
              </div>

              {/* Movement Simulation Controls (1 Col on Desktop) */}
              <div className="lg:col-span-1 space-y-6">
                <MovementControls
                  navigationState={navigationState}
                  onMove={handleManualMove}
                  onToggleAutoWalk={() =>
                    setNavigationState((prev) => ({
                      ...prev,
                      isAutoWalking: !prev.isAutoWalking,
                    }))
                  }
                  onStartNavigation={() =>
                    setNavigationState((prev) => ({
                      ...prev,
                      status: 'navigating',
                      isAutoWalking: true,
                    }))
                  }
                  onStopNavigation={() =>
                    setNavigationState((prev) => ({
                      ...prev,
                      isAutoWalking: false,
                    }))
                  }
                  onTriggerWrongDirectionTest={handleTriggerWrongDirectionTest}
                  onRecalculateRoute={handleRecalculateFromCurrentPosition}
                  onActivateEmergency={handleActivateEmergency}
                  onResetDemo={handleResetDemo}
                  onChangeSpeed={(speedMultiplier) =>
                    setNavigationState((prev) => ({
                      ...prev,
                      walkSpeed: speedMultiplier * 1.5,
                    }))
                  }
                />

                {/* Patient Journey Timeline Tracker */}
                <JourneyTimeline
                  journeySteps={journeySteps}
                  currentStepIndex={currentJourneyStepIndex}
                  onSelectStepDestination={(nodeId, stepIdx) => {
                    setCurrentJourneyStepIndex(stepIdx);
                    const nearest = findNearestNode(
                      navigationState.currentPosition.x,
                      navigationState.currentPosition.z
                    );
                    computeAndApplyRoute(nearest.id, nodeId, navigationState.currentPosition);
                  }}
                  onMarkStepComplete={(stepIdx) => {
                    setJourneySteps((prev) =>
                      prev.map((step, i) =>
                        i === stepIdx ? { ...step, status: 'completed' } : step
                      )
                    );
                    if (stepIdx + 1 < journeySteps.length) {
                      const nextStep = journeySteps[stepIdx + 1];
                      setCurrentJourneyStepIndex(stepIdx + 1);
                      const nearest = findNearestNode(
                        navigationState.currentPosition.x,
                        navigationState.currentPosition.z
                      );
                      computeAndApplyRoute(nearest.id, nextStep.nodeId, navigationState.currentPosition);
                      showToast(`Milestone completed. Routing to next stop: ${nextStep.name}`, 'success');
                    }
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Patient Registration Form */}
        {activeTab === 'registration' && (
          <div className="max-w-4xl mx-auto animate-in fade-in duration-200">
            <PatientRegistration
              onRegister={handlePatientRegistered}
              currentPatient={patient}
            />
          </div>
        )}

        {/* Tab 3: QR Checkpoint Management Gallery */}
        {activeTab === 'qr_codes' && (
          <div className="animate-in fade-in duration-200">
            <QRManagementView
              onSimulateScan={(nodeId) => {
                const node = findHospitalNode(nodeId);
                if (node) {
                  handleQRScanSuccess(node.id, node.name);
                  setActiveTab('navigation');
                }
              }}
              onOpenLiveScanner={() => setIsQRScannerOpen(true)}
            />
          </div>
        )}

        {/* Tab 4: Crowd Intelligence & AIML Sequence Optimizer */}
        {activeTab === 'crowd_ai' && (
          <div className="animate-in fade-in duration-200">
            <CrowdIntelligenceView
              onApplyOptimizedRoute={(optimizedNodeIds) => {
                if (optimizedNodeIds.length > 0) {
                  const target = optimizedNodeIds[1] || optimizedNodeIds[0];
                  computeAndApplyRoute('main_entrance', target);
                  showToast('AI optimized sequence applied to 3D navigation route!', 'success');
                }
              }}
            />
          </div>
        )}

        {/* Tab 5: Admin Operations Dashboard */}
        {activeTab === 'admin' && (
          <div className="animate-in fade-in duration-200">
            <AdminDashboard
              currentPatient={patient}
              navigationStatus={navigationState.status}
              navigationState={navigationState}
              journeySteps={journeySteps}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1e293b] bg-[#05070a]/90 backdrop-blur-md py-4 px-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Smart QR Hospital Navigation System • College AIML Prototype</span>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsPositioningModalOpen(true)}
              className="text-cyan-400 hover:text-cyan-300 font-medium transition-colors hover:underline"
            >
              How Real Positioning Works
            </button>
            <button
              onClick={handleResetDemo}
              className="text-slate-400 hover:text-rose-400 font-medium transition-colors"
            >
              Reset Demo
            </button>
          </div>
        </div>
      </footer>

      {/* Real Camera & Simulated QR Scanner Modal */}
      <QRScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        onScanSuccess={handleQRScanSuccess}
      />

      {/* Real-World Positioning Explanation Modal (Requirement 21) */}
      <IndoorPositioningModal
        isOpen={isPositioningModalOpen}
        onClose={() => setIsPositioningModalOpen(false)}
      />
    </div>
  );
}
