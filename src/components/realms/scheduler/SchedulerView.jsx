/**
 * SchedulerView - Scheduler perspective of the kernel
 *
 * Shows run queues, wait queues, time slices, and scheduling decisions.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Play,
  Pause,
  Moon,
  Cpu,
  ArrowRight,
  Timer,
  Activity
} from 'lucide-react';
import { useKernel, useProcesses, useScheduler } from '../../../store/kernelStore';
import {
  TASK_RUNNING,
  TASK_INTERRUPTIBLE,
  TASK_UNINTERRUPTIBLE
} from '../../../engine/events';

const SchedulerView = () => {
  const { state, step, isPlaying, play, pause } = useKernel();
  const processes = useProcesses();
  const scheduler = useScheduler();

  const runQueue = scheduler?.runQueue || [];
  const waitQueues = scheduler?.waitQueues || [];
  const currentPid = scheduler?.currentPid;
  const tickCount = scheduler?.tickCount || 0;

  const currentProcess = processes.find(p => p.pid === currentPid);
  const runQueueProcesses = runQueue.map(pid => processes.find(p => p.pid === pid)).filter(Boolean);
  const sleepingProcesses = processes.filter(p =>
    p.state === TASK_INTERRUPTIBLE || p.state === TASK_UNINTERRUPTIBLE
  );

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Scheduler</h2>
          <p className="text-sm text-zinc-500 mt-1">
            The scheduler's view of the system
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => isPlaying ? pause() : play(1)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-colors ${
              isPlaying
                ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30'
                : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Pause' : 'Run'}
          </button>
          <button
            onClick={step}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-white font-bold transition-colors"
          >
            <Timer className="w-4 h-4" />
            Tick
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-xl">
          <div className="flex items-center gap-2 text-indigo-400 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-bold">Tick</span>
          </div>
          <div className="text-3xl font-bold text-white font-mono">{tickCount}</div>
        </div>

        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <Play className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-bold">Runnable</span>
          </div>
          <div className="text-3xl font-bold text-white">{runQueue.length}</div>
        </div>

        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
          <div className="flex items-center gap-2 text-amber-400 mb-2">
            <Moon className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-bold">Sleeping</span>
          </div>
          <div className="text-3xl font-bold text-white">{sleepingProcesses.length}</div>
        </div>

        <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-xl">
          <div className="flex items-center gap-2 text-purple-400 mb-2">
            <Activity className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-bold">Total</span>
          </div>
          <div className="text-3xl font-bold text-white">{processes.length}</div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-hidden">
        {/* Run Queue */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></div>
            <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">
              Run Queue
            </h3>
          </div>

          <div className="flex-grow bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 overflow-y-auto">
            {runQueueProcesses.length > 0 ? (
              <div className="space-y-2">
                {runQueueProcesses.map((proc, idx) => {
                  const isCurrent = proc.pid === currentPid;

                  return (
                    <motion.div
                      key={proc.pid}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-4 rounded-xl border transition-all ${
                        isCurrent
                          ? 'bg-emerald-500/20 border-emerald-500/50'
                          : 'bg-zinc-800/50 border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          isCurrent ? 'bg-emerald-500 text-white' : 'bg-zinc-700 text-zinc-400'
                        }`}>
                          {isCurrent ? (
                            <Cpu className="w-5 h-5" />
                          ) : (
                            <span className="text-lg font-bold">{idx + 1}</span>
                          )}
                        </div>

                        <div className="flex-grow">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-white">{proc.comm}</span>
                            {isCurrent && (
                              <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/30 text-emerald-300 rounded-full font-bold">
                                EXECUTING
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-zinc-500">PID {proc.pid}</div>
                        </div>

                        <div className="text-right">
                          <div className="text-xs text-zinc-500">vruntime</div>
                          <div className="text-sm font-mono text-cyan-400">{proc.vruntime || 0}</div>
                        </div>

                        <div className="text-right">
                          <div className="text-xs text-zinc-500">time slice</div>
                          <div className="text-sm font-mono text-amber-400">
                            {proc.timeSliceRemaining || 0}
                          </div>
                        </div>
                      </div>

                      {/* Time slice bar */}
                      <div className="mt-3 h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-amber-500"
                          initial={false}
                          animate={{
                            width: `${((proc.timeSliceRemaining || 0) / 10) * 100}%`
                          }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-600">
                <div className="text-center">
                  <Play className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p>Run queue is empty</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Wait Queues / Sleeping */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
            <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">
              Wait Queues (Sleeping)
            </h3>
          </div>

          <div className="flex-grow bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 overflow-y-auto">
            {sleepingProcesses.length > 0 ? (
              <div className="space-y-2">
                {sleepingProcesses.map((proc) => (
                  <motion.div
                    key={proc.pid}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-400">
                        <Moon className="w-5 h-5" />
                      </div>

                      <div className="flex-grow">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white">{proc.comm}</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                            proc.state === TASK_UNINTERRUPTIBLE
                              ? 'bg-orange-500/20 text-orange-400'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}>
                            {proc.state === TASK_UNINTERRUPTIBLE ? 'D' : 'S'}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-500">PID {proc.pid}</div>
                      </div>

                      <div className="text-right text-xs text-zinc-400">
                        {proc.inSyscall ? (
                          <span>Waiting in {proc.inSyscall}()</span>
                        ) : (
                          <span>Sleeping</span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-600">
                <div className="text-center">
                  <Moon className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p>No sleeping processes</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CFS Explanation */}
      <div className="p-4 bg-zinc-900/30 border border-zinc-800 rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          <Activity className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
            CFS: Completely Fair Scheduler
          </span>
        </div>
        <p className="text-xs text-zinc-500">
          Linux's default scheduler maintains a red-black tree of runnable processes, ordered by
          <span className="text-cyan-400 font-mono mx-1">vruntime</span>.
          The process with the smallest vruntime runs next. As a process runs, its vruntime increases.
          This ensures all processes get fair CPU time over the long term.
        </p>
      </div>
    </div>
  );
};

export default SchedulerView;


