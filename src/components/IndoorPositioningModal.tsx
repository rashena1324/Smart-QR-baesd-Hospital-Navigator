import React from 'react';
import {
  Radio,
  Wifi,
  Smartphone,
  Sparkles,
  QrCode,
  ShieldCheck,
  X,
  Compass,
  Layers,
  Cpu,
} from 'lucide-react';

interface IndoorPositioningModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IndoorPositioningModal: React.FC<IndoorPositioningModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05070a]/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0a0f17] border border-[#1e293b] shadow-[0_20px_60px_rgba(0,0,0,0.8)] p-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#1e293b]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                How Real-World Indoor Positioning Works in Hospitals
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                Technical overview of IPS (Indoor Positioning Systems) vs. QR Ground-Truth Anchor
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-[#0e1626] rounded-lg transition-colors border border-transparent hover:border-[#1e293b]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Body */}
        <div className="mt-5 space-y-5 text-xs text-slate-300">
          {/* Section 1: Prototype Simulation Disclaimer */}
          <div className="p-4 rounded-xl bg-cyan-950/30 border border-cyan-500/40 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
            <h4 className="text-sm font-bold text-cyan-300 flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>College AIML Prototype Scope</span>
            </h4>
            <p className="leading-relaxed font-medium">
              In this web prototype, QR checkpoints provide instant <strong>absolute ground-truth localization</strong> (updating the 3D position marker). Continuous walking movement between checkpoints is smoothly <strong>simulated in the browser kinematic engine</strong> to demonstrate real-time Dijkstra routing and wrong-direction heuristics without requiring proprietary hospital beacon hardware.
            </p>
          </div>

          {/* Section 2: Real-World Hardware Technologies */}
          <h4 className="text-sm font-black text-white uppercase tracking-wider pt-2">
            Production Hospital Indoor Positioning Technologies
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* BLE Beacons */}
            <div className="p-3.5 rounded-xl bg-[#030508]/80 border border-[#1e293b]">
              <div className="flex items-center gap-2 text-cyan-400 font-bold mb-1.5">
                <Radio className="w-4 h-4" />
                <span>1. BLE Beacons (Bluetooth 5.1/5.2)</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal font-medium">
                Battery-operated ceiling beacons broadcasting periodic RSSI and Angle of Arrival (AoA) signals. Triangulated by smartphones to provide 1–2 meter room-level accuracy.
              </p>
            </div>

            {/* UWB */}
            <div className="p-3.5 rounded-xl bg-[#030508]/80 border border-[#1e293b]">
              <div className="flex items-center gap-2 text-emerald-400 font-bold mb-1.5">
                <Compass className="w-4 h-4" />
                <span>2. Ultra-Wideband (UWB)</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal font-medium">
                Uses Time-of-Flight (ToF) RF pulses across wide frequency channels. Delivers centimeter-precision (10–30 cm) tracking ideal for high-acuity ICUs and surgical asset tracking.
              </p>
            </div>

            {/* Wi-Fi RTT */}
            <div className="p-3.5 rounded-xl bg-[#030508]/80 border border-[#1e293b]">
              <div className="flex items-center gap-2 text-blue-400 font-bold mb-1.5">
                <Wifi className="w-4 h-4" />
                <span>3. Wi-Fi RTT / FTM (802.11mc)</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal font-medium">
                Fine Timing Measurement protocols calculated directly against enterprise hospital Wi-Fi 6 access points without installing separate physical beacon hardware.
              </p>
            </div>

            {/* Smartphone IMU Fusion */}
            <div className="p-3.5 rounded-xl bg-[#030508]/80 border border-[#1e293b]">
              <div className="flex items-center gap-2 text-purple-400 font-bold mb-1.5">
                <Smartphone className="w-4 h-4" />
                <span>4. Smartphone Sensor Fusion (IMU)</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal font-medium">
                Pedestrian Dead Reckoning (PDR) combining built-in 3-axis accelerometers (step detection), gyroscopes (heading changes), and magnetometers with Kalman filter smoothing.
              </p>
            </div>
          </div>

          {/* Section 3: Why QR Checkpoints are Crucial */}
          <div className="p-4 rounded-xl bg-[#030508]/80 border border-[#1e293b]">
            <h4 className="text-xs font-bold text-white flex items-center gap-2 mb-1.5">
              <QrCode className="w-4 h-4 text-cyan-400" />
              <span>The Role of QR Codes: Ground-Truth Zero-Drift Calibration</span>
            </h4>
            <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
              Smartphone dead reckoning inevitably suffers from sensor drift over time. Strategically placed optical QR checkpoints at hospital corridor entrances, department counters, and elevators act as zero-error anchor points, instantly recalibrating the internal position filter to 100% certainty.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="mt-6 pt-4 border-t border-[#1e293b] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white font-bold text-xs shadow-[0_0_15px_rgba(6,182,212,0.35)] transition-all border border-cyan-400/30"
          >
            Close & Return to 3D Map
          </button>
        </div>
      </div>
    </div>
  );
};
