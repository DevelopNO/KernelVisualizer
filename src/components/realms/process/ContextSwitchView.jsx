/**
 * ContextSwitchView - Visualize what happens during a context switch
 *
 * Shows register save/restore, CR3 switch, TLB flush, and address space change.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Cpu,
  HardDrive,
  RefreshCw,
  Zap,
  BookOpen,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useKernel, useProcesses, useScheduler } from '../../../store/kernelStore';
import { useEventLog } from '../../../store/kernelStore';
import { CONTEXT_SWITCH } from '../../../engine/events';

const ContextSwitchView = () => {
  const { state } = useKernel();
  const processes = useProcesses();
  const scheduler = useScheduler();
  const events = useEventLog();
  const [showExplanation, setShowExplanation] = useState(false);

  // Find recent context switch events
  const contextSwitches = events
    .filter(e => e.type === CONTEXT_SWITCH)
    .slice(0, 5);

  const currentProcess = processes.find(p => p.pid === scheduler?.currentPid);
  const runQueue = scheduler?.runQueue || [];

  const formatHex = (val) => {
    if (val === null || val === undefined) return 'N/A';
    if (typeof val === 'bigint') return '0x' + val.toString(16);
    return '0x' + Number(val).toString(16);
  };

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white">Context Switch</h2>
        <p className="text-sm text-zinc-500 mt-1">
          What happens when the CPU switches from one process to another
        </p>
      </div>

      {/* Current State */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <Cpu className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-bold">Current on CPU</span>
          </div>
          {currentProcess ? (
            <div>
              <div className="text-xl font-bold text-white font-mono">{currentProcess.comm}</div>
              <div className="text-sm text-zinc-400">PID {currentProcess.pid}</div>
            </div>
          ) : (
            <div className="text-zinc-500 italic">No process running</div>
          )}
        </div>

        <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
          <div className="flex items-center gap-2 text-zinc-400 mb-2">
            <RefreshCw className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-bold">Run Queue</span>
          </div>
          <div className="flex gap-2 flex-wrap">
            {runQueue.map((pid, idx) => {
              const proc = processes.find(p => p.pid === pid);
              return (
                <div
                  key={pid}
                  className={`px-2 py-1 rounded text-xs font-mono ${
                    idx === 0
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {proc?.comm || pid}
                </div>
              );
            })}
            {runQueue.length === 0 && (
              <span className="text-zinc-600 italic">Empty</span>
            )}
          </div>
        </div>

        <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
          <div className="flex items-center gap-2 text-zinc-400 mb-2">
            <Zap className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-bold">Tick Count</span>
          </div>
          <div className="text-xl font-bold text-white font-mono">
            {scheduler?.tickCount || 0}
          </div>
        </div>
      </div>

      {/* Collapsible "How It Works" Explanation */}
      <div className="border border-zinc-800 rounded-xl overflow-hidden">
        <button
          onClick={() => setShowExplanation(!showExplanation)}
          className="w-full p-4 bg-zinc-900/30 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-bold text-zinc-300">How Context Switch Works</span>
            <span className="text-[9px] px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded-full">
              Educational
            </span>
          </div>
          {showExplanation ? (
            <ChevronUp className="w-4 h-4 text-zinc-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-500" />
          )}
        </button>

        <AnimatePresence>
          {showExplanation && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 bg-zinc-900/50 border-t border-zinc-800">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {[
                    {
                      step: 1,
                      title: 'Save Registers',
                      desc: 'Push current process registers onto its kernel stack',
                      icon: HardDrive,
                      colorClasses: 'bg-purple-500/10 border-purple-500/30',
                      iconClasses: 'bg-purple-500/20 text-purple-400',
                    },
                    {
                      step: 2,
                      title: 'Switch Stack',
                      desc: 'Change RSP to new process kernel stack pointer',
                      icon: RefreshCw,
                      colorClasses: 'bg-blue-500/10 border-blue-500/30',
                      iconClasses: 'bg-blue-500/20 text-blue-400',
                    },
                    {
                      step: 3,
                      title: 'Switch CR3',
                      desc: 'Load new page table base → TLB is flushed',
                      icon: HardDrive,
                      colorClasses: 'bg-amber-500/10 border-amber-500/30',
                      iconClasses: 'bg-amber-500/20 text-amber-400',
                    },
                    {
                      step: 4,
                      title: 'Restore Registers',
                      desc: 'Pop new process registers from its kernel stack',
                      icon: Cpu,
                      colorClasses: 'bg-emerald-500/10 border-emerald-500/30',
                      iconClasses: 'bg-emerald-500/20 text-emerald-400',
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className={`p-4 rounded-xl border ${item.colorClasses}`}
                    >
                      <div className={`w-8 h-8 rounded-full ${item.iconClasses} flex items-center justify-center mb-3`}>
                        <item.icon className="w-4 h-4" />
                      </div>
                      <div className="text-xs text-zinc-500 mb-1">Step {item.step}</div>
                      <div className="text-sm font-bold text-white mb-1">{item.title}</div>
                      <div className="text-xs text-zinc-400">{item.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Register Comparison */}
      {currentProcess?.cpuContext && (
        <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-xl">
          <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest mb-4">
            Current CPU State (Process: {currentProcess.comm})
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {Object.entries(currentProcess.cpuContext).slice(0, 12).map(([reg, val]) => (
              <div key={reg} className="p-3 bg-zinc-950 rounded-lg border border-zinc-800">
                <div className="text-[10px] text-zinc-500 uppercase mb-1">{reg}</div>
                <div className="text-xs font-mono text-indigo-400 truncate">
                  {formatHex(val)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Context Switches */}
      <div className="flex-grow overflow-y-auto">
        <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest mb-3">
          Recent Context Switches
        </h3>

        {contextSwitches.length > 0 ? (
          <div className="space-y-3">
            {contextSwitches.map((event, idx) => {
              const fromProc = processes.find(p => p.pid === event.payload?.from);
              const toProc = processes.find(p => p.pid === event.payload?.to);

              return (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-xl"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3">
                      <div className="text-center">
                        <div className="text-[10px] text-zinc-500 mb-1">FROM</div>
                        <div className="px-3 py-1 bg-zinc-800 rounded text-sm font-mono text-white">
                          {fromProc?.comm || event.payload?.from || 'null'}
                        </div>
                      </div>

                      <ArrowRight className="w-5 h-5 text-purple-400" />

                      <div className="text-center">
                        <div className="text-[10px] text-zinc-500 mb-1">TO</div>
                        <div className="px-3 py-1 bg-emerald-500/20 rounded text-sm font-mono text-emerald-400">
                          {toProc?.comm || event.payload?.to}
                        </div>
                      </div>
                    </div>

                    <div className="ml-auto text-right">
                      <div className="text-xs text-zinc-400">
                        {event.payload?.reason || 'Scheduler decision'}
                      </div>
                      <div className="text-[10px] text-zinc-600">
                        {event.description}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-zinc-600">
            <RefreshCw className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>No context switches yet. Run a multi-process scenario to see them.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContextSwitchView;

