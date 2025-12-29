/**
 * PageTableWalker - 4-level page table translation visualization
 *
 * Shows how virtual addresses are translated to physical addresses
 * through the 4-level page table hierarchy (PGD -> PUD -> PMD -> PTE).
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ArrowRight,
  CheckCircle,
  XCircle,
  Zap,
  Database,
  AlertTriangle
} from 'lucide-react';
import { useKernel, useSelectedProcess } from '../../../store/kernelStore';
import ProcessSelector from '../../layout/ProcessSelector';

const PageTableWalker = () => {
  const { state, currentEventIndex, scenarioId } = useKernel();
  const process = useSelectedProcess();

  const [inputAddress, setInputAddress] = useState('0x555555554000');
  const [translationState, setTranslationState] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [tlbHit, setTlbHit] = useState(false);

  // Clear cached translation when simulation state changes (step/seek/scenario change)
  useEffect(() => {
    setTranslationState(null);
    setTlbHit(false);
    setIsAnimating(false);
  }, [currentEventIndex, scenarioId]);

  // Parse a virtual address into its components
  const parseVirtualAddress = (addrStr) => {
    try {
      const addr = BigInt(addrStr);
      return {
        full: addr,
        // 4-level paging: 9 bits each for PGD, PUD, PMD, PTE, 12 bits offset
        pgdIndex: Number((addr >> 39n) & 0x1FFn),
        pudIndex: Number((addr >> 30n) & 0x1FFn),
        pmdIndex: Number((addr >> 21n) & 0x1FFn),
        pteIndex: Number((addr >> 12n) & 0x1FFn),
        offset: Number(addr & 0xFFFn),
      };
    } catch {
      return null;
    }
  };

  const handleTranslate = () => {
    if (!process) return;

    const parsed = parseVirtualAddress(inputAddress);
    if (!parsed) return;

    setIsAnimating(true);
    setTranslationState(null);
    setTlbHit(false);

    // Check TLB first
    const vpn = parsed.full >> 12n;
    const tlbKey = `${process.pid}:${vpn}`;
    const tlbEntry = state.tlb.find(([key]) => key === tlbKey);

    if (tlbEntry) {
      // TLB hit!
      setTlbHit(true);
      setTimeout(() => {
        setTranslationState({
          success: true,
          parsed,
          pfn: tlbEntry[1].pfn,
          physicalAddress: BigInt(tlbEntry[1].pfn) * 4096n + BigInt(parsed.offset),
          stages: [],
          tlbHit: true,
        });
        setIsAnimating(false);
      }, 500);
      return;
    }

    // Simulate page table walk with animation
    const stages = ['pgd', 'pud', 'pmd', 'pte'];
    let currentStage = 0;

    const animateStage = () => {
      if (currentStage < stages.length) {
        setTranslationState(prev => ({
          ...prev,
          parsed,
          currentStage: stages[currentStage],
          stages: stages.slice(0, currentStage + 1),
        }));
        currentStage++;
        setTimeout(animateStage, 400);
      } else {
        // Check if page is actually mapped
        const vma = process.mm?.vmas?.find(v =>
          v.vmStart <= parsed.full && parsed.full < v.vmEnd
        );

        const pfn = vma?.pages?.get(vpn);

        if (pfn !== undefined) {
          setTranslationState({
            success: true,
            parsed,
            pfn,
            physicalAddress: BigInt(pfn) * 4096n + BigInt(parsed.offset),
            stages,
            tlbHit: false,
          });
        } else {
          setTranslationState({
            success: false,
            parsed,
            error: vma ? 'Page not present (demand paging)' : 'No VMA - Segmentation Fault!',
            stages,
            tlbHit: false,
          });
        }
        setIsAnimating(false);
      }
    };

    setTimeout(animateStage, 200);
  };

  const formatHex = (n, bits) => {
    const hex = n.toString(16).toUpperCase();
    const chars = Math.ceil(bits / 4);
    return hex.padStart(chars, '0');
  };

  if (!process) {
    return (
      <div className="h-full flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Page Table Walker</h2>
          <ProcessSelector />
        </div>
        <div className="flex-grow flex items-center justify-center">
          <div className="text-center text-zinc-500">
            <Database className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>Load a scenario and select a process to translate addresses</p>
          </div>
        </div>
      </div>
    );
  }

  const parsed = parseVirtualAddress(inputAddress);

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Page Table Walker</h2>
          <p className="text-sm text-zinc-500 mt-1">
            4-level page table translation for <span className="font-mono text-indigo-400">{process.comm}</span>
          </p>
        </div>
        <ProcessSelector />
      </div>

      {/* Address Input */}
      <div className="flex items-center gap-4">
        <div className="flex-grow relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={inputAddress}
            onChange={(e) => setInputAddress(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleTranslate()}
            placeholder="Enter virtual address (e.g., 0x555555554000)"
            className="w-full pl-10 pr-4 py-3 bg-zinc-900 border border-zinc-700 rounded-xl text-white font-mono placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <button
          onClick={handleTranslate}
          disabled={isAnimating || !parsed}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-700 text-white font-bold rounded-xl transition-colors"
        >
          Translate
        </button>
      </div>

      {/* Address Breakdown */}
      {parsed && (
        <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
          <div className="text-xs text-zinc-500 mb-3">Virtual Address Breakdown (48-bit)</div>
          <div className="flex items-stretch gap-1 font-mono text-xs">
            <div className={`flex-1 p-2 rounded text-center ${
              translationState?.currentStage === 'pgd' || translationState?.stages?.includes('pgd')
                ? 'bg-purple-500/30 border border-purple-500 text-purple-300'
                : 'bg-zinc-800 text-zinc-400'
            }`}>
              <div className="text-[10px] text-zinc-500 mb-1">PGD [47:39]</div>
              <div>{formatHex(parsed.pgdIndex, 9)}</div>
            </div>
            <div className={`flex-1 p-2 rounded text-center ${
              translationState?.currentStage === 'pud' || translationState?.stages?.includes('pud')
                ? 'bg-blue-500/30 border border-blue-500 text-blue-300'
                : 'bg-zinc-800 text-zinc-400'
            }`}>
              <div className="text-[10px] text-zinc-500 mb-1">PUD [38:30]</div>
              <div>{formatHex(parsed.pudIndex, 9)}</div>
            </div>
            <div className={`flex-1 p-2 rounded text-center ${
              translationState?.currentStage === 'pmd' || translationState?.stages?.includes('pmd')
                ? 'bg-cyan-500/30 border border-cyan-500 text-cyan-300'
                : 'bg-zinc-800 text-zinc-400'
            }`}>
              <div className="text-[10px] text-zinc-500 mb-1">PMD [29:21]</div>
              <div>{formatHex(parsed.pmdIndex, 9)}</div>
            </div>
            <div className={`flex-1 p-2 rounded text-center ${
              translationState?.currentStage === 'pte' || translationState?.stages?.includes('pte')
                ? 'bg-emerald-500/30 border border-emerald-500 text-emerald-300'
                : 'bg-zinc-800 text-zinc-400'
            }`}>
              <div className="text-[10px] text-zinc-500 mb-1">PTE [20:12]</div>
              <div>{formatHex(parsed.pteIndex, 9)}</div>
            </div>
            <div className="flex-1 p-2 rounded text-center bg-amber-500/20 border border-amber-500/50 text-amber-300">
              <div className="text-[10px] text-zinc-500 mb-1">Offset [11:0]</div>
              <div>{formatHex(parsed.offset, 12)}</div>
            </div>
          </div>
        </div>
      )}

      {/* Translation Visualization */}
      <div className="flex-grow flex flex-col gap-4">
        {/* TLB Check */}
        <div className={`p-4 rounded-xl border ${
          tlbHit
            ? 'bg-emerald-500/10 border-emerald-500/30'
            : translationState
              ? 'bg-zinc-900/50 border-zinc-800'
              : 'bg-zinc-900/30 border-zinc-800/50'
        }`}>
          <div className="flex items-center gap-3">
            <Zap className={`w-5 h-5 ${tlbHit ? 'text-emerald-400' : 'text-zinc-600'}`} />
            <div>
              <div className="text-sm font-bold text-white">TLB Lookup</div>
              <div className="text-xs text-zinc-500">
                {tlbHit
                  ? 'HIT! Translation found in TLB cache - skipping page table walk'
                  : translationState
                    ? 'MISS - Must walk page tables'
                    : 'Waiting for translation request...'}
              </div>
            </div>
            {tlbHit && (
              <CheckCircle className="w-5 h-5 text-emerald-400 ml-auto" />
            )}
          </div>
        </div>

        {/* Page Table Walk Steps */}
        {translationState && !tlbHit && (
          <div className="grid grid-cols-4 gap-3">
            {['pgd', 'pud', 'pmd', 'pte'].map((stage, idx) => {
              const isActive = translationState.stages?.includes(stage);
              const isCurrent = translationState.currentStage === stage;
              const colors = {
                pgd: 'purple',
                pud: 'blue',
                pmd: 'cyan',
                pte: 'emerald',
              };
              const color = colors[stage];

              return (
                <motion.div
                  key={stage}
                  initial={{ opacity: 0.3, y: 10 }}
                  animate={{
                    opacity: isActive ? 1 : 0.3,
                    y: isActive ? 0 : 10,
                    scale: isCurrent ? 1.02 : 1,
                  }}
                  className={`p-4 rounded-xl border text-center ${
                    isActive
                      ? `bg-${color}-500/20 border-${color}-500/50`
                      : 'bg-zinc-900/30 border-zinc-800'
                  }`}
                  style={{
                    backgroundColor: isActive ? `rgb(var(--${color}-500) / 0.2)` : undefined,
                  }}
                >
                  <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-2">
                    Level {idx + 1}
                  </div>
                  <div className={`text-lg font-bold uppercase ${isActive ? 'text-white' : 'text-zinc-600'}`}>
                    {stage}
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1">
                    Index: {parsed && parsed[`${stage}Index`]}
                  </div>
                  {isActive && idx < 3 && (
                    <ArrowRight className="w-4 h-4 text-zinc-600 mx-auto mt-2" />
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Result */}
        <AnimatePresence>
          {translationState && !isAnimating && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-6 rounded-xl border ${
                translationState.success
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-red-500/10 border-red-500/30'
              }`}
            >
              <div className="flex items-center gap-3 mb-4">
                {translationState.success ? (
                  <CheckCircle className="w-6 h-6 text-emerald-400" />
                ) : (
                  <XCircle className="w-6 h-6 text-red-400" />
                )}
                <div className="text-lg font-bold text-white">
                  {translationState.success ? 'Translation Successful' : 'Translation Failed'}
                </div>
              </div>

              {translationState.success ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-zinc-500 text-xs mb-1">Virtual Address</div>
                    <div className="font-mono text-indigo-400">
                      0x{parsed.full.toString(16)}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 text-xs mb-1">Physical Frame (PFN)</div>
                    <div className="font-mono text-amber-400">
                      {translationState.pfn}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 text-xs mb-1">Page Offset</div>
                    <div className="font-mono text-cyan-400">
                      0x{parsed.offset.toString(16)}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 text-xs mb-1">Physical Address</div>
                    <div className="font-mono text-emerald-400">
                      0x{translationState.physicalAddress.toString(16)}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-red-300">
                  <AlertTriangle className="w-5 h-5" />
                  <span>{translationState.error}</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default PageTableWalker;


