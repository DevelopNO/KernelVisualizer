/**
 * ProcessSelector - Choose which process to inspect
 *
 * Dropdown to select the active process for all realm views.
 * Shows process state, PID, and command name.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, ChevronDown, Circle } from 'lucide-react';
import { useKernel } from '../../store/kernelStore';
import { TASK_RUNNING, TASK_INTERRUPTIBLE, TASK_ZOMBIE } from '../../engine/events';

const ProcessSelector = () => {
  const { state, selectedPid, setSelectedPid, selectedProcess } = useKernel();
  const [isOpen, setIsOpen] = React.useState(false);

  const processes = state.processes;
  const currentPid = state.scheduler.currentPid;

  const getStateColor = (processState) => {
    switch (processState) {
      case TASK_RUNNING: return 'bg-emerald-500';
      case TASK_INTERRUPTIBLE: return 'bg-amber-500';
      case TASK_ZOMBIE: return 'bg-red-500';
      default: return 'bg-zinc-500';
    }
  };

  const getStateLabel = (processState) => {
    switch (processState) {
      case TASK_RUNNING: return 'Running';
      case TASK_INTERRUPTIBLE: return 'Sleeping';
      case TASK_ZOMBIE: return 'Zombie';
      default: return processState;
    }
  };

  if (processes.length === 0) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-zinc-900/50 border border-zinc-800 rounded-lg">
        <Terminal className="w-4 h-4 text-zinc-600" />
        <span className="text-sm text-zinc-500 italic">No processes</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg transition-colors min-w-[200px]"
      >
        <Terminal className="w-4 h-4 text-indigo-400" />

        {selectedProcess ? (
          <div className="flex items-center gap-2 flex-grow">
            <Circle
              className={`w-2 h-2 ${getStateColor(selectedProcess.state)}`}
              fill="currentColor"
            />
            <span className="text-sm font-mono text-white">
              {selectedProcess.comm}
            </span>
            <span className="text-xs text-zinc-500">
              PID {selectedProcess.pid}
            </span>
            {selectedProcess.pid === currentPid && (
              <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full font-bold">
                CURRENT
              </span>
            )}
          </div>
        ) : (
          <span className="text-sm text-zinc-400">Select process</span>
        )}

        <ChevronDown className="w-4 h-4 text-zinc-500 ml-auto" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full left-0 mt-2 w-full bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl z-50 overflow-hidden"
            >
              <div className="p-2 border-b border-zinc-800">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-2">
                  Select Process to Inspect
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto">
                {processes.map((proc) => (
                  <button
                    key={proc.pid}
                    onClick={() => {
                      setSelectedPid(proc.pid);
                      setIsOpen(false);
                    }}
                    className={`w-full px-4 py-3 text-left transition-colors flex items-center gap-3 ${
                      selectedPid === proc.pid
                        ? 'bg-indigo-500/20'
                        : 'hover:bg-zinc-800'
                    }`}
                  >
                    <Circle
                      className={`w-2.5 h-2.5 ${getStateColor(proc.state)}`}
                      fill="currentColor"
                    />

                    <div className="flex-grow">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono font-semibold text-white">
                          {proc.comm}
                        </span>
                        {proc.pid === currentPid && (
                          <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full font-bold">
                            RUNNING ON CPU
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
                        <span>PID {proc.pid}</span>
                        <span>•</span>
                        <span>PPID {proc.ppid}</span>
                        <span>•</span>
                        <span>{getStateLabel(proc.state)}</span>
                      </div>
                    </div>

                    {selectedPid === proc.pid && (
                      <div className="w-2 h-2 bg-indigo-500 rounded-full" />
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProcessSelector;


