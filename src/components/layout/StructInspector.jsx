/**
 * StructInspector - Collapsible panel for viewing kernel struct details
 *
 * Shows detailed information about the selected kernel structure,
 * with links to related structures.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Box,
  Cpu,
  HardDrive,
  FileText,
  Layers
} from 'lucide-react';
import { useKernel, useSelectedProcess } from '../../store/kernelStore';
import { formatVmaFlags } from '../../engine/events';
import StructCard from '../shared/StructCard';

// Field explanations for tooltips
const fieldExplanations = {
  pid: 'Process ID - unique identifier for this process',
  comm: 'Command name - the executable name (max 16 chars)',
  state: 'Current process state (RUNNING, SLEEPING, STOPPED, etc.)',
  ppid: 'Parent Process ID - PID of the process that created this one',
  vruntime: 'Virtual runtime - used by CFS scheduler to track CPU time fairly',
  pgd: 'Page Global Directory - top-level page table pointer (loaded into CR3)',
  mmap: 'Linked list of virtual memory areas (VMAs)',
  brkStart: 'Start of the heap region (grows upward)',
  brkEnd: 'Current end of the heap (program break)',
  stackStart: 'Top of the user-space stack (grows downward)',
  vmStart: 'Starting virtual address of this memory region',
  vmEnd: 'Ending virtual address of this memory region',
  vmFlags: 'Permission flags: r=read, w=write, x=execute',
  vmFile: 'File backing this memory region (NULL for anonymous mappings)',
  rip: 'Instruction Pointer - address of next instruction to execute',
  rsp: 'Stack Pointer - current top of the stack',
  rbp: 'Base Pointer - frame pointer for stack frames',
  rax: 'Accumulator register - often holds return values',
  rbx: 'Base register - callee-saved, general purpose',
  rcx: 'Counter register - used for loops and string operations',
  rdx: 'Data register - used for I/O and arithmetic',
  rsi: 'Source Index - second function argument',
  rdi: 'Destination Index - first function argument',
  fd: 'File Descriptor - integer handle to an open file',
};

// Tooltip component for field explanations
const FieldWithTooltip = ({ name, children, className = '' }) => {
  const explanation = fieldExplanations[name];
  return (
    <span
      className={`text-zinc-500 cursor-help relative group inline-flex ${className}`}
    >
      {children}
      {explanation && (
        <span
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-zinc-900 text-zinc-200 text-[11px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-[100] w-56 leading-relaxed shadow-xl border border-zinc-700 text-center"
          style={{ whiteSpace: 'normal' }}
        >
          {explanation}
          {/* Arrow pointing down */}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-zinc-700" />
        </span>
      )}
    </span>
  );
};

