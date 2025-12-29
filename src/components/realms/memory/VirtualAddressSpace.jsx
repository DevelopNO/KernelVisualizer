/**
 * VirtualAddressSpace - Live process memory layout view
 *
 * Shows the selected process's virtual address space with VMAs.
 * Supports multiple zoom levels from segment overview to individual pages.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers,
  ZoomIn,
  ZoomOut,
  ChevronRight,
  Shield,
  FileText,
  Database,
  Cpu
} from 'lucide-react';
import { useKernel, useSelectedProcess } from '../../../store/kernelStore';
import { formatVmaFlags, VM_READ, VM_WRITE, VM_EXEC, VM_GROWSDOWN } from '../../../engine/events';
import ProcessSelector from '../../layout/ProcessSelector';

const VirtualAddressSpace = () => {
  const { zoomLevel, setZoomLevel, selectedAddress, setSelectedAddress } = useKernel();
  const process = useSelectedProcess();
  const [selectedVma, setSelectedVma] = useState(null);

  if (!process) {
    return (
      <div className="h-full flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Virtual Address Space</h2>
          <ProcessSelector />
        </div>
        <div className="flex-grow flex items-center justify-center">
          <div className="text-center text-zinc-500">
            <Layers className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>Load a scenario and select a process to view its address space</p>
          </div>
        </div>
      </div>
    );
  }

  const vmas = process.mm?.vmas || [];

  // Group VMAs by type for the overview
  const getVmaType = (vma) => {
    if (vma.label?.includes('stack')) return 'stack';
    if (vma.label?.includes('heap')) return 'heap';
    if (vma.label?.includes('text')) return 'text';
    if (vma.label?.includes('data') || vma.label?.includes('bss')) return 'data';
    if (vma.vmFile) return 'mmap';
    return 'anon';
  };

  const getVmaColor = (vma) => {
    const type = getVmaType(vma);
    switch (type) {
      case 'stack': return 'bg-red-500/20 border-red-500/50';
      case 'heap': return 'bg-indigo-500/20 border-indigo-500/50';
      case 'text': return 'bg-blue-500/20 border-blue-500/50';
      case 'data': return 'bg-emerald-500/20 border-emerald-500/50';
      case 'mmap': return 'bg-pink-500/20 border-pink-500/50';
      default: return 'bg-zinc-700/20 border-zinc-600/50';
    }
  };

  const getVmaIcon = (vma) => {
    const type = getVmaType(vma);
    switch (type) {
      case 'stack': return <Layers className="w-4 h-4" />;
      case 'heap': return <Database className="w-4 h-4" />;
      case 'text': return <Cpu className="w-4 h-4" />;
      case 'data': return <Database className="w-4 h-4" />;
      case 'mmap': return <FileText className="w-4 h-4" />;
      default: return <Shield className="w-4 h-4" />;
    }
  };

  const formatAddress = (addr, short = false) => {
    const hex = typeof addr === 'bigint' ? addr.toString(16) : Number(addr).toString(16);
    if (short && hex.length > 8) {
      return '0x' + hex.slice(0, 4) + '..' + hex.slice(-4);
    }
    return '0x' + hex;
  };

  const getVmaSize = (vma) => {
    const size = Number(vma.vmEnd - vma.vmStart);
    if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    if (size >= 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${size} B`;
  };

  const getPageCount = (vma) => {
    return vma.pages?.size || 0;
  };

  const getTotalPages = (vma) => {
    return Number(vma.vmEnd - vma.vmStart) / 4096;
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Virtual Address Space</h2>
          <p className="text-sm text-zinc-500 mt-1">
            Process <span className="font-mono text-indigo-400">{process.comm}</span> (PID {process.pid})
          </p>
        </div>

        <div className="flex items-center gap-4">
          <ProcessSelector />
        </div>
      </div>

      {/* Breadcrumbs */}
      {(selectedVma || selectedAddress) && (
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => { setSelectedVma(null); setZoomLevel(1); }}
            className="text-indigo-400 hover:text-indigo-300"
          >
            Memory
          </button>
          {selectedVma && (
            <>
              <ChevronRight className="w-3 h-3 text-zinc-600" />
              <button
                onClick={() => { setSelectedAddress(null); setZoomLevel(2); }}
                className="text-indigo-400 hover:text-indigo-300"
              >
                {selectedVma.label || formatAddress(selectedVma.vmStart)}
              </button>
            </>
          )}
          {selectedAddress && (
            <>
              <ChevronRight className="w-3 h-3 text-zinc-600" />
              <span className="text-zinc-400 font-mono">
                {formatAddress(selectedAddress)}
              </span>
            </>
          )}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-grow flex gap-6 overflow-hidden">
        {/* Memory Bar Visualization */}
        <div className="w-72 flex flex-col">
          <div className="text-[10px] text-zinc-600 font-mono mb-2 text-right">
            HIGH (0x7fff...)
          </div>

          <div className="flex-grow flex flex-col bg-zinc-950 border border-zinc-800 rounded-2xl p-2 gap-1 overflow-hidden relative">
            {/* Sort VMAs by address descending (high addresses at top, low at bottom) */}
            {(() => {
              // Sort VMAs: stack first (high address), then others by descending address
              const sortedVmas = [...vmas].sort((a, b) => {
                // Stack should always be at top (highest address)
                const aIsStack = a.label?.toLowerCase().includes('stack');
                const bIsStack = b.label?.toLowerCase().includes('stack');
                if (aIsStack && !bIsStack) return -1;
                if (!aIsStack && bIsStack) return 1;
                // For others, sort by address descending (higher addresses first = at top)
                return Number(b.vmStart) - Number(a.vmStart);
              });

              // Check if there's a significant gap (for unmapped region visualization)
              const hasStackGap = sortedVmas.some(v => v.label?.toLowerCase().includes('stack')) &&
                                  sortedVmas.some(v => !v.label?.toLowerCase().includes('stack'));

              return (
                <AnimatePresence>
                  {sortedVmas.map((vma, idx) => {
                    const isSelected = selectedVma === vma;
                    const type = getVmaType(vma);
                    const isStack = vma.label?.toLowerCase().includes('stack');

                    return (
                      <React.Fragment key={idx}>
                        <motion.button
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: idx * 0.05 }}
                          onClick={() => {
                            setSelectedVma(vma);
                          }}
                          className={`relative rounded-xl border p-3 text-left transition-all ${getVmaColor(vma)} ${
                            isSelected ? 'ring-2 ring-white/30 scale-[1.02]' : 'hover:scale-[1.01]'
                          }`}
                          style={{
                            minHeight: type === 'stack' ? '70px' : type === 'heap' ? '50px' : '45px',
                          }}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {getVmaIcon(vma)}
                            <span className="text-[10px] font-bold uppercase tracking-tight text-white/80">
                              {vma.label || type}
                            </span>
                          </div>
                          <div className="text-[9px] font-mono text-zinc-400">
                            {formatVmaFlags(vma.vmFlags)}
                          </div>
                        </motion.button>
                        {/* Show gap after stack */}
                        {isStack && hasStackGap && idx < sortedVmas.length - 1 && (
                          <div className="flex-grow min-h-[60px] border-2 border-dashed border-zinc-800/50 rounded-xl flex items-center justify-center my-1">
                            <span className="text-[10px] text-zinc-700 bg-zinc-950 px-2">
                              Unmapped Region
                            </span>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </AnimatePresence>
              );
            })()}
          </div>

          <div className="text-[10px] text-zinc-600 font-mono mt-2 text-right">
            LOW (0x5555...)
          </div>
        </div>

        {/* VMA Details Panel */}
        <div className="flex-grow flex flex-col gap-4 overflow-y-auto">
          {selectedVma ? (
            <VMADetail vma={selectedVma} process={process} />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {vmas.map((vma, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  onClick={() => {
                    setSelectedVma(vma);
                    setZoomLevel(2);
                  }}
                  className={`p-4 rounded-xl border cursor-pointer transition-all hover:scale-[1.01] ${getVmaColor(vma)}`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    {getVmaIcon(vma)}
                    <span className="font-bold text-white">
                      {vma.label || getVmaType(vma)}
                    </span>
                    <span className="text-xs px-2 py-0.5 bg-zinc-900/50 rounded text-zinc-400">
                      {getVmaSize(vma)}
                    </span>
                  </div>

                  <div className="space-y-2 text-[10px]">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-zinc-500 mb-0.5">Start</div>
                        <div className="font-mono text-zinc-300 text-[9px] truncate" title={formatAddress(vma.vmStart)}>
                          {formatAddress(vma.vmStart, true)}
                        </div>
                      </div>
                      <div className="text-zinc-600 shrink-0">→</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-zinc-500 mb-0.5">End</div>
                        <div className="font-mono text-zinc-300 text-[9px] truncate" title={formatAddress(vma.vmEnd)}>
                          {formatAddress(vma.vmEnd, true)}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <div>
                        <div className="text-zinc-500 mb-0.5">Perms</div>
                        <div className="font-mono text-amber-400">{formatVmaFlags(vma.vmFlags)}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500 mb-0.5">Pages</div>
                        <div className="font-mono text-emerald-400">
                          {getPageCount(vma)} / {getTotalPages(vma)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {vma.vmFile && (
                    <div className="mt-3 text-[10px] text-zinc-500 truncate">
                      File: <span className="text-zinc-400">{vma.vmFile}</span>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// VMA Detail View (Zoom Level 2+)
const VMADetail = ({ vma, process }) => {
  const formatAddress = (addr) => {
    if (typeof addr === 'bigint') {
      return '0x' + addr.toString(16).padStart(12, '0');
    }
    return '0x' + Number(addr).toString(16).padStart(12, '0');
  };

  const pageCount = Number(vma.vmEnd - vma.vmStart) / 4096;
  const pages = Array.from({ length: Math.min(pageCount, 64) }, (_, i) => {
    const vpn = vma.vmStart + BigInt(i * 4096);
    const pfn = vma.pages?.get(vpn >> 12n);
    return { vpn, pfn, mapped: pfn !== undefined };
  });

  return (
    <div className="space-y-6">
      {/* VMA Header */}
      <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
        <h3 className="text-lg font-bold text-white mb-4">
          vm_area_struct
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-zinc-500 mb-1">vm_start</div>
            <div className="font-mono text-indigo-400">{formatAddress(vma.vmStart)}</div>
          </div>
          <div>
            <div className="text-zinc-500 mb-1">vm_end</div>
            <div className="font-mono text-indigo-400">{formatAddress(vma.vmEnd)}</div>
          </div>
          <div>
            <div className="text-zinc-500 mb-1">vm_flags</div>
            <div className="font-mono text-amber-400">{formatVmaFlags(vma.vmFlags)}</div>
          </div>
          <div>
            <div className="text-zinc-500 mb-1">vm_file</div>
            <div className="font-mono text-emerald-400 truncate">
              {vma.vmFile || 'NULL'}
            </div>
          </div>
        </div>
      </div>

      {/* Page Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">
            Pages ({pages.filter(p => p.mapped).length} / {pageCount} mapped)
          </h4>
          <div className="flex gap-4 text-[10px]">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-emerald-500/50 border border-emerald-500"></div>
              <span className="text-zinc-400">Mapped</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-zinc-800 border border-zinc-700 border-dashed"></div>
              <span className="text-zinc-400">Not Mapped</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-8 md:grid-cols-16 gap-1 p-4 bg-zinc-950 border border-zinc-800 rounded-xl">
          {pages.map((page, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.01 }}
              className={`aspect-square rounded flex items-center justify-center text-[8px] font-mono cursor-pointer transition-all hover:scale-110 ${
                page.mapped
                  ? 'bg-emerald-500/30 border border-emerald-500/50 text-emerald-300'
                  : 'bg-zinc-900 border border-zinc-800 border-dashed text-zinc-700'
              }`}
              title={`VPN: ${formatAddress(page.vpn)}\nPFN: ${page.pfn ?? 'unmapped'}`}
            >
              {page.mapped ? page.pfn : '·'}
            </motion.div>
          ))}

          {pageCount > 64 && (
            <div className="col-span-full text-center text-zinc-600 text-xs py-2">
              ... and {pageCount - 64} more pages
            </div>
          )}
        </div>
      </div>

      {/* Struct representation */}
      <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
        <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-widest mb-3">
          Kernel Struct
        </h4>
        <pre className="text-[11px] font-mono text-zinc-400 overflow-x-auto">
{`struct vm_area_struct {
    unsigned long vm_start = ${formatAddress(vma.vmStart)};
    unsigned long vm_end   = ${formatAddress(vma.vmEnd)};
    vm_flags_t vm_flags    = ${vma.vmFlags} /* ${formatVmaFlags(vma.vmFlags)} */;
    struct file *vm_file   = ${vma.vmFile ? `"${vma.vmFile}"` : 'NULL'};
    /* ... */
};`}
        </pre>
      </div>
    </div>
  );
};

export default VirtualAddressSpace;

