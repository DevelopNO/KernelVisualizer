import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Terminal, 
  Database, 
  ChevronRight, 
  ChevronLeft, 
  RotateCcw, 
  Activity,
  Box,
  Share2
} from 'lucide-react';
import { SYSCALL_STEPS, CODE_LINES } from '../simulator';

const HeapAllocator = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [logs, setLogs] = useState([]);
  const logEndRef = useRef(null);

  const step = SYSCALL_STEPS[currentStep];

  useEffect(() => {
    if (currentStep === 0) {
      setLogs([{ id: Date.now(), text: SYSCALL_STEPS[0].log, type: 'system' }]);
    } else {
      setLogs(prev => [
        { id: Date.now(), text: SYSCALL_STEPS[currentStep].log, type: 'syscall' },
        ...prev
      ]);
    }
  }, [currentStep]);

  const handleNext = () => {
    if (currentStep < SYSCALL_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      setLogs(prev => prev.slice(1));
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setLogs([{ id: Date.now(), text: SYSCALL_STEPS[0].log, type: 'system' }]);
  };

  return (
    <div className="flex flex-col gap-8 h-full">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-white">Stage 3: The Allocator's Workshop</h2>
        <p className="text-zinc-400 max-w-2xl">
          Now we look inside the Heap. The <b>Allocator</b> (like <code>glibc-malloc</code>) manages the raw memory from the kernel by dividing it into chunks with <b>headers</b>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-grow overflow-hidden">
        {/* Sidebar: Code & Logs */}
        <aside className="lg:col-span-4 flex flex-col gap-6 overflow-hidden">
          {/* Controls */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 bg-zinc-900 rounded-lg p-1 border border-zinc-800">
              <button 
                onClick={handleBack}
                disabled={currentStep === 0}
                className="p-1.5 hover:bg-zinc-800 rounded disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="px-3 py-1 font-mono text-xs text-zinc-400 border-x border-zinc-800">
                STEP {currentStep} / {SYSCALL_STEPS.length - 1}
              </div>
              <button 
                onClick={handleNext}
                disabled={currentStep === SYSCALL_STEPS.length - 1}
                className="p-1.5 hover:bg-zinc-800 rounded disabled:opacity-30 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            
            <button 
              onClick={handleReset}
              className="p-2 hover:bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Code Section */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-zinc-500 uppercase tracking-widest text-[10px] font-bold">
              <Terminal className="w-3 h-3" /> Source Code
            </div>
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden relative">
              <div className="p-4 font-mono text-xs leading-6 text-zinc-500">
                {CODE_LINES.map((line, idx) => (
                  <div key={idx} className={`flex gap-4 relative z-10 ${step.line === idx ? 'text-indigo-300 font-bold' : ''}`}>
                    <span className="w-4 opacity-30 text-right select-none">{idx}</span>
                    <span className="relative">
                      {line}
                      {step.line === idx && (
                        <motion.div 
                          layoutId="code-highlight"
                          className="absolute inset-x-[-8px] inset-y-[-2px] bg-indigo-500/10 border-l-2 border-indigo-500 -z-10"
                        />
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Context Card */}
          <section className="bg-indigo-600/10 border border-indigo-500/20 rounded-2xl p-4">
            <h3 className="text-indigo-400 font-bold text-xs mb-1">{step.syscall}</h3>
            <p className="text-zinc-400 text-[11px] leading-relaxed">
              {step.desc}
            </p>
          </section>

          {/* Logs Section */}
          <section className="flex flex-col gap-3 flex-grow overflow-hidden">
            <div className="flex items-center gap-2 text-zinc-500 uppercase tracking-widest text-[10px] font-bold">
              <Activity className="w-3 h-3" /> Kernel Trace
            </div>
            <div className="flex-grow bg-zinc-950/50 border border-zinc-900 rounded-2xl overflow-y-auto custom-scrollbar p-3 space-y-2">
              <AnimatePresence mode="popLayout">
                {logs.map((log) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={log.id}
                    className={`text-[10px] font-mono p-2 rounded ${
                      log.type === 'syscall' ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/10' : 'bg-zinc-900/50 text-zinc-600'
                    }`}
                  >
                    <span className="opacity-30 mr-2">$</span>
                    {log.text}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
        </aside>

        {/* Main Workspace */}
        <section className="lg:col-span-8 flex flex-col gap-12 overflow-y-auto custom-scrollbar pr-2">
          
          {/* Physical Layout */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-zinc-500 uppercase tracking-widest text-[10px] font-bold">
                <Database className="w-3 h-3" /> Heap Segment Visualization
              </div>
              <div className="flex gap-4 text-[9px]">
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded bg-indigo-500"></div> Metadata</div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded bg-zinc-700"></div> Allocated</div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded bg-emerald-500"></div> Free</div>
              </div>
            </div>

            <div className="h-48 glass-panel p-4 flex gap-1 relative overflow-hidden items-stretch">
              {step.heap.length === 0 && (
                <div className="flex-grow flex items-center justify-center text-zinc-700 font-mono text-xs italic">
                  Heap empty. Waiting for brk()...
                </div>
              )}
              {step.heap.map((block, idx) => (
                <motion.div
                  key={block.id + idx}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`relative flex flex-col rounded-xl border overflow-hidden transition-all shadow-lg ${
                    block.status === 'used' ? 'bg-zinc-800/80 border-zinc-700' : 
                    block.status === 'free' ? 'bg-emerald-500/10 border-emerald-500/40' : 
                    'bg-zinc-950/50 border-dashed border-zinc-800'
                  }`}
                  style={{ width: `${(block.size / 1024) * 100}%` }}
                >
                  {block.metadata && (
                    <div className="h-10 bg-indigo-600/90 flex flex-col items-center justify-center p-1 border-b border-indigo-500/50 gap-0.5">
                      <span className="text-[7px] font-bold text-indigo-100 uppercase tracking-tighter">Chunk Header</span>
                      <span className="text-[6px] font-mono text-indigo-200">{block.size}B</span>
                    </div>
                  )}
                  <div className={`flex-grow flex flex-col items-center justify-center font-mono p-2 ${
                    block.status === 'used' ? 'text-zinc-400' : 
                    block.status === 'free' ? 'text-emerald-400' : 
                    'text-zinc-700 italic'
                  }`}>
                    <span className="text-lg font-bold">{block.size}B</span>
                    <span className="text-[8px] uppercase tracking-widest opacity-50 mt-1">{block.status}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             {/* Mapped Region (Direct Syscalls) */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-zinc-500 uppercase tracking-widest text-[10px] font-bold">
                <Box className="w-3 h-3" /> Mapped Regions (mmap)
              </div>
              <div className="grid grid-cols-1 gap-4">
                <AnimatePresence>
                  {step.mapped.map((map) => (
                    <motion.div
                      key={map.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="glass-panel p-4 flex flex-col gap-3 hover:border-indigo-500/30 transition-all border-pink-500/20"
                    >
                      <div className="flex justify-between items-start">
                        <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center">
                          <Box className="w-4 h-4 text-pink-400" />
                        </div>
                        <span className="text-[10px] font-mono text-zinc-600">{map.addr}</span>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-tight">{map.label}</h4>
                        <p className="text-lg font-mono font-bold text-white">{map.size}B</p>
                      </div>
                    </motion.div>
                  ))}
                  {step.mapped.length === 0 && (
                    <div className="py-6 border-2 border-dashed border-zinc-900 rounded-2xl flex justify-center items-center text-zinc-800 font-mono text-[10px] uppercase tracking-widest">
                      No Mapped Regions
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Logical Free List */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-zinc-500 uppercase tracking-widest text-[10px] font-bold">
                <Share2 className="w-3 h-3" /> Logical Free List
              </div>
              <div className="flex flex-col gap-3">
                <AnimatePresence>
                  {step.freeList.map((node, i) => (
                    <motion.div
                      key={i}
                      layout
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="glass-panel p-4 flex items-center justify-between border-emerald-500/10"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                          <Database className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-[8px] font-bold text-zinc-600 uppercase">Addr: {node.addr}</div>
                          <div className="text-sm font-mono font-bold text-emerald-400">{node.size}B</div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-800" />
                    </motion.div>
                  ))}
                  {step.freeList.length === 0 && (
                    <div className="py-6 border-2 border-dashed border-zinc-900 rounded-2xl flex justify-center items-center text-zinc-800 font-mono text-[10px] uppercase tracking-widest">
                      Free list empty
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HeapAllocator;
