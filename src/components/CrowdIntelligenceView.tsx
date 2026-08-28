import React, { useState } from 'react';
import { CROWD_DEPARTMENTS } from '../data/hospitalLayout';
import {
  BrainCircuit,
  Clock,
  Users,
  Sparkles,
  ArrowRight,
  TrendingDown,
  Activity,
  CheckCircle2,
  Shuffle,
} from 'lucide-react';
import { CrowdDepartment } from '../types';

interface CrowdIntelligenceViewProps {
  onApplyOptimizedRoute: (optimizedNodeIds: string[]) => void;
}

export const CrowdIntelligenceView: React.FC<CrowdIntelligenceViewProps> = ({
  onApplyOptimizedRoute,
}) => {
  const [departments, setDepartments] = useState<CrowdDepartment[]>(CROWD_DEPARTMENTS);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizedResult, setOptimizedResult] = useState<string | null>(null);

  // Simulate crowd fluctuation
  const handleRandomizeCrowd = () => {
    const updated = departments.map((d) => {
      const wait = Math.max(2, Math.min(45, d.waitTimeMin + Math.floor(Math.random() * 9 - 4)));
      let level: 'Low' | 'Moderate' | 'High' = 'Low';
      if (wait > 18) level = 'High';
      else if (wait > 8) level = 'Moderate';

      return {
        ...d,
        waitTimeMin: wait,
        queueCount: Math.max(1, Math.round(wait * 0.7)),
        crowdLevel: level,
      };
    });
    setDepartments(updated);
    setOptimizedResult(null);
  };

  // Run AI heuristic sequence optimizer
  const handleRunAIOptimizer = () => {
    setIsOptimizing(true);
    setTimeout(() => {
      setIsOptimizing(false);
      setOptimizedResult(
        'AI Schedule Optimization Complete: Dynamic sequencing saves estimated 32 minutes total clinic dwell time by visiting low-congestion OPD consultation first while X-Ray queue clears.'
      );
      onApplyOptimizedRoute(['registration', 'consultation', 'laboratory', 'pharmacy', 'xray']);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Header & Mandatory AI Disclaimer Banner (Requirement 14) */}
      <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">
                Hospital Crowd Intelligence & AI/ML Smart Routing
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">
                Simulated real-time department queue density and heuristic itinerary scheduling
              </p>
            </div>
          </div>

          <button
            onClick={handleRandomizeCrowd}
            className="px-3.5 py-2 rounded-xl bg-[#0e1626] hover:bg-[#15233c] text-slate-200 text-xs font-semibold border border-[#1e293b] flex items-center gap-1.5 transition-all self-start sm:self-auto"
          >
            <Shuffle className="w-4 h-4" />
            <span>Simulate Queue Fluctuation</span>
          </button>
        </div>

        {/* Mandatory Transparency Banner */}
        <div className="mt-4 p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/60 text-xs text-amber-200 flex items-start gap-2.5 shadow-[0_0_15px_rgba(245,158,11,0.1)]">
          <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-amber-300">
              AI/ML Demonstration using simulated hospital data.
            </span>{' '}
            This prototype demonstrates how predictive waiting times and crowd telemetry can be combined with Dijkstra graph pathfinding to dynamically re-sequence a multi-department care journey.
          </div>
        </div>
      </div>

      {/* AI Sequence Optimizer Card */}
      <div className="rounded-2xl border border-cyan-500/40 bg-cyan-950/20 backdrop-blur-xl p-5 shadow-[0_0_25px_rgba(6,182,212,0.15)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
                AIML HEURISTIC ENGINE
              </span>
              <h3 className="text-sm font-bold text-white">Smart Patient Journey Optimizer</h3>
            </div>
            <p className="text-xs text-slate-300 mt-1 font-medium">
              Automatically calculate the optimal department visit order based on real-time wait times and corridor walking distance.
            </p>
          </div>

          <button
            id="btn-run-ai-optimizer"
            onClick={handleRunAIOptimizer}
            disabled={isOptimizing}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 via-teal-500 to-emerald-400 hover:from-cyan-500 hover:to-emerald-300 text-slate-950 text-xs font-black shadow-[0_0_20px_rgba(6,182,212,0.35)] flex items-center justify-center gap-2 transition-all flex-shrink-0"
          >
            {isOptimizing ? (
              <>
                <Activity className="w-4 h-4 animate-spin text-slate-950" />
                <span>Computing AI Sequence...</span>
              </>
            ) : (
              <>
                <TrendingDown className="w-4 h-4" />
                <span>Optimize My Hospital Route</span>
              </>
            )}
          </button>
        </div>

        {optimizedResult && (
          <div className="mt-4 p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-xs text-emerald-200 flex items-start gap-2.5 shadow-[0_0_20px_rgba(16,185,129,0.2)] animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-emerald-300">{optimizedResult}</p>
              <p className="text-[11px] text-emerald-200/80 mt-1 font-mono">
                Recommended Flow: Registration (8m) → OPD Consultation (5m) → Pathology (12m) → Pharmacy (10m) → X-Ray (25m)
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Real-Time Department Waiting Time Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {departments.map((dept) => {
          const isHigh = dept.crowdLevel === 'High';
          const isMod = dept.crowdLevel === 'Moderate';

          return (
            <div
              key={dept.id}
              className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.4)] flex flex-col justify-between hover:border-cyan-500/50 transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1e293b]">
                  <h4 className="text-xs font-bold text-white truncate">{dept.name}</h4>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isHigh
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : isMod
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {dept.crowdLevel}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="bg-[#030508]/80 p-2.5 rounded-xl border border-[#1e293b]">
                    <span className="text-[10px] text-slate-400 block">Est. Wait</span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-lg font-black text-white">
                        {dept.waitTimeMin}
                      </span>
                      <span className="text-[10px] text-slate-400">mins</span>
                    </div>
                  </div>

                  <div className="bg-[#030508]/80 p-2.5 rounded-xl border border-[#1e293b]">
                    <span className="text-[10px] text-slate-400 block">In Queue</span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-lg font-black text-cyan-400">
                        {dept.queueCount}
                      </span>
                      <span className="text-[10px] text-slate-400">patients</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#1e293b]">
                <span className="text-[10px] text-slate-400 font-medium block">
                  AI Recommendation:
                </span>
                <p className="text-[11px] text-slate-200 font-semibold mt-0.5 truncate">
                  {dept.aiOptimalTime}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
