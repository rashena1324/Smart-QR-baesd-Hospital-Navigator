import React from 'react';
import { JourneyStep } from '../types';
import {
  CheckCircle2,
  Circle,
  Clock,
  ArrowRight,
  MapPin,
  CalendarCheck,
  Check,
  ChevronRight,
  Footprints,
} from 'lucide-react';
import { findHospitalNode } from '../data/hospitalLayout';

interface JourneyTimelineProps {
  journeySteps: JourneyStep[];
  currentStepIndex: number;
  onSelectStepDestination: (nodeId: string, stepIndex: number) => void;
  onMarkStepComplete: (stepIndex: number) => void;
}

export const JourneyTimeline: React.FC<JourneyTimelineProps> = ({
  journeySteps,
  currentStepIndex,
  onSelectStepDestination,
  onMarkStepComplete,
}) => {
  return (
    <div className="rounded-2xl border border-[#1e293b] bg-[#0a0f17]/90 backdrop-blur-xl p-4 sm:p-5 shadow-[0_8px_30px_rgba(0,0,0,0.4)]">
      <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            <CalendarCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
              Patient Care Journey Timeline
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">Sequential clinical milestones & visits</p>
          </div>
        </div>
      </div>

      {/* Horizontal / Flow Stepper */}
      <div className="mt-4 flex flex-col gap-3">
        {journeySteps.map((step, idx) => {
          const isCompleted = step.status === 'completed';
          const isCurrent = step.status === 'current';
          const isUpcoming = step.status === 'upcoming';
          const node = findHospitalNode(step.nodeId);

          return (
            <div
              key={step.id}
              className={`relative p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                isCurrent
                  ? 'bg-cyan-950/40 border-cyan-500/80 shadow-[0_0_20px_rgba(6,182,212,0.25)] ring-1 ring-cyan-500/50'
                  : isCompleted
                  ? 'bg-[#030508]/80 border-emerald-800/40 opacity-80'
                  : 'bg-[#030508]/40 border-[#1e293b] opacity-60 hover:opacity-100'
              }`}
            >
              {/* Step Status Icon */}
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                    isCompleted
                      ? 'bg-emerald-600 text-white shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                      : isCurrent
                      ? 'bg-cyan-500 text-slate-950 font-black animate-pulse shadow-[0_0_12px_rgba(6,182,212,0.5)]'
                      : 'bg-[#0e1626] text-slate-400 border border-[#1e293b]'
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4" /> : idx + 1}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4
                      className={`text-xs font-bold truncate ${
                        isCurrent
                          ? 'text-white'
                          : isCompleted
                          ? 'text-emerald-300 line-through'
                          : 'text-slate-300'
                      }`}
                    >
                      {step.name}
                    </h4>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wider ${
                        isCompleted
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : isCurrent
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                          : 'bg-[#0e1626] text-slate-400 border border-[#1e293b]'
                      }`}
                    >
                      {step.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-0.5">
                    <span>{step.department}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      ~{step.estimatedWaitTime} min wait
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {isCurrent && (
                  <button
                    onClick={() => onMarkStepComplete(idx)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-[0_0_10px_rgba(16,185,129,0.3)] flex items-center gap-1 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Done</span>
                  </button>
                )}

                {isUpcoming && (
                  <button
                    onClick={() => onSelectStepDestination(step.nodeId, idx)}
                    className="px-2.5 py-1 rounded-lg bg-[#0e1626] hover:bg-cyan-600 text-slate-300 hover:text-white border border-[#1e293b] hover:border-cyan-500 text-[11px] font-semibold flex items-center gap-1 transition-all"
                  >
                    <span>Go Here</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