const StructInspector = () => {
  const [isOpen, setIsOpen] = useState(true);
  const { state, selectedPid } = useKernel();
  const process = useSelectedProcess();

  const formatHex = (val) => {
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'bigint') return '0x' + val.toString(16);
    return '0x' + Number(val).toString(16);
  };

  return (
    <>
      {/* Toggle Button (always visible) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-20 p-2 bg-zinc-800 border border-zinc-700 rounded-l-lg hover:bg-zinc-700 transition-colors"
        style={{ right: isOpen ? '320px' : '0' }}
      >
        {isOpen ? (
          <ChevronRight className="w-4 h-4 text-zinc-400" />
        ) : (
          <ChevronLeft className="w-4 h-4 text-zinc-400" />
        )}
      </button>

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 320, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="h-full border-l border-zinc-800 bg-zinc-950/80 overflow-hidden shrink-0"
          >
            <div className="w-80 h-full flex flex-col">
              {/* Header */}
              <div className="p-4 border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <Box className="w-4 h-4 text-indigo-400" />
                  <span className="text-sm font-bold text-white">Struct Inspector</span>
                </div>
                {process && (
                  <div className="text-xs text-zinc-500 mt-1">
                    Viewing: {process.comm} (PID {process.pid})
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex-grow overflow-y-auto p-4 space-y-4">
                {process ? (
                  <>
                    {/* task_struct */}
                    <div>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-2">
                        <Cpu className="w-3 h-3" />
                        task_struct
                      </div>
                      <div className="space-y-2 text-[11px] font-mono">
                        <div className="flex justify-between py-1 border-b border-zinc-800/50">
                          <FieldWithTooltip name="pid">pid</FieldWithTooltip>
                          <span className="text-cyan-400">{process.pid}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-zinc-800/50">
                          <FieldWithTooltip name="comm">comm</FieldWithTooltip>
                          <span className="text-emerald-400">"{process.comm}"</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-zinc-800/50">
                          <FieldWithTooltip name="state">state</FieldWithTooltip>
                          <span className="text-amber-400">{process.state}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-zinc-800/50">
                          <FieldWithTooltip name="ppid">parent (ppid)</FieldWithTooltip>
                          <span className="text-purple-400">{process.ppid}</span>
                        </div>
                        {process.vruntime !== undefined && (
                          <div className="flex justify-between py-1 border-b border-zinc-800/50">
                            <FieldWithTooltip name="vruntime">vruntime</FieldWithTooltip>
                            <span className="text-pink-400">{process.vruntime}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* mm_struct */}
                    {process.mm && (
                      <div>
                        <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-2">
                          <HardDrive className="w-3 h-3" />
                          mm_struct
                        </div>
                        <div className="space-y-2 text-[11px] font-mono">
                          <div className="flex justify-between py-1 border-b border-zinc-800/50">
                            <FieldWithTooltip name="pgd">pgd</FieldWithTooltip>
                            <span className="text-amber-400">{formatHex(process.mm.pgd)}</span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-zinc-800/50">
                            <FieldWithTooltip name="mmap">mmap (vma count)</FieldWithTooltip>
                            <span className="text-cyan-400">{process.mm.vmas?.length || 0}</span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-zinc-800/50">
                            <FieldWithTooltip name="brkStart">brk start</FieldWithTooltip>
                            <span className="text-amber-400">{formatHex(process.mm.brkStart)}</span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-zinc-800/50">
                            <FieldWithTooltip name="brkEnd">brk end</FieldWithTooltip>
                            <span className="text-amber-400">{formatHex(process.mm.brkEnd)}</span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-zinc-800/50">
                            <FieldWithTooltip name="stackStart">stack start</FieldWithTooltip>
                            <span className="text-amber-400">{formatHex(process.mm.stackStart)}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* VMAs */}
                    {process.mm?.vmas && process.mm.vmas.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-2">
                          <Layers className="w-3 h-3" />
                          vm_area_struct list
                        </div>
                        <div className="space-y-2">
                          {process.mm.vmas.map((vma, idx) => (
                            <div
                              key={idx}
                              className="p-2 bg-zinc-900/50 border border-zinc-800 rounded-lg text-[10px] font-mono"
                            >
                              <div className="flex justify-between text-zinc-400 mb-1">
                                <span>{vma.label || `vma[${idx}]`}</span>
                                <span className="text-amber-400">{formatVmaFlags(vma.vmFlags)}</span>
                              </div>
                              <div className="text-[9px] text-zinc-600">
                                {formatHex(vma.vmStart)} - {formatHex(vma.vmEnd)}
                              </div>
                              {vma.vmFile && (
                                <div className="text-[9px] text-zinc-600 truncate">
                                  {vma.vmFile}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Files */}
                    {process.files?.fdTable && (
                      <div>
                        <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-2">
                          <FileText className="w-3 h-3" />
                          files_struct
                        </div>
                        <div className="space-y-1">
                          {process.files.fdTable.map((fd) => (
                            <div
                              key={fd.fd}
                              className="flex items-center gap-2 text-[10px] font-mono py-1 border-b border-zinc-800/50"
                            >
                              <span className="w-6 text-zinc-600">fd{fd.fd}</span>
                              <span className="text-emerald-400 truncate flex-grow">{fd.path}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* CPU Context */}
                    {process.cpuContext && (
                      <div>
                        <div className="flex items-center gap-2 text-xs text-zinc-500 uppercase tracking-widest mb-2">
                          <Cpu className="w-3 h-3" />
                          cpu_context (registers)
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-[10px] font-mono">
                          {['rip', 'rsp', 'rbp', 'rax', 'rbx', 'rcx', 'rdx', 'rsi', 'rdi'].map(reg => (
                            <div key={reg} className="flex justify-between py-0.5">
                              <FieldWithTooltip name={reg} className="text-zinc-600">{reg}</FieldWithTooltip>
                              <span className="text-indigo-400 truncate ml-1">
                                {formatHex(process.cpuContext[reg])}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-8 text-zinc-600">
                    <Box className="w-12 h-12 mx-auto mb-4 opacity-30" />
                    <p className="text-sm">Select a process to inspect</p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-3 border-t border-zinc-800 bg-zinc-900/50">
                <div className="text-[10px] text-zinc-600 text-center">
                  Based on Linux kernel data structures
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};

export default StructInspector;

