import React from 'react';
import {
  AlertTriangle,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  ArrowUpRight,
  RotateCcw,
  CheckCircle2,
  Clock,
  Footprints,
  MapPin,
  QrCode,
  ShieldAlert,
  Flame,
  Check,
  RefreshCw,
} from 'lucide-react';
import { NavigationState } from '../types';
import { findHospitalNode } from '../data/hospitalLayout';

interface NavigationHUDProps {
  navigationState: NavigationState;
  onOpenQRScanner: () => void;
  onRecalculate: () => void;
  onReturnToRoute: () => void;
}

export const NavigationHUD: React.FC<NavigationHUDProps> = ({
  navigationState,
  onOpenQRScanner,
  onRecalculate,
  onReturnToRoute,
}) => {
  const destNode = findHospitalNode(navigationState.targetNodeId);
  const isWrongDirection = navigationState.status === 'wrong_direction';
  const isArrived = navigationState.status === 'arrived';
  const isEmergency = navigationState.isEmergency;

  // Turn Direction Icon
  const renderTurnIcon = () => {
    switch (navigationState.turnDirection) {
      case 'left':
        return <ArrowLeft className="w-7 h-7 text-cyan-400" />;
      case 'right':
        return <ArrowRight className="w-7 h-7 text-cyan-400" />;
      case 'slight_left':
        return <ArrowUpLeft className="w-7 h-7 text-cyan-400" />;
      case 'slight_right':
        return <ArrowUpRight className="w-7 h-7 text-cyan-400" />;
      case 'u_turn':
        return <RotateCcw className="w-7 h-7 text-amber-400" />;
      case 'arrive':
        return <CheckCircle2 className="w-7 h-7 text-emerald-400" />;
      default:
        return <ArrowUp className="w-7 h-7 text-cyan-400" />;
    }
  };

  // Progress Calculation
  const progressPercent =
    navigationState.pathCoordinates.length > 0
      ? Math.min(
          100,
          Math.round(
            (navigationState.currentWaypointIndex / Math.max(1, navigationState.pathCoordinates.length - 1)) *
              100
          )
        )
      : 0;

  return (
    <div className="flex flex-col gap-3">
      {/* 1. CRITICAL WRONG-DIRECTION WARNING BANNER (Requirement 9) */}
      {isWrongDirection && (
        <div className="p-4 rounded-2xl bg-rose-950/90 border-2 border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.4)] animate-bounce">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-rose-600 text-white animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.5)]">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-white tracking-wide uppercase">
                  ⚠️ WRONG DIRECTION DETECTED
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500 text-white shadow-sm">
                  Off Route
                </span>
              </div>
              <p className="text-xs text-rose-200 mt-1 font-medium">
                {navigationState.wrongDirectionAlert.message ||
                  'You are moving away from the recommended hospital route.'}
              </p>
              {navigationState.wrongDirectionAlert.recommendedHeading && (
                <p className="text-xs text-amber-300 font-semibold mt-1">
                  👉 Recommended Action: {navigationState.wrongDirectionAlert.recommendedHeading}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  id="btn-hud-recalculate"
                  onClick={onRecalculate}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Recalculate Route from Here</span>
                </button>
                <button
                  id="btn-hud-return"
                  onClick={onReturnToRoute}
                  className="px-3 py-1.5 rounded-lg bg-[#0e1626] hover:bg-[#142036] text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-[#1e293b]"
                >
                  <span>Return to Corridor</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. BACK ON ROUTE SUCCESS BANNER */}
      {!isWrongDirection && navigationState.status === 'navigating' && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center justify-between shadow-[0_0_15px_rgba(16,185,129,0.15)]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>✅ On Recommended Walkway • Indoor Route Active</span>
          </div>
          <span className="text-[10px] text-emerald-400 font-mono font-medium">Dijkstra Shortest Path</span>
        </div>
      )}

      {/* 3. ARRIVAL BANNER */}
      {isArrived && (
        <div className="p-4 rounded-2xl bg-emerald-950/90 border-2 border-emerald-500 text-emerald-100 shadow-[0_0_25px_rgba(16,185,129,0.3)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-md">
              <Check className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Destination Reached!</h3>
              <p className="text-xs text-emerald-300">
                You have successfully arrived at {destNode?.name || 'your department'}.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenQRScanner}
            className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Scan Next Checkpoint</span>
          </button>
        </div>
      )}

      {/* 4. MAIN TURN-BY-TURN HUD CARD */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
        <div className="flex items-start gap-4">
          {/* Directional Turn Icon Badge */}
          <div className="p-3 rounded-2xl bg-[#030508] border border-cyan-500/30 flex items-center justify-center flex-shrink-0 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            {renderTurnIcon()}
          </div>

          {/* Turn Description & Target Department */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-cyan-400 tracking-wider uppercase">
                Next Instruction
              </span>
              {isEmergency && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-red-600 text-white font-bold animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]">
                  Emergency Priority
                </span>
              )}
            </div>

            <h2 className="text-base sm:text-lg font-black text-white mt-0.5 leading-snug truncate">
              {navigationState.nextInstruction || 'Proceed along marked hospital corridor'}
            </h2>

            <div className="mt-2 flex items-center gap-2 text-xs text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span className="font-semibold text-slate-300">Target:</span>
              <span className="text-emerald-300 font-medium truncate">
                {destNode?.name || 'Selected Destination'} ({destNode?.code || 'DEST'})
              </span>
            </div>
          </div>
        </div>

        {/* Distance & Time Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-4 pt-3.5 border-t border-[#1e293b]">
          <div className="bg-[#030508]/80 p-2.5 rounded-xl border border-[#1e293b]">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Footprints className="w-3.5 h-3.5 text-cyan-400" />
              <span>Distance Left</span>
            </div>
            <p className="text-base font-black text-white mt-0.5">
              {navigationState.distanceRemainingMeters}{' '}
              <span className="text-xs font-normal text-slate-400">meters</span>
            </p>
          </div>

          <div className="bg-[#030508]/80 p-2.5 rounded-xl border border-[#1e293b]">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Est. Walk Time</span>
            </div>
            <p className="text-base font-black text-white mt-0.5">
              {Math.ceil(navigationState.estimatedTimeSeconds / 60)}{' '}
              <span className="text-xs font-normal text-slate-400">
                min ({navigationState.estimatedTimeSeconds}s)
              </span>
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-[#030508]/80 p-2.5 rounded-xl border border-[#1e293b] flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <QrCode className="w-3.5 h-3.5 text-cyan-400" />
                <span>Last QR Checkpoint</span>
              </div>
              <p className="text-xs font-bold text-cyan-300 mt-0.5 truncate">
                {navigationState.lastScannedCheckpoint
                  ? findHospitalNode(navigationState.lastScannedCheckpoint)?.label || 'Verified'
                  : 'Main Entrance'}
              </p>
            </div>
            <button
              id="btn-hud-scan-qr"
              onClick={onOpenQRScanner}
              className="p-2 rounded-lg bg-cyan-500/10 hover:bg-cyan-500 text-cyan-300 hover:text-black transition-all border border-cyan-500/30"
              title="Scan nearby QR Checkpoint"
            >
              <QrCode className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Journey Progress Bar */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 mb-1">
            <span>ROUTE COMPLETION</span>
            <span className="text-cyan-400 font-mono font-bold">{progressPercent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#030508] overflow-hidden border border-[#1e293b]">
            <div
              className={`h-full transition-all duration-300 ${
                isWrongDirection
                  ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.6)]'
                  : isEmergency
                  ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.6)]'
                  : 'bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 shadow-[0_0_10px_rgba(6,182,212,0.5)]'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
