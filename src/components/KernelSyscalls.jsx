import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Terminal, ChevronRight, ChevronLeft, RefreshCcw, Box } from 'lucide-react';

const STEPS = [
  {
    title: "Initial State",
    code: "// No memory requested yet\nvoid *p1;",
    syscall: "None",
    desc: "The heap starts at a base address (the 'break' point). Currently, no extra memory has been requested from the kernel.",
    layout: [
      { name: 'Stack', size: 20, type: 'os' },
      { name: 'Gap', size: 30, type: 'gap' },
      { name: 'MMap Area', size: 0, type: 'mmap' },
      { name: 'Gap', size: 40, type: 'gap' },
      { name: 'Heap', size: 0, type: 'heap', label: 'Program Break' },
      { name: 'Data/Code', size: 10, type: 'os' },
    ]
  },
  {
    title: "First Allocation",
    code: "p1 = malloc(1024); // Internal: sbrk(4096)",
    syscall: "brk(0x555555558000 + 4096)",
    desc: "The allocator needs memory. It asks the kernel to move the 'break' point up. Usually, it asks for a whole page (4KB) even if you only need 1KB.",
    layout: [
      { name: 'Stack', size: 20, type: 'os' },
      { name: 'Gap', size: 30, type: 'gap' },
      { name: 'MMap Area', size: 0, type: 'mmap' },
      { name: 'Gap', size: 30, type: 'gap' },
      { name: 'Heap', size: 10, type: 'heap', label: 'New Break' },
      { name: 'Data/Code', size: 10, type: 'os' },
    ]
  },
  {
    title: "Second Allocation",
    code: "p2 = malloc(512);",
    syscall: "None",
    desc: "The allocator already has 4096 bytes from the previous <code>brk</code>. It can satisfy this request internally without calling the kernel.",
    layout: [
      { name: 'Stack', size: 20, type: 'os' },
      { name: 'Gap', size: 30, type: 'gap' },
      { name: 'MMap Area', size: 0, type: 'mmap' },
      { name: 'Gap', size: 30, type: 'gap' },
      { name: 'Heap', size: 10, type: 'heap', label: 'Break Unchanged' },
      { name: 'Data/Code', size: 10, type: 'os' },
    ]
  },
  {
    title: "Large Allocation",
    code: "p3 = malloc(256 * 1024); // > 128KB",
    syscall: "mmap(NULL, 256KB, ...)",
    desc: "For very large allocations, the allocator uses <code>mmap</code> to create a completely new mapping in the MMap segment instead of growing the heap.",
    layout: [
      { name: 'Stack', size: 20, type: 'os' },
      { name: 'Gap', size: 20, type: 'gap' },
      { name: 'Large Mapping', size: 10, type: 'mmap' },
      { name: 'Gap', size: 30, type: 'gap' },
      { name: 'Heap', size: 10, type: 'heap' },
      { name: 'Data/Code', size: 10, type: 'os' },
    ]
  }
];

const KernelSyscalls = () => {
  const [stepIdx, setStepIdx] = useState(0);
  const step = STEPS[stepIdx];

  return (
    <div className="flex flex-col gap-8 h-full">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-white">Stage 2: Kernel Syscalls</h2>
        <p className="text-zinc-400 max-w-2xl">
          User programs cannot manage physical RAM. They must ask the <b>Kernel</b> for memory maps using <code>brk</code> or <code>mmap</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-grow">
        {/* Left: Controls & Code */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/50">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                <Terminal className="w-3 h-3" /> C Program
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setStepIdx(Math.max(0, stepIdx - 1))}
                  className="p-1 hover:bg-zinc-800 rounded disabled:opacity-20"
                  disabled={stepIdx === 0}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[10px] font-mono px-2">{stepIdx + 1} / {STEPS.length}</span>
                <button 
                  onClick={() => setStepIdx(Math.min(STEPS.length - 1, stepIdx + 1))}
                  className="p-1 hover:bg-zinc-800 rounded disabled:opacity-20"
                  disabled={stepIdx === STEPS.length - 1}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-6 font-mono text-sm text-indigo-300 min-h-[120px] flex items-center">
              <pre><code>{step.code}</code></pre>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div 
              key={stepIdx}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="bg-indigo-600/10 border border-indigo-500/20 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-widest">Syscall Triggered</h3>
              </div>
              <div className="font-mono text-lg font-bold text-indigo-400 break-all bg-black/30 p-3 rounded-xl border border-white/5">
                {step.syscall === "None" ? <span className="text-zinc-600 italic">No syscall (Internal)</span> : step.syscall}
              </div>
              <p className="text-sm text-zinc-400 leading-relaxed" dangerouslySetInnerHTML={{ __html: step.desc }} />
            </motion.div>
          </AnimatePresence>

          <button 
            onClick={() => setStepIdx(0)}
            className="flex items-center justify-center gap-2 w-full py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-bold uppercase tracking-widest text-zinc-400 transition-colors"
          >
            <RefreshCcw className="w-3 h-3" /> Reset Sequence
          </button>
        </div>

        {/* Right: Layout Change Visualization */}
        <div className="lg:col-span-8 flex flex-col gap-4">
           <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                <Box className="w-3 h-3" /> Process Memory Map (Dynamic)
           </div>
           
           <div className="flex-grow glass-panel p-8 flex flex-col justify-center relative min-h-[400px]">
              <div className="absolute top-4 right-4 text-[10px] font-mono text-zinc-700">0xFFFFFFFFFFFFFFFF</div>
              <div className="absolute bottom-4 right-4 text-[10px] font-mono text-zinc-700">0x0000000000000000</div>

              <div className="flex flex-col gap-1 w-full max-w-md mx-auto h-full border-x border-dashed border-zinc-800 px-4 py-8">
                {step.layout.map((item, i) => (
                  <motion.div
                    key={i + item.name}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`relative rounded-lg border flex flex-col items-center justify-center text-center p-2 transition-all ${
                      item.type === 'os' ? 'bg-zinc-800 border-zinc-700 h-10' :
                      item.type === 'gap' ? 'border-dashed border-zinc-900 h-20 opacity-30 italic text-[10px] text-zinc-700' :
                      item.type === 'heap' ? 'bg-indigo-500/20 border-indigo-500 h-16' : 
                      'bg-pink-500/20 border-pink-500 h-12'
                    }`}
                    style={{ flexGrow: item.size }}
                  >
                    <span className={`text-[10px] font-bold uppercase tracking-tighter ${item.type === 'gap' ? 'hidden' : 'block'}`}>
                      {item.name}
                    </span>
                    
                    {item.label && (
                      <motion.div 
                        initial={{ x: 20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        className="absolute left-full ml-4 whitespace-nowrap"
                      >
                        <div className="flex items-center gap-2">
                           <div className="w-4 h-[1px] bg-indigo-500"></div>
                           <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded border border-indigo-500/20">
                             {item.label}
                           </span>
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                ))}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default KernelSyscalls;
