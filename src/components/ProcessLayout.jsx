import React from 'react';
import { motion } from 'framer-motion';
import { Layers, Database, Shield, Cpu } from 'lucide-react';

const ProcessLayout = () => {
  const segments = [
    { name: 'Stack', color: 'bg-red-500/20', border: 'border-red-500/50', icon: <Layers className="w-4 h-4 text-red-400" />, desc: 'Local variables, function calls', size: '8MB', addr: '0x7fffffffe000' },
    { name: 'Memory Mapping Segment', color: 'bg-pink-500/20', border: 'border-pink-500/50', icon: <Database className="w-4 h-4 text-pink-400" />, desc: 'Shared libraries, mmap regions', size: 'Variable', addr: '0x7ffff7ffd000' },
    { name: 'Gap (Unallocated)', color: 'bg-zinc-900/30', border: 'border-zinc-800 border-dashed', icon: null, desc: 'Empty space for growth', size: 'Huge', addr: '...' },
    { name: 'Heap', color: 'bg-indigo-500/20', border: 'border-indigo-500/50', icon: <Cpu className="w-4 h-4 text-indigo-400" />, desc: 'Dynamic allocations (malloc)', size: 'Starts at 0', addr: '0x555555558000' },
    { name: 'BSS / Data', color: 'bg-emerald-500/20', border: 'border-emerald-500/50', icon: <Database className="w-4 h-4 text-emerald-400" />, desc: 'Global & static variables', size: 'Fixed', addr: '0x555555556000' },
    { name: 'Text / Code', color: 'bg-blue-500/20', border: 'border-blue-500/50', icon: <Shield className="w-4 h-4 text-blue-400" />, desc: 'Program instructions (Read-only)', size: 'Fixed', addr: '0x555555554000' },
  ];

  return (
    <div className="flex flex-col gap-8 h-full">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-white">Stage 1: The Process Blueprint</h2>
        <p className="text-zinc-400 max-w-2xl">
          When you execute a program, the OS kernels sets up a <b>Virtual Address Space</b>. 
          This is a logical view of memory that is unique to each process.
        </p>
      </div>

      <div className="flex flex-grow gap-8">
        {/* Memory Bar */}
        <div className="w-64 flex flex-col-reverse border-2 border-zinc-800 rounded-3xl overflow-hidden bg-zinc-950 p-2 gap-1 relative">
          <div className="absolute top-0 right-[-100px] text-[10px] text-zinc-600 font-mono rotate-90 origin-bottom-left">
            HIGH ADDRESS (0xFFFFFFFFFFFFFFFF)
          </div>
          <div className="absolute bottom-0 right-[-100px] text-[10px] text-zinc-600 font-mono rotate-90 origin-bottom-left">
            LOW ADDRESS (0x00000000000)
          </div>

          {segments.map((seg, i) => (
            <motion.div
              key={seg.name}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: seg.name === 'Gap (Unallocated)' ? '30%' : '12%' }}
              transition={{ delay: i * 0.1 }}
              className={`relative group rounded-xl border flex flex-col items-center justify-center p-2 text-center transition-all hover:scale-[1.02] cursor-help ${seg.color} ${seg.border}`}
            >
              <div className="text-[10px] font-bold text-white/50 uppercase tracking-tighter mb-1">{seg.name}</div>
              {seg.icon}
              
              {/* Tooltip-like popup on hover */}
              <div className="absolute left-full ml-4 w-48 p-3 bg-zinc-900 border border-zinc-800 rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 text-left">
                <div className="text-xs font-bold text-indigo-400 mb-1">{seg.name}</div>
                <div className="text-[10px] text-zinc-400 mb-2">{seg.desc}</div>
                <div className="flex flex-col gap-1 border-t border-zinc-800 pt-2 font-mono text-[9px]">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Address:</span>
                    <span className="text-zinc-300">{seg.addr}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Size:</span>
                    <span className="text-zinc-300">{seg.size}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Details Panel */}
        <div className="flex-grow flex flex-col gap-6">
          <div className="glass-panel p-6 space-y-4">
            <h3 className="text-lg font-bold text-indigo-400 flex items-center gap-2">
               Segment Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="p-4 bg-zinc-900/50 rounded-2xl border border-zinc-800">
                  <h4 className="text-xs font-bold text-white uppercase mb-2">The Stack</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Grows <b>downwards</b> from high addresses. Stores stack frames for every function call, containing local variables and return addresses.
                  </p>
                </div>
                <div className="p-4 bg-zinc-900/50 rounded-2xl border border-zinc-800">
                  <h4 className="text-xs font-bold text-white uppercase mb-2">The Heap</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Grows <b>upwards</b> from low addresses. This is where <code>malloc</code> and <code>free</code> operate. The boundary is moved by the <code>brk</code> syscall.
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="p-4 bg-zinc-900/50 rounded-2xl border border-zinc-800">
                  <h4 className="text-xs font-bold text-white uppercase mb-2">MMap Segment</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Used for large allocations and loading shared libraries (.so / .dll). Usually grows downwards towards the heap.
                  </p>
                </div>
                <div className="p-4 bg-zinc-900/50 rounded-2xl border border-zinc-800">
                  <h4 className="text-xs font-bold text-white uppercase mb-2">Code & Data</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Initialized from the executable file. Code is usually read-only to prevent self-modifying code attacks.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-indigo-600/10 border border-indigo-500/20 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-indigo-400 mb-2 flex items-center gap-2">
              <Shield className="w-4 h-4" /> Did you know?
            </h3>
            <p className="text-sm text-zinc-300 italic">
              "The massive gap between the Stack and the Heap exists so that you can't easily crash the program by overflowing one into the other. This gap is part of why we use Virtual Memory — we don't actually need to have physical RAM for that empty space."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProcessLayout;
