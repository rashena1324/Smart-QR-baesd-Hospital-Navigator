import React, { useState, useMemo } from 'react';
import {
  Users,
  Activity,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Flame,
  ShieldCheck,
  TrendingUp,
  MapPin,
  RefreshCw,
  Download,
  FileJson,
  Copy,
  Check,
  FileCode,
  Route,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Navigation,
  Compass,
} from 'lucide-react';
import { AdminSession, Patient, NavigationStatus, NavigationState, JourneyStep, HospitalNode } from '../types';
import { HOSPITAL_NODES } from '../data/hospitalLayout';
import { calculateShortestPath } from '../utils/pathfinding';

interface AdminDashboardProps {
  currentPatient: Patient | null;
  navigationStatus: NavigationStatus;
  navigationState?: NavigationState;
  journeySteps?: JourneyStep[];
}

const SAMPLE_SESSIONS: AdminSession[] = [
  {
    id: 'NAV-9041',
    patientName: 'Digital Patient #104',
    currentLocationName: 'South Concourse Midpoint',
    destinationName: 'Radiology & X-Ray Center',
    status: 'navigating',
    progressPercent: 45,
    startTime: '10:14 AM',
  },
  {
    id: 'NAV-9038',
    patientName: 'Digital Patient #089',
    currentLocationName: 'Central Spine Junction',
    destinationName: 'Diagnostic Pathology Lab',
    status: 'navigating',
    progressPercent: 78,
    startTime: '10:08 AM',
  },
  {
    id: 'NAV-9029',
    patientName: 'Urgent Care Patient #012',
    currentLocationName: 'Emergency & Trauma Bay',
    destinationName: 'Emergency & Trauma Bay',
    status: 'arrived',
    progressPercent: 100,
    startTime: '09:55 AM',
  },
  {
    id: 'NAV-9022',
    patientName: 'OPD Check-In #055',
    currentLocationName: 'West Rotunda Junction',
    destinationName: 'Outpatient Consultation (OPD)',
    status: 'arrived',
    progressPercent: 100,
    startTime: '09:42 AM',
  },
  {
    id: 'NAV-9015',
    patientName: 'Cardiac Patient #031',
    currentLocationName: 'North-East Corridor',
    destinationName: 'Cardiology & Specialty Clinic',
    status: 'wrong_direction',
    progressPercent: 30,
    startTime: '10:20 AM',
  },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentPatient,
  navigationStatus,
  navigationState,
  journeySteps,
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const [selectedOrigin, setSelectedOrigin] = useState<string>(
    navigationState?.currentNodeId || 'main_entrance'
  );
  const [selectedDestination, setSelectedDestination] = useState<string>(
    navigationState?.targetNodeId || 'xray'
  );
  const [isJsonExpanded, setIsJsonExpanded] = useState(false);
  const [viewMode, setViewMode] = useState<'coordinates_table' | 'json_viewer'>('coordinates_table');

  // Compute Path for analysis
  const computedRoute = useMemo(() => {
    return calculateShortestPath(selectedOrigin, selectedDestination);
  }, [selectedOrigin, selectedDestination]);

  // Generate comprehensive JSON payload
  const exportPayload = useMemo(() => {
    const originNode = HOSPITAL_NODES.find((n) => n.id === selectedOrigin) || HOSPITAL_NODES[0];
    const destinationNode = HOSPITAL_NODES.find((n) => n.id === selectedDestination) || HOSPITAL_NODES[4];

    const coordinatesList = (computedRoute?.coordinates || []).map((coord, idx) => {
      const nodeId = computedRoute?.nodeIds[idx];
      const node = nodeId ? HOSPITAL_NODES.find((n) => n.id === nodeId) : null;
      return {
        stepIndex: idx,
        nodeId: nodeId || null,
        nodeCode: node?.code || null,
        nodeName: node?.name || `Waypoint ${idx + 1}`,
        type: node?.type || 'waypoint',
        coordinates: {
          x: coord.x,
          y: 0, // Ground floor elevation
          z: coord.z,
        },
        isGroundTruthQRCheckpoint: node?.isQRCheckpoint || false,
        department: node?.department || 'Corridor',
      };
    });

    const qrCheckpointsList = HOSPITAL_NODES.filter((n) => n.isQRCheckpoint).map((n) => ({
      id: n.id,
      code: n.code,
      name: n.name,
      label: n.label,
      coordinates: { x: n.x, y: 0, z: n.z },
      role:
        n.id === 'main_entrance'
          ? 'Starting-location confirmation'
          : n.id === 'hub_central'
          ? 'Optional location recalibration'
          : n.id === 'laboratory'
          ? 'Destination / Reach confirmation'
          : n.id === 'emergency'
          ? 'Emergency location'
          : 'Ground-truth anchor',
    }));

    return {
      $schema: 'https://smart-qr-hospital.ai/schemas/pathfinding-v2.json',
      metadata: {
        systemName: 'Smart QR Hospital Navigation System',
        version: '2.4.0',
        prototypeScope: 'College AIML Presentation & Post-Analysis',
        exportedAt: new Date().toISOString(),
        coordinateSystem: {
          reference: '3D/2D Cartesian Hospital Ground Blueprint',
          units: 'meters (1 unit = 1 meter)',
          originPoint: 'Central Concourse Hub (X=0, Y=0, Z=0)',
          axisOrientation: {
            x: 'West (-X) to East (+X)',
            y: 'Vertical Elevation (Y=0 Ground Floor)',
            z: 'North (-Z) to South (+Z)',
          },
        },
        positioningArchitecture: {
          description:
            'QR checkpoints are used only to confirm known locations. Continuous movement is simulated for this prototype.',
          groundTruthCheckpointsCount: qrCheckpointsList.length,
          kinematicEngine: 'Browser-side linear & hermite path interpolation (1.2 - 2.2 m/s)',
        },
      },
      patientTelemetry: currentPatient
        ? {
            id: currentPatient.id,
            name: currentPatient.name,
            age: currentPatient.age,
            gender: currentPatient.gender,
            department: currentPatient.department,
            assignedDestination: currentPatient.destinationNodeId,
            requiredServices: currentPatient.requiredServices,
            registrationTime: currentPatient.registrationTime,
          }
        : null,
      activeNavigationState: navigationState
        ? {
            status: navigationState.status,
            currentPosition: {
              x: Number(navigationState.currentPosition.x.toFixed(2)),
              y: 0,
              z: Number(navigationState.currentPosition.z.toFixed(2)),
            },
            currentNodeId: navigationState.currentNodeId,
            targetNodeId: navigationState.targetNodeId,
            isAutoWalking: navigationState.isAutoWalking,
            isEmergency: navigationState.isEmergency,
            lastScannedCheckpoint: navigationState.lastScannedCheckpoint,
            distanceRemainingMeters: navigationState.distanceRemainingMeters,
            estimatedTimeSeconds: navigationState.estimatedTimeSeconds,
          }
        : null,
      pathfindingSummary: {
        origin: {
          id: originNode.id,
          code: originNode.code,
          name: originNode.name,
          department: originNode.department,
          coordinates: { x: originNode.x, y: 0, z: originNode.z },
        },
        destination: {
          id: destinationNode.id,
          code: destinationNode.code,
          name: destinationNode.name,
          department: destinationNode.department,
          coordinates: { x: destinationNode.x, y: 0, z: destinationNode.z },
        },
        algorithm: 'Dijkstra / A* Shortest Path with Corridor Adjacency',
        totalDistanceMeters: computedRoute?.totalDistanceMeters ?? 0,
        estimatedTransitSeconds: computedRoute?.estimatedSeconds ?? 0,
        totalWaypoints: coordinatesList.length,
      },
      pathfindingCoordinates: coordinatesList,
      turnByTurnInstructions: computedRoute?.instructions ?? [],
      groundTruthQRAnchors: qrCheckpointsList,
      fullHospitalTopologyNodes: HOSPITAL_NODES.map((n) => ({
        id: n.id,
        code: n.code,
        name: n.name,
        type: n.type,
        department: n.department,
        coordinates: { x: n.x, y: 0, z: n.z },
        isQRCheckpoint: n.isQRCheckpoint,
      })),
    };
  }, [selectedOrigin, selectedDestination, computedRoute, currentPatient, navigationState]);

  // Handle Download JSON
  const handleDownloadJSON = () => {
    const jsonString = JSON.stringify(exportPayload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    link.href = url;
    link.download = `hospital_pathfinding_coordinates_${selectedOrigin}_to_${selectedDestination}_${timestamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Handle Copy to Clipboard
  const handleCopyJSON = async () => {
    try {
      const jsonString = JSON.stringify(exportPayload, null, 2);
      await navigator.clipboard.writeText(jsonString);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.4)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">Hospital Administration & Operations Center</h2>
            <p className="text-xs text-slate-400 mt-0.5 font-medium">
              Real-time patient throughput, corridor telemetry, and indoor navigation session monitoring
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 text-xs font-semibold shadow-[0_0_12px_rgba(16,185,129,0.2)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            <span>Telemetry Server Online</span>
          </span>
        </div>
      </div>

      {/* NEW FEATURE: Pathfinding Coordinates JSON Export Card */}
      <div className="rounded-2xl border border-cyan-500/40 bg-[#0a0f17]/95 backdrop-blur-xl p-5 sm:p-6 shadow-[0_0_30px_rgba(6,182,212,0.15)] space-y-5">
        {/* Top Header of Export Section */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/40 text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.25)]">
              <FileJson className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  Pathfinding Vector Coordinates & Telemetry Export
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono font-bold border border-cyan-500/30">
                  JSON Engine
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 font-medium">
                Export real-time Dijkstra vector coordinates, waypoint matrices, and spatial metadata as a downloadable file for post-presentation academic analysis.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              id="btn-copy-pathfinding-json"
              onClick={handleCopyJSON}
              className="px-3.5 py-2 rounded-xl bg-[#030508]/90 hover:bg-[#0e1626] border border-[#1e293b] hover:border-cyan-500/50 text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
              title="Copy JSON to clipboard"
            >
              {isCopied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-cyan-400" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>

            <button
              id="btn-download-pathfinding-json"
              onClick={handleDownloadJSON}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(6,182,212,0.35)] border border-cyan-400/40"
              title="Download full JSON dataset"
            >
              <Download className="w-4 h-4" />
              <span>Download Pathfinding JSON (.json)</span>
            </button>
          </div>
        </div>

        {/* Route Selector & Telemetry Summary Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-1">
          {/* Origin Selection */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span>Origin Node</span>
            </label>
            <select
              value={selectedOrigin}
              onChange={(e) => setSelectedOrigin(e.target.value)}
              className="w-full bg-[#030508] border border-[#1e293b] rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500/70"
            >
              {HOSPITAL_NODES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name} ({n.code}) {n.isQRCheckpoint ? '★ QR Checkpoint' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Destination Selection */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-emerald-400" />
              <span>Destination Node</span>
            </label>
            <select
              value={selectedDestination}
              onChange={(e) => setSelectedDestination(e.target.value)}
              className="w-full bg-[#030508] border border-[#1e293b] rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500/70"
            >
              {HOSPITAL_NODES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name} ({n.code}) {n.isQRCheckpoint ? '★ QR Checkpoint' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Telemetry Metrics */}
          <div className="p-3 rounded-xl bg-[#030508]/80 border border-[#1e293b] flex flex-col justify-center">
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Total Path Distance</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-black text-cyan-400">{computedRoute?.totalDistanceMeters ?? 0}</span>
              <span className="text-xs text-slate-400 font-semibold">meters ({computedRoute?.coordinates.length ?? 0} waypoints)</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#030508]/80 border border-[#1e293b] flex flex-col justify-center">
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Estimated Transit</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-black text-emerald-400">{computedRoute?.estimatedSeconds ?? 0}s</span>
              <span className="text-xs text-slate-400 font-semibold">(@ 1.2 m/s indoor speed)</span>
            </div>
          </div>
        </div>

        {/* View Mode Switcher: Coordinates Table vs Formatted JSON Inspector */}
        <div className="pt-2">
          <div className="flex items-center justify-between pb-2 border-b border-[#1e293b]">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode('coordinates_table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  viewMode === 'coordinates_table'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#030508]'
                }`}
              >
                <Route className="w-3.5 h-3.5" />
                <span>Waypoint Coordinates Table ({exportPayload.pathfindingCoordinates.length})</span>
              </button>

              <button
                onClick={() => setViewMode('json_viewer')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  viewMode === 'json_viewer'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#030508]'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>JSON Payload Preview</span>
              </button>
            </div>

            <div className="text-[11px] text-slate-400 font-mono hidden sm:block">
              Units: 1.0 = 1.0 Meter (1:1 Ground Blueprint Scale)
            </div>
          </div>

          {/* Tab 1: Waypoint Coordinates Table */}
          {viewMode === 'coordinates_table' && (
            <div className="mt-3 overflow-x-auto rounded-xl border border-[#1e293b] bg-[#030508]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1e293b] text-slate-400 font-semibold bg-[#070b12]">
                    <th className="py-2.5 px-3 w-16">Index</th>
                    <th className="py-2.5 px-3">Waypoint / Node Name</th>
                    <th className="py-2.5 px-3">Node Code</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3 font-mono text-cyan-300">X (East/West)</th>
                    <th className="py-2.5 px-3 font-mono text-slate-400">Y (Elev)</th>
                    <th className="py-2.5 px-3 font-mono text-emerald-300">Z (North/South)</th>
                    <th className="py-2.5 px-3">QR Ground-Truth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/60">
                  {exportPayload.pathfindingCoordinates.map((wp) => (
                    <tr key={wp.stepIndex} className="hover:bg-[#0e1626]/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono text-slate-400">#{wp.stepIndex}</td>
                      <td className="py-2.5 px-3 font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.8)]" />
                        <span>{wp.nodeName}</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">{wp.nodeCode || 'COR-00'}</td>
                      <td className="py-2.5 px-3 text-slate-400 capitalize">{wp.type}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-cyan-400">
                        {wp.coordinates.x > 0 ? `+${wp.coordinates.x}m` : `${wp.coordinates.x}m`}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-400">0.0m</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-emerald-400">
                        {wp.coordinates.z > 0 ? `+${wp.coordinates.z}m` : `${wp.coordinates.z}m`}
                      </td>
                      <td className="py-2.5 px-3">
                        {wp.isGroundTruthQRCheckpoint ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]">
                            ★ Checkpoint
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-medium">Interpolated Waypoint</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 2: JSON Viewer */}
          {viewMode === 'json_viewer' && (
            <div className="mt-3 relative rounded-xl border border-[#1e293b] bg-[#030508] p-4 font-mono text-xs text-cyan-300 max-h-96 overflow-y-auto shadow-inner">
              <pre className="whitespace-pre-wrap leading-relaxed">
                {JSON.stringify(exportPayload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Top 4 Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Registered Today</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">128</p>
          <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3" /> +14% vs yesterday
          </span>
        </div>

        <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Active 3D Navigations</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">14</p>
          <span className="text-[10px] text-cyan-400 font-semibold mt-1 block">
            Average speed: 1.2 m/s
          </span>
        </div>

        <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Completed Journeys</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">112</p>
          <span className="text-[10px] text-emerald-400 font-semibold mt-1 block">
            98.4% wayfinding success
          </span>
        </div>

        <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Avg. Transit Time</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">3.4 min</p>
          <span className="text-[10px] text-amber-300 font-semibold mt-1 block">
            -42s saved by smart QR
          </span>
        </div>
      </div>

      {/* Active Navigation Sessions Table */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-5 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]">
          <h3 className="text-sm font-black text-white uppercase tracking-wider">
            Live Indoor Navigation Sessions
          </h3>
          <span className="text-xs text-slate-400 font-mono">Auto-refreshing (5s cadence)</span>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e293b] text-slate-400 font-semibold">
                <th className="py-2.5 px-3">Session ID</th>
                <th className="py-2.5 px-3">Patient Name</th>
                <th className="py-2.5 px-3">Current Location</th>
                <th className="py-2.5 px-3">Destination</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Route Progress</th>
                <th className="py-2.5 px-3">Check-in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b]/60">
              {SAMPLE_SESSIONS.map((s) => (
                <tr key={s.id} className="hover:bg-[#0e1626]/80 transition-colors">
                  <td className="py-3 px-3 font-mono text-cyan-400 font-semibold">{s.id}</td>
                  <td className="py-3 px-3 font-semibold text-white">{s.patientName}</td>
                  <td className="py-3 px-3 text-slate-300">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>{s.currentLocationName}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-emerald-300 font-medium">{s.destinationName}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === 'arrived'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                          : s.status === 'wrong_direction'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-[0_0_8px_rgba(244,63,94,0.2)]'
                          : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                      }`}
                    >
                      {s.status === 'wrong_direction' ? 'Wrong Dir' : s.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 w-36">
                    <div className="flex items-center gap-2">
                      <div className="w-full bg-[#030508] rounded-full h-1.5 overflow-hidden border border-[#1e293b]">
                        <div
                          className="bg-gradient-to-r from-cyan-500 to-emerald-400 h-full rounded-full shadow-[0_0_8px_rgba(6,182,212,0.5)]"
                          style={{ width: `${s.progressPercent}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {s.progressPercent}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-400 font-mono text-[11px]">{s.startTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

