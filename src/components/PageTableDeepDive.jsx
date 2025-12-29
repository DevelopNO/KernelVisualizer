import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Grid, Search, ArrowRight, Database, ShieldAlert } from 'lucide-react';

const PAGE_SIZE = 4096;
const VIRTUAL_PAGES = [
  { vpn: 0, addr: '0x0000', label: 'Code', status: 'mapped', frame: 12 },
  { vpn: 1, addr: '0x1000', label: 'Data', status: 'mapped', frame: 5 },
  { vpn: 2, addr: '0x2000', label: 'Heap', status: 'mapped', frame: 89 },
  { vpn: 3, addr: '0x3000', label: 'Stack', status: 'mapped', frame: 102 },
  { vpn: 4, addr: '0x4000', label: 'Unused', status: 'unmapped', frame: null },
  { vpn: 5, addr: '0x5000', label: 'Unused', status: 'unmapped', frame: null },
];

const PageTableDeepDive = () => {
  const [selectedVpn, setSelectedVpn] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);

  const handleTranslate = (vpn) => {
    setSelectedVpn(vpn);
    setIsTranslating(true);
    setTimeout(() => setIsTranslating(false), 800);
  };

  const selectedPage = VIRTUAL_PAGES.find(p => p.vpn === selectedVpn);

  return (
    <div className="flex flex-col gap-8 h-full">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-white">Stage 4: Page Table Deep Dive</h2>
        <p className="text-zinc-400 max-w-2xl">
          The CPU and OS work together to map <b>Virtual Addresses</b> to <b>Physical RAM</b>. 
          The Page Table is the map that tells the hardware where each page lives in physical memory.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 flex-grow overflow-hidden">
        {/* Virtual Address Space */}
        <div className="lg:col-span-4 flex flex-col gap-4">
           <div className="flex items-center gap-2 text-zinc-500 uppercase tracking-widest text-[10px] font-bold">
              <Grid className="w-3 h-3" /> Virtual Pages
           </div>
           <div className="space-y-2">
             {VIRTUAL_PAGES.map((page) => (
               <button
                 key={page.vpn}
                 onClick={() => handleTranslate(page.vpn)}
                 className={`w-full p-4 rounded-xl border transition-all text-left flex justify-between items-center group ${
                   selectedVpn === page.vpn 
                    ? 'bg-indigo-600/20 border-indigo-500 text-white' 
                    : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                 }`}
               >
                 <div className="flex flex-col">
                   <span className="text-[10px] font-mono opacity-50">VPN: {page.vpn} ({page.addr})</span>
                   <span className="text-sm font-bold uppercase">{page.label}</span>
                 </div>
                 <Search className={`w-4 h-4 transition-transform ${selectedVpn === page.vpn ? 'scale-110 text-indigo-400' : 'group-hover:translate-x-1'}`} />
               </button>
             ))}
           </div>
        </div>

        {/* Translation Animation */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center relative">
          <div className="w-[1px] h-full bg-zinc-900 absolute left-1/2 -z-10" />
          
          <AnimatePresence mode="wait">
            {selectedPage && (
              <motion.div 
                key={selectedPage.vpn}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel p-6 w-full space-y-6 z-10"
              >
                <div className="flex flex-col items-center gap-2 text-center">
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">MMU Translation</div>
                  <div className="flex items-center gap-4 text-xl font-mono">
                    <span className="text-indigo-400">{selectedPage.addr}</span>
                    <ArrowRight className="w-6 h-6 text-zinc-700" />
                    <span className={selectedPage.status === 'mapped' ? 'text-emerald-400' : 'text-red-400'}>
                      {selectedPage.status === 'mapped' ? `Frame ${selectedPage.frame}` : 'PAGE FAULT'}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: isTranslating ? '100%' : '100%' }}
                      transition={{ duration: 0.8 }}
                      className={`h-full ${selectedPage.status === 'mapped' ? 'bg-indigo-500' : 'bg-red-500'}`}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] uppercase font-bold text-zinc-600">
                    <span>Virtual</span>
                    <span>{isTranslating ? 'Translating...' : 'Complete'}</span>
                    <span>Physical</span>
                  </div>
                </div>

                {selectedPage.status === 'unmapped' && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex gap-3">
                    <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
                    <p className="text-[11px] text-red-200">
                      <b>Segmentation Fault!</b> This virtual page is not mapped to physical memory. Accessing this address would crash the process.
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Physical RAM Frames */}
        <div className="lg:col-span-4 flex flex-col gap-4">
           <div className="flex items-center gap-2 text-zinc-500 uppercase tracking-widest text-[10px] font-bold">
              <Database className="w-3 h-3" /> Physical Frames
           </div>
           <div className="grid grid-cols-4 gap-2 flex-grow overflow-y-auto max-h-[500px] p-1 custom-scrollbar">
             {Array.from({ length: 120 }).map((_, i) => {
               const isMapped = VIRTUAL_PAGES.some(p => p.frame === i);
               const isSelected = selectedPage?.frame === i;
               
               return (
                 <motion.div
                   key={i}
                   animate={{ 
                     scale: isSelected ? 1.1 : 1,
                     backgroundColor: isSelected ? '#6366f1' : isMapped ? '#3f3f46' : '#09090b'
                   }}
                   className={`aspect-square rounded border border-zinc-900 flex items-center justify-center text-[8px] font-mono ${
                     isSelected ? 'z-20 border-white shadow-lg' : 'text-zinc-700'
                   }`}
                 >
                   {i}
                 </motion.div>
               );
             })}
           </div>
        </div>
      </div>
    </div>
  );
};

export default PageTableDeepDive;
