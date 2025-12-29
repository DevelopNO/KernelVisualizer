/**
 * PhysicalMemory - Physical RAM visualization
 *
 * Shows a summary of physical memory usage and detailed view of allocated frames.
 * Focuses on showing meaningful information rather than all 256 frames.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HardDrive,
  Cpu,
  Users,
  Box,
  Info,
  ChevronRight
} from 'lucide-react';
import { useKernel, usePhysicalMemory } from '../../../store/kernelStore';

const PhysicalMemory = () => {
  const { state } = useKernel();
  const physicalMemory = usePhysicalMemory();
  const [selectedFrame, setSelectedFrame] = useState(null);

  const frames = physicalMemory?.frames || [];
  const freeCount = physicalMemory?.freeList?.length || 0;
  const totalFrames = physicalMemory?.totalFrames || 256;

  // Only show allocated frames (kernel + user)
  const allocatedFrames = frames.filter(f => f.owner);
  const kernelFrames = frames.filter(f => f.owner === 'kernel');
  const userFrames = frames.filter(f => f.owner && f.owner !== 'kernel');

  const getFrameColor = (frame) => {
    if (!frame.owner) return 'bg-zinc-900 border-zinc-800';
    if (frame.owner === 'kernel') return 'bg-orange-500/20 border-orange-500/40 text-orange-400';
    // User process - different color per PID
    const colors = [
      'bg-blue-500/20 border-blue-500/40 text-blue-400',
      'bg-emerald-500/20 border-emerald-500/40 text-emerald-400',
      'bg-purple-500/20 border-purple-500/40 text-purple-400',
      'bg-pink-500/20 border-pink-500/40 text-pink-400',
      'bg-cyan-500/20 border-cyan-500/40 text-cyan-400',
    ];
    return colors[frame.owner % colors.length];
  };

  const processes = state.processes || [];

  // Group user frames by process
  const framesByProcess = {};
  userFrames.forEach(frame => {
    if (!framesByProcess[frame.owner]) {
      framesByProcess[frame.owner] = [];
    }
    framesByProcess[frame.owner].push(frame);
  });

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Physical Memory</h2>
          <p className="text-sm text-zinc-500 mt-1">
            {totalFrames} frames × 4KB = {(totalFrames * 4) / 1024} MB total RAM
          </p>
        </div>

      </div>

      {/* Compact Stats Row */}
      <div className="flex items-center gap-4 text-sm flex-wrap">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900/50 border border-zinc-800 rounded-lg">
          <HardDrive className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-zinc-400">{totalFrames} total</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
          <Box className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-emerald-400">{freeCount} free</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-orange-500/10 border border-orange-500/30 rounded-lg">
          <Cpu className="w-3.5 h-3.5 text-orange-400" />
          <span className="text-orange-400">{kernelFrames.length} kernel</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-lg">
          <Users className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-blue-400">{userFrames.length} user</span>
        </div>
      </div>

      {/* Memory Usage Bar */}
      <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-zinc-400">Memory Usage</span>
          <span className="text-sm font-mono text-white">
            {allocatedFrames.length} / {totalFrames} frames
          </span>
        </div>
        <div className="h-6 bg-zinc-950 rounded-lg overflow-hidden flex">
          {/* Kernel segment */}
          <div
            className="h-full bg-orange-500/60 flex items-center justify-center text-[9px] font-mono text-orange-100"
            style={{ width: `${(kernelFrames.length / totalFrames) * 100}%` }}
          >
            {kernelFrames.length > 8 && 'Kernel'}
          </div>
          {/* Per-process segments */}
          {Object.entries(framesByProcess).map(([pid, pFrames]) => {
            const proc = processes.find(p => p.pid === Number(pid));
            const colors = ['bg-blue-500/60', 'bg-emerald-500/60', 'bg-purple-500/60', 'bg-pink-500/60', 'bg-cyan-500/60'];
            const color = colors[Number(pid) % colors.length];
            return (
              <div
                key={pid}
                className={`h-full ${color} flex items-center justify-center text-[9px] font-mono text-white`}
                style={{ width: `${(pFrames.length / totalFrames) * 100}%` }}
                title={`PID ${pid}: ${pFrames.length} frames`}
              >
                {pFrames.length > 2 && (proc?.comm || `P${pid}`)}
              </div>
            );
          })}
        </div>
      </div>

      {/* Allocated Frames by Owner */}
      <div className="flex-grow overflow-y-auto space-y-4">
        {/* Kernel Frames Summary */}
        <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
          <div className="flex items-center gap-2 mb-3">
            <Cpu className="w-4 h-4 text-orange-400" />
            <span className="text-sm font-bold text-orange-400">Kernel Reserved</span>
            <span className="text-xs text-zinc-500 ml-auto">{kernelFrames.length} frames (0x0 - 0x{((kernelFrames.length * 4096) - 1).toString(16)})</span>
          </div>
          <p className="text-xs text-zinc-500">
            First 16 frames reserved for kernel code, data structures, and page tables.
          </p>
        </div>

        {/* Per-Process Frames */}
        {Object.entries(framesByProcess).map(([pid, pFrames]) => {
          const proc = processes.find(p => p.pid === Number(pid));
          const colors = ['border-blue-500/40 bg-blue-500/10', 'border-emerald-500/40 bg-emerald-500/10', 'border-purple-500/40 bg-purple-500/10'];
          const textColors = ['text-blue-400', 'text-emerald-400', 'text-purple-400'];
          const colorIdx = Number(pid) % colors.length;

          return (
            <div key={pid} className={`p-4 border rounded-xl ${colors[colorIdx]}`}>
              <div className="flex items-center gap-2 mb-3">
                <Users className={`w-4 h-4 ${textColors[colorIdx]}`} />
                <span className={`text-sm font-bold ${textColors[colorIdx]}`}>
                  {proc?.comm || `Process ${pid}`} (PID {pid})
                </span>
                <span className="text-xs text-zinc-500 ml-auto">{pFrames.length} frames</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {pFrames.map(frame => (
                  <button
                    key={frame.pfn}
                    onClick={() => setSelectedFrame(frame)}
                    className={`px-2 py-1 text-xs font-mono rounded border transition-all hover:scale-105 ${
                      getFrameColor(frame)
                    } ${selectedFrame?.pfn === frame.pfn ? 'ring-2 ring-white' : ''}`}
                  >
                    <span className="text-zinc-500">PFN</span> {frame.pfn}
                    <ChevronRight className="w-3 h-3 inline ml-1 opacity-50" />
                  </button>
                ))}
              </div>
            </div>
          );
        })}

        {/* Empty state */}
        {userFrames.length === 0 && (
          <div className="p-8 text-center text-zinc-600 border border-dashed border-zinc-800 rounded-xl">
            <Box className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No user pages allocated yet</p>
            <p className="text-xs mt-1">Step through the scenario to see page allocations</p>
          </div>
        )}
      </div>

      {/* Frame Details Panel */}
      <AnimatePresence>
        {selectedFrame && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-indigo-400" />
                  <span className="text-sm font-bold text-indigo-400">Frame {selectedFrame.pfn} Details</span>
                </div>
                <button
                  onClick={() => setSelectedFrame(null)}
                  className="text-xs text-zinc-500 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-zinc-500 text-xs block">Physical Address</span>
                  <span className="font-mono text-amber-400">
                    0x{(selectedFrame.pfn * 4096).toString(16).padStart(8, '0')}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 text-xs block">Owner</span>
                  <span className={`font-mono ${
                    selectedFrame.owner === 'kernel' ? 'text-orange-400' : 'text-blue-400'
                  }`}>
                    {selectedFrame.owner === 'kernel' ? 'Kernel' : `PID ${selectedFrame.owner}`}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 text-xs block">Ref Count</span>
                  <span className="font-mono text-cyan-400">{selectedFrame.refCount}</span>
                </div>
                <div>
                  <span className="text-zinc-500 text-xs block">Mapped VPN</span>
                  <span className="font-mono text-emerald-400">
                    {selectedFrame.mappedVpn !== null ? `0x${selectedFrame.mappedVpn?.toString(16)}` : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PhysicalMemory;

