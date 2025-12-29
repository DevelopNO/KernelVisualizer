/**
 * ProcessStateView - Process state machine and task_struct explorer
 *
 * Shows the process state diagram with live state transitions,
 * and allows drilling into the task_struct details.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cpu,
  Moon,
  Pause,
  Skull,
  Clock,
  ArrowRight,
  FileText,
  HardDrive,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { useKernel, useProcesses } from '../../../store/kernelStore';
import {
  TASK_RUNNING,
  TASK_INTERRUPTIBLE,
  TASK_UNINTERRUPTIBLE,
  TASK_STOPPED,
  TASK_ZOMBIE,
  EXIT_DEAD
} from '../../../engine/events';
import StructCard from '../../shared/StructCard';

const ProcessStateView = () => {
  const { state, selectedPid, setSelectedPid } = useKernel();
  const processes = useProcesses();
  const [expandedPid, setExpandedPid] = useState(null);

  // Note: In Linux, TASK_RUNNING means "runnable" - either actually on CPU or in run queue
  // There is NO separate "ready" state - TASK_RUNNING covers both cases
  // We visually distinguish: currentPid = on CPU, others with TASK_RUNNING = in run queue (ready)
  const states = [
    {
      id: TASK_RUNNING,
      label: 'TASK_RUNNING',
      icon: Cpu,
      color: 'emerald',
      description: 'On CPU or ready in run queue (Linux has no separate READY state)'
    },
    {
      id: TASK_INTERRUPTIBLE,
      label: 'INTERRUPTIBLE',
      icon: Moon,
      color: 'amber',
      description: 'Sleeping, can be woken by signals'
    },
    {
      id: TASK_UNINTERRUPTIBLE,
      label: 'UNINTERRUPTIBLE',
      icon: HardDrive,
      color: 'orange',
      description: 'Sleeping, cannot be interrupted (disk I/O)'
    },
    {
      id: TASK_STOPPED,
      label: 'STOPPED',
      icon: Pause,
      color: 'purple',
      description: 'Stopped by signal (SIGSTOP, debugging)'
    },
    {
      id: TASK_ZOMBIE,
      label: 'ZOMBIE',
      icon: Skull,
      color: 'red',
      description: 'Exited, waiting for parent to collect exit status'
    },
  ];

  const getProcessesByState = (stateId) => {
    return processes.filter(p => p.state === stateId);
  };

  const currentPid = state.scheduler?.currentPid;

  const getColorClasses = (color, isActive) => {
    const colors = {
      emerald: isActive ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-emerald-500/5 border-emerald-500/30 text-emerald-500/50',
      amber: isActive ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'bg-amber-500/5 border-amber-500/30 text-amber-500/50',
      orange: isActive ? 'bg-orange-500/20 border-orange-500 text-orange-400' : 'bg-orange-500/5 border-orange-500/30 text-orange-500/50',
      purple: isActive ? 'bg-purple-500/20 border-purple-500 text-purple-400' : 'bg-purple-500/5 border-purple-500/30 text-purple-500/50',
      red: isActive ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-red-500/5 border-red-500/30 text-red-500/50',
    };
    return colors[color] || colors.emerald;
  };

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Process States</h2>
          <p className="text-sm text-zinc-500 mt-1">
            {processes.length} process{processes.length !== 1 ? 'es' : ''} in the system
          </p>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-3 text-[10px] text-zinc-500 bg-zinc-900/50 px-3 py-1.5 rounded-lg border border-zinc-800">
          <span className="flex items-center gap-1">
            <span className="text-white">⚡</span> On CPU
          </span>
          <span className="flex items-center gap-1">
            <span className="text-emerald-400">⏳</span> Ready (run queue)
          </span>
        </div>
      </div>

      {/* State Machine Diagram */}
      <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-xl">
        <div className="flex items-center justify-center gap-4 flex-wrap">
          {states.map((s, idx) => {
            const procs = getProcessesByState(s.id);
            const isActive = procs.length > 0;
            const Icon = s.icon;

            return (
              <React.Fragment key={s.id}>
                <motion.div
                  animate={{
                    scale: isActive ? 1 : 0.95,
                    opacity: isActive ? 1 : 0.5,
                  }}
                  className={`relative p-4 rounded-xl border-2 min-w-[140px] text-center transition-all ${
                    getColorClasses(s.color, isActive)
                  }`}
                >
                  <Icon className="w-6 h-6 mx-auto mb-2" />
                  <div className="text-xs font-bold uppercase tracking-wider mb-1">
                    {s.label}
                  </div>
                  <div className="text-lg font-bold">
                    {procs.length}
                  </div>

                  {/* Process pills */}
                  {procs.length > 0 && (
                    <div className="flex flex-wrap gap-1 justify-center mt-2">
                      {procs.slice(0, 3).map((p) => {
                        const isOnCpu = p.pid === currentPid;
                        const isRunnable = s.id === TASK_RUNNING && !isOnCpu;
                        return (
                          <span
                            key={p.pid}
                            className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                              isOnCpu
                                ? 'bg-white/30 text-white ring-1 ring-white/50'
                                : 'bg-black/20 text-current'
                            }`}
                            title={isOnCpu ? 'On CPU' : isRunnable ? 'Ready (in run queue)' : ''}
                          >
                            {p.pid}
                            {isOnCpu && ' ⚡'}
                            {isRunnable && ' ⏳'}
                          </span>
                        );
                      })}
                      {procs.length > 3 && (
                        <span className="text-[10px] px-1.5 py-0.5 bg-black/20 rounded-full">
                          +{procs.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </motion.div>

                {idx < states.length - 1 && idx !== 1 && (
                  <ArrowRight className="w-5 h-5 text-zinc-700 shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <p className="text-center text-xs text-zinc-600 mt-4">
          Processes transition between states based on syscalls, signals, and scheduler decisions
        </p>
      </div>

      {/* Process List with Details */}
      <div className="flex-grow overflow-y-auto">
        <div className="text-sm font-bold text-zinc-400 uppercase tracking-widest mb-3">
          All Processes
        </div>

        <div className="space-y-2">
          {processes.map((proc) => {
            const isExpanded = expandedPid === proc.pid;
            const stateInfo = states.find(s => s.id === proc.state) || states[0];
            const Icon = stateInfo.icon;

            return (
              <motion.div
                key={proc.pid}
                layout
                className={`border rounded-xl overflow-hidden transition-colors ${
                  selectedPid === proc.pid
                    ? 'border-indigo-500/50 bg-indigo-500/5'
                    : 'border-zinc-800 bg-zinc-900/50'
                }`}
              >
                {/* Header */}
                <button
                  onClick={() => {
                    setExpandedPid(isExpanded ? null : proc.pid);
                    setSelectedPid(proc.pid);
                  }}
                  className="w-full p-4 flex items-center gap-4 text-left hover:bg-zinc-800/30 transition-colors"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-zinc-500" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                  )}

                  <div className={`p-2 rounded-lg ${getColorClasses(stateInfo.color, true)}`}>
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="flex-grow">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">{proc.comm}</span>
                      {proc.pid === currentPid && (
                        <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full font-bold">
                          ON CPU
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-500">
                      PID {proc.pid} • PPID {proc.ppid} • {stateInfo.label}
                    </div>
                  </div>

                  <div className="text-right text-xs text-zinc-500">
                    <div>vruntime: {proc.vruntime || 0}</div>
                    <div>time slice: {proc.timeSliceRemaining || 0}</div>
                  </div>
                </button>

                {/* Expanded Details */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-zinc-800"
                    >
                      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* task_struct fields */}
                        <StructCard
                          type="task_struct"
                          name={proc.comm}
                          fields={[
                            { name: 'pid', type: 'pid_t', value: proc.pid },
                            { name: 'tgid', type: 'pid_t', value: proc.pid },
                            { name: 'comm', type: 'char[16]', value: proc.comm },
                            { name: 'state', type: 'long', value: proc.state },
                            { name: 'parent', type: '*task_struct', value: proc.ppid },
                            { name: 'mm', type: '*mm_struct', value: proc.mm ? '→' : null },
                            { name: 'files', type: '*files_struct', value: proc.files ? '→' : null },
                          ]}
                        />

                        {/* CPU Context */}
                        {proc.cpuContext && (
                          <StructCard
                            type="thread_struct"
                            name="cpu_context"
                            fields={[
                              { name: 'rip', type: 'u64', value: proc.cpuContext.rip },
                              { name: 'rsp', type: 'u64', value: proc.cpuContext.rsp },
                              { name: 'rbp', type: 'u64', value: proc.cpuContext.rbp },
                              { name: 'rax', type: 'u64', value: proc.cpuContext.rax },
                              { name: 'rbx', type: 'u64', value: proc.cpuContext.rbx },
                              { name: 'rflags', type: 'u64', value: proc.cpuContext.rflags },
                            ]}
                          />
                        )}

                        {/* Files */}
                        {proc.files?.fdTable && (
                          <div className="md:col-span-2">
                            <StructCard
                              type="files_struct"
                              name="fd_table"
                              fields={proc.files.fdTable.map(f => ({
                                name: `fd[${f.fd}]`,
                                type: 'file*',
                                value: f.path,
                              }))}
                            />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}

          {processes.length === 0 && (
            <div className="text-center py-12 text-zinc-600">
              <Cpu className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>No processes. Load a scenario to begin.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProcessStateView;

