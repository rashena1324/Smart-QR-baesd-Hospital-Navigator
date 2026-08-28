import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QR_CHECKPOINTS } from '../data/hospitalLayout';
import {
  QrCode,
  Zap,
  Camera,
  Copy,
  Check,
  Printer,
  Sparkles,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Info,
  Layers,
  Building2,
  SlidersHorizontal,
} from 'lucide-react';

interface QRManagementViewProps {
  onSimulateScan: (nodeId: string) => void;
  onOpenLiveScanner: () => void;
}

// Exactly the four mandatory anchor checkpoints
const MANDATORY_FOUR_ORDER = ['main_entrance', 'hub_central', 'laboratory', 'emergency'];

export const QRManagementView: React.FC<QRManagementViewProps> = ({
  onSimulateScan,
  onOpenLiveScanner,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Filter to keep only the 4 specified checkpoints in strict order
  const checkpoints = MANDATORY_FOUR_ORDER.map((id) => {
    return (
      QR_CHECKPOINTS.find((c) => c.id === id) || {
        id,
        name:
          id === 'main_entrance'
            ? 'Main Entrance'
            : id === 'hub_central'
            ? 'Central Junction'
            : id === 'laboratory'
            ? 'Diagnostic Pathology Laboratory'
            : 'Emergency & Trauma Bay',
        code:
          id === 'main_entrance'
            ? 'ENT-01'
            : id === 'hub_central'
            ? 'CJ-01'
            : id === 'laboratory'
            ? 'LAB-01'
            : 'EMG-01',
        department:
          id === 'main_entrance'
            ? 'General'
            : id === 'hub_central'
            ? 'General'
            : id === 'laboratory'
            ? 'Pathology'
            : 'Emergency',
        x: id === 'main_entrance' ? 0 : id === 'hub_central' ? 0 : id === 'laboratory' ? 0 : -28,
        z: id === 'main_entrance' ? 22 : id === 'hub_central' ? 0 : id === 'laboratory' ? -16 : 0,
        label: id,
        description:
          id === 'main_entrance'
            ? 'Primary hospital entrance & initial location calibration'
            : id === 'hub_central'
            ? 'Central concourse hub for optional waypoint verification'
            : id === 'laboratory'
            ? 'Diagnostic Pathology & phlebotomy sample lab'
            : 'Emergency resuscitation & trauma bay',
        isQRCheckpoint: true,
        qrData: `?location=${id}`,
      }
    );
  });

  const handleCopy = (qrData: string, id: string) => {
    navigator.clipboard.writeText(qrData);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Banner */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.4)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <SlidersHorizontal className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-white">Admin & Prototype QR Management</h2>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 font-mono font-bold border border-cyan-500/30">
                4 Fixed Anchors
              </span>
            </div>
            <p className="text-xs text-cyan-300 mt-1 font-semibold">
              Manage optional QR checkpoints used to confirm known hospital locations.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenLiveScanner}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white text-xs font-bold shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center gap-1.5 transition-all border border-cyan-400/30"
          >
            <Camera className="w-4 h-4" />
            <span>Open Camera Scanner</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-[#0e1626] hover:bg-[#15233c] text-slate-200 text-xs font-semibold border border-[#1e293b] flex items-center gap-1.5 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Print Badges</span>
          </button>
        </div>
      </div>

      {/* 2. Core Operational Explanation Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-teal-950/20 to-[#0a0f17] border border-cyan-500/40 shadow-[0_0_25px_rgba(6,182,212,0.15)] space-y-3.5">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 flex-shrink-0 mt-0.5 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
            <Info className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 flex-1">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <span>Location Confirmation Policy</span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-500/30">
                Privacy-Preserving
              </span>
            </h3>
            
            {/* Required Primary Statement */}
            <p className="text-xs sm:text-sm font-black text-cyan-200 leading-relaxed bg-[#030508]/80 p-3 rounded-xl border border-cyan-500/30">
              “QR checkpoints are used only to confirm known locations. They do not continuously track patients.”
            </p>

            <p className="text-xs text-slate-300 leading-relaxed pt-1">
              The normal patient journey does <strong className="text-white">NOT</strong> require scanning QR codes at intermediate departments or rooms. Continuous navigation is handled automatically on the 3D map once the starting point is established.
            </p>
          </div>
        </div>

        {/* Workflow Diagram: QR -> App -> Check-in -> Crowd -> 3D Nav */}
        <div className="p-3.5 rounded-xl bg-[#030508]/90 border border-[#1e293b]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-2 font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>Standard Hospital Journey Architecture</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40">
              1. Main Entrance QR
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
            <span className="px-2.5 py-1 rounded-lg bg-[#0e1626] text-slate-200 font-medium border border-[#1e293b]">
              2. Hospital Navigation System
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
            <span className="px-2.5 py-1 rounded-lg bg-[#0e1626] text-slate-200 font-medium border border-[#1e293b]">
              3. Digital Patient Check-in
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
            <span className="px-2.5 py-1 rounded-lg bg-[#0e1626] text-slate-200 font-medium border border-[#1e293b]">
              4. Crowd-Aware Journey
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">
              5. 3D Waypoint Navigation
            </span>
          </div>
        </div>
      </div>

      {/* 3. Grid of the 4 Explicit Ground-Truth Checkpoints */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {checkpoints.map((cp, idx) => {
          const isCopied = copiedId === cp.id;
          const qrPayload = cp.qrData || `?location=${cp.id}`;

          // Clean display labels for the 4 checkpoints
          const displayTitle =
            cp.id === 'main_entrance'
              ? '1. Main Entrance'
              : cp.id === 'hub_central'
              ? '2. Central Junction'
              : cp.id === 'laboratory'
              ? '3. Laboratory'
              : '4. Emergency';

          const roleBadge =
            cp.id === 'main_entrance'
              ? 'System Entry Anchor'
              : cp.id === 'hub_central'
              ? 'Central Recalibration'
              : cp.id === 'laboratory'
              ? 'Diagnostic Anchor'
              : 'Urgent Care Anchor';

          return (
            <div
              key={cp.id}
              id={`qr-checkpoint-card-${cp.id}`}
              className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-5 shadow-[0_8px_30px_rgba(0,0,0,0.4)] flex flex-col justify-between hover:border-cyan-500/50 transition-all group"
            >
              <div>
                {/* Header with Location Name & Role Badge */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#1e293b]">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 block">
                      {roleBadge}
                    </span>
                    <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {displayTitle}
                    </h3>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#030508] text-slate-300 font-mono border border-[#1e293b]">
                    {cp.code}
                  </span>
                </div>

                {/* QR Code Graphic Canvas */}
                <div className="my-4 flex flex-col items-center justify-center p-3.5 bg-white rounded-2xl shadow-inner border-2 border-slate-200">
                  <QRCodeSVG
                    value={qrPayload}
                    size={140}
                    level="H"
                    includeMargin={true}
                    fgColor="#05070a"
                  />
                  <div className="mt-2 text-center w-full">
                    <span className="text-[10px] font-mono font-bold text-slate-900 block truncate">
                      {qrPayload}
                    </span>
                  </div>
                </div>

                {/* Location Identifier & Coordinates */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] p-2 rounded-xl bg-[#030508]/80 border border-[#1e293b]">
                    <span className="text-slate-400 font-medium">Identifier:</span>
                    <span className="text-cyan-300 font-mono font-bold">{cp.id}</span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] p-2 rounded-xl bg-[#030508]/80 border border-[#1e293b]">
                    <span className="text-slate-400 font-medium">Coordinates:</span>
                    <span className="text-slate-200 font-mono">({cp.x}m, {cp.z}m)</span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-snug pt-1">
                    {cp.description}
                  </p>
                </div>
              </div>

              {/* Action Buttons: Optional Simulate Scan + Copy URI */}
              <div className="mt-4 pt-3 border-t border-[#1e293b] space-y-2">
                <button
                  id={`btn-simulate-scan-${cp.id}`}
                  onClick={() => onSimulateScan(cp.id)}
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.3)] transition-all border border-cyan-400/30"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Simulate Scan</span>
                </button>

                <button
                  onClick={() => handleCopy(qrPayload, cp.id)}
                  className="w-full py-1.5 px-3 rounded-xl bg-[#0e1626] hover:bg-[#15233c] text-slate-300 hover:text-white text-[11px] font-medium flex items-center justify-center gap-1.5 border border-[#1e293b] transition-colors"
                >
                  {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{isCopied ? 'URI Copied' : 'Copy Identifier URI'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
