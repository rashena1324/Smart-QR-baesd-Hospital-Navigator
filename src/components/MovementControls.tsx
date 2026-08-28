import React from 'react';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  AlertTriangle,
  Flame,
  RotateCcw,
  FastForward,
  Navigation,
  Compass,
} from 'lucide-react';
import { NavigationState } from '../types';

interface MovementControlsProps {
  navigationState: NavigationState;
  onMove: (direction: 'forward' | 'backward' | 'left' | 'right') => void;
  onToggleAutoWalk: () => void;
  onStartNavigation: () => void;
  onStopNavigation: () => void;
  onTriggerWrongDirectionTest: () => void;
  onRecalculateRoute: () => void;
  onActivateEmergency: () => void;
  onResetDemo: () => void;
  onChangeSpeed: (speed: number) => void;
}

export const MovementControls: React.FC<MovementControlsProps> = ({
  navigationState,
  onMove,
  onToggleAutoWalk,
  onStartNavigation,
  onStopNavigation,
  onTriggerWrongDirectionTest,
  onRecalculateRoute,
  onActivateEmergency,
  onResetDemo,
  onChangeSpeed,
}) => {
  const isNavigating = navigationState.status === 'navigating' || navigationState.status === 'wrong_direction';

  return (
    <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.4)] flex flex-col gap-4">
      {/* Title & Emergency Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Movement Simulation
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">Indoor kinematic navigation controls</p>
          </div>
        </div>

        {/* High-Visibility Emergency Mode Button */}
        <button
          id="btn-emergency-mode"
          onClick={onActivateEmergency}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-lg ${
            navigationState.isEmergency
              ? 'bg-red-600 text-white animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.6)]'
              : 'bg-red-950/80 hover:bg-red-600 text-red-300 hover:text-white border border-red-800/80 hover:border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.2)]'
          }`}
        >
          <Flame className="w-4 h-4 text-red-400 group-hover:text-white" />
          <span>{navigationState.isEmergency ? 'EMERGENCY ACTIVE' : '🚨 EMERGENCY'}</span>
        </button>
      </div>

      {/* Primary Auto-Walk & Navigation State Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          id="btn-toggle-autowalk"
          onClick={onToggleAutoWalk}
          disabled={!navigationState.pathCoordinates.length}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all ${
            navigationState.isAutoWalking
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
              : 'bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)] disabled:opacity-50 disabled:pointer-events-none border border-cyan-400/30'
          }`}
        >
          {navigationState.isAutoWalking ? (
            <>
              <Pause className="w-4 h-4" />
              <span>Pause Auto-Walk</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>Auto Walk Route</span>
            </>
          )}
        </button>

        <button
          id="btn-test-wrong-direction"
          onClick={onTriggerWrongDirectionTest}
          disabled={!navigationState.pathCoordinates.length}
          className="py-2.5 px-3 rounded-xl text-xs font-bold bg-rose-950/70 hover:bg-rose-900/90 text-rose-200 border border-rose-800/60 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:pointer-events-none shadow-[0_0_12px_rgba(244,63,94,0.15)]"
          title="Intentionally veer off the recommended path to demonstrate AI wrong-direction detection"
        >
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          <span>Test Wrong Direction</span>
        </button>
      </div>

      {/* Manual D-Pad Directional Controls */}
      <div className="flex flex-col items-center bg-[#030508]/80 p-3 rounded-xl border border-[#1e293b]">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
          Manual Directional Steer
        </span>

        <div className="grid grid-cols-3 gap-1.5 w-full max-w-[190px]">
          <div />
          <button
            id="btn-move-forward"
            onClick={() => onMove('forward')}
            className="p-2.5 bg-[#0e1626] hover:bg-[#15233c] active:bg-cyan-500 active:text-black text-slate-200 hover:text-white rounded-xl flex items-center justify-center border border-[#1e293b] active:scale-95 transition-all shadow"
            title="Move North / Forward"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div />

          <button
            id="btn-move-left"
            onClick={() => onMove('left')}
            className="p-2.5 bg-[#0e1626] hover:bg-[#15233c] active:bg-cyan-500 active:text-black text-slate-200 hover:text-white rounded-xl flex items-center justify-center border border-[#1e293b] active:scale-95 transition-all shadow"
            title="Move West / Left"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            id="btn-recalculate-route"
            onClick={onRecalculateRoute}
            className="p-2 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 rounded-xl flex flex-col items-center justify-center border border-indigo-800/60 text-[9px] font-bold active:scale-95 transition-all shadow"
            title="Recalculate path from current spot"
          >
            <Navigation className="w-3.5 h-3.5 text-indigo-400 mb-0.5" />
            <span>Reroute</span>
          </button>

          <button
            id="btn-move-right"
            onClick={() => onMove('right')}
            className="p-2.5 bg-[#0e1626] hover:bg-[#15233c] active:bg-cyan-500 active:text-black text-slate-200 hover:text-white rounded-xl flex items-center justify-center border border-[#1e293b] active:scale-95 transition-all shadow"
            title="Move East / Right"
          >
            <ArrowRight className="w-5 h-5" />
          </button>

          <div />
          <button
            id="btn-move-backward"
            onClick={() => onMove('backward')}
            className="p-2.5 bg-[#0e1626] hover:bg-[#15233c] active:bg-cyan-500 active:text-black text-slate-200 hover:text-white rounded-xl flex items-center justify-center border border-[#1e293b] active:scale-95 transition-all shadow"
            title="Move South / Backward"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <div />
        </div>
      </div>

      {/* Speed Selector and Demo Reset */}
      <div className="flex items-center justify-between pt-1 border-t border-[#1e293b]">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-slate-400 font-medium">Speed:</span>
          {[1, 2, 3].map((spd) => (
            <button
              key={spd}
              onClick={() => onChangeSpeed(spd)}
              className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-colors ${
                navigationState.walkSpeed === spd * 1.5
                  ? 'bg-cyan-500 text-slate-950 font-black shadow-[0_0_10px_rgba(6,182,212,0.4)]'
                  : 'bg-[#0e1626] text-slate-400 hover:text-white border border-[#1e293b]'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        <button
          id="btn-reset-demo-main"
          onClick={onResetDemo}
          className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-400 transition-colors p-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo</span>
        </button>
      </div>
    </div>
  );
};
