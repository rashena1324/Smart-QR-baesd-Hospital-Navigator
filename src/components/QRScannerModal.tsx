import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { QR_CHECKPOINTS, findHospitalNode } from '../data/hospitalLayout';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  HelpCircle,
  QrCode,
  Sparkles,
  Volume2,
  X,
  Zap,
} from 'lucide-react';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (locationId: string, nodeName: string) => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'simulate'>('camera');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScannedResult, setLastScannedResult] = useState<string | null>(null);
  const scannerInstanceRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerId = 'qr-reader-container';

  // Play audio confirmation beep using Web Audio API
  const playScanBeep = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
      osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.12); // High chirp

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch (e) {
      // Audio context might be restricted before interaction
    }
  };

  // Start Camera Scanner
  const startScanner = async () => {
    setCameraError(null);
    setIsScanning(true);

    try {
      if (scannerInstanceRef.current) {
        try {
          await scannerInstanceRef.current.stop();
        } catch (e) {
          // Ignore
        }
      }

      const html5QrCode = new Html5Qrcode(scannerContainerId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      scannerInstanceRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          handleQRData(decodedText);
        },
        (errorMessage) => {
          // Ignored per-frame decode misses
        }
      );
    } catch (err: any) {
      console.warn('Camera scan initialization error:', err);
      setCameraError(
        'Camera permission was not granted or camera is busy. You can use the "Simulate QR Scan" option below for presentation.'
      );
      setIsScanning(false);
    }
  };

  // Stop Camera Scanner
  const stopScanner = async () => {
    if (scannerInstanceRef.current) {
      try {
        if (scannerInstanceRef.current.isScanning) {
          await scannerInstanceRef.current.stop();
        }
        scannerInstanceRef.current.clear();
      } catch (e) {
        // Ignore
      }
      scannerInstanceRef.current = null;
    }
    setIsScanning(false);
  };

  useEffect(() => {
    if (isOpen && activeTab === 'camera') {
      const timer = setTimeout(() => {
        startScanner();
      }, 200);
      return () => {
        clearTimeout(timer);
        stopScanner();
      };
    } else {
      stopScanner();
    }
  }, [isOpen, activeTab]);

  // Handle extracted QR code data
  const handleQRData = (rawText: string) => {
    playScanBeep();
    setLastScannedResult(rawText);

    // Extract location parameter e.g. "?location=pharmacy" or "pharmacy" or "http://...?location=pharmacy"
    let locationKey = rawText.trim();
    if (locationKey.includes('?location=')) {
      locationKey = locationKey.split('?location=')[1]?.split('&')[0] || locationKey;
    } else if (locationKey.includes('location=')) {
      locationKey = locationKey.split('location=')[1]?.split('&')[0] || locationKey;
    }

    const matchedNode = findHospitalNode(locationKey);

    if (matchedNode) {
      stopScanner();
      setTimeout(() => {
        onScanSuccess(matchedNode.id, matchedNode.name);
        onClose();
      }, 500);
    } else {
      // If unable to match exact string, try finding closest match or fallback
      const fallbackNode = QR_CHECKPOINTS[0];
      stopScanner();
      setTimeout(() => {
        onScanSuccess(fallbackNode.id, fallbackNode.name);
        onClose();
      }, 500);
    }
  };

  // Handle simulated scan button click
  const handleSimulatedScan = (nodeId: string, nodeName: string) => {
    playScanBeep();
    setLastScannedResult(`?location=${nodeId}`);
    setTimeout(() => {
      onScanSuccess(nodeId, nodeName);
      onClose();
    }, 300);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05070a]/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-[#0a0f17] border border-[#1e293b] shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e293b] bg-[#0a0f17]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Hospital QR Checkpoint Scanner</h3>
              <p className="text-xs text-slate-400 font-medium">
                Align checkpoint QR code to establish your current 3D position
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

        {/* Tab Switcher: Real Camera vs Simulation Backup */}
        <div className="flex border-b border-[#1e293b] bg-[#030508]/80 p-1.5 gap-1.5">
          <button
            id="tab-camera-scan"
            onClick={() => setActiveTab('camera')}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'camera'
                ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_12px_rgba(6,182,212,0.3)] border border-cyan-400/30 font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626]'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Device Camera Scanner</span>
          </button>
          <button
            id="tab-simulate-scan"
            onClick={() => setActiveTab('simulate')}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'simulate'
                ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-[0_0_12px_rgba(6,182,212,0.3)] border border-cyan-400/30 font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#0e1626]'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Simulate QR Scan (Demo Mode)</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {activeTab === 'camera' ? (
            <div className="flex flex-col items-center">
              {/* Camera Video Viewport */}
              <div className="relative w-full max-w-[320px] aspect-square rounded-2xl overflow-hidden border-2 border-cyan-500/60 bg-black shadow-[0_0_25px_rgba(6,182,212,0.2)] flex items-center justify-center">
                <div id={scannerContainerId} className="w-full h-full" />

                {/* Animated Scanner Reticle Overlay */}
                <div className="absolute inset-4 pointer-events-none border border-cyan-400/40 rounded-xl">
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-cyan-400 rounded-tl-lg" />
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-cyan-400 rounded-tr-lg" />
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-cyan-400 rounded-bl-lg" />
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-cyan-400 rounded-br-lg" />

                  {/* Animated laser scanline */}
                  <div className="w-full h-0.5 bg-cyan-400 shadow-[0_0_15px_#06b6d4] animate-[bounce_2s_infinite]" />
                </div>
              </div>

              {cameraError && (
                <div className="mt-4 p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/60 text-xs text-amber-200 flex items-start gap-2.5 shadow-[0_0_15px_rgba(245,158,11,0.1)]">
                  <CameraOff className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Camera Access Notice</p>
                    <p className="text-[11px] text-amber-300/90 mt-0.5">{cameraError}</p>
                    <button
                      onClick={() => setActiveTab('simulate')}
                      className="mt-2 text-xs font-bold text-cyan-400 hover:text-cyan-300 underline"
                    >
                      Switch to Simulate QR Scan List →
                    </button>
                  </div>
                </div>
              )}

              {lastScannedResult && (
                <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Decoded: {lastScannedResult}</span>
                </div>
              )}

              <p className="mt-4 text-xs text-slate-400 text-center font-medium">
                Point your phone or webcam at any hospital checkpoint QR code.
              </p>
            </div>
          ) : (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Select a Checkpoint to Simulate Instant Location Fix:
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
                  Ground-Truth Localization
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                {QR_CHECKPOINTS.map((cp) => (
                  <button
                    key={cp.id}
                    id={`btn-sim-qr-${cp.id}`}
                    onClick={() => handleSimulatedScan(cp.id, cp.name)}
                    className="p-3 rounded-xl bg-[#0e1626]/90 hover:bg-[#15233c] border border-[#1e293b] hover:border-cyan-500/50 text-left transition-all group flex items-start justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 group-hover:scale-125 transition-transform shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
                        <h4 className="text-xs font-bold text-white group-hover:text-cyan-300">
                          {cp.name}
                        </h4>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 font-medium">{cp.department} • Code: {cp.code}</p>
                      <code className="text-[10px] text-cyan-400 font-mono mt-0.5 block">
                        {cp.qrData}
                      </code>
                    </div>
                    <span className="text-[10px] px-2 py-1 rounded-lg bg-cyan-500/10 text-cyan-400 font-bold group-hover:bg-cyan-500 group-hover:text-slate-950 transition-colors border border-cyan-500/20">
                      Scan
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Academic Note Footer */}
        <div className="px-6 py-3 bg-[#030508] border-t border-[#1e293b] text-[11px] text-slate-400 flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>QR establishes known ground-truth; movement is continuous.</span>
          </div>
          <button
            onClick={onClose}
            className="text-xs font-semibold text-slate-300 hover:text-white px-2.5 py-1 rounded-lg hover:bg-[#0e1626] transition-colors border border-transparent hover:border-[#1e293b]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
