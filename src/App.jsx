/**
 * Kernel Visualizer - Main Application
 *
 * A comprehensive Linux kernel internals explorer with:
 * - Live simulation of kernel state
 * - Memory management visualization
 * - Process and scheduler views
 * - Interactive scenarios
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cpu,
  Layers,
  Activity,
  HardDrive,
  Calendar,
  RefreshCw,
  Database,
  Terminal
} from 'lucide-react';

// Store and simulation
import { KernelProvider, useKernel } from './store/kernelStore';
import { scenarios } from './scenarios';

// Layout components
import ControlBar from './components/layout/ControlBar';
import ProcessSelector from './components/layout/ProcessSelector';
import StructInspector from './components/layout/StructInspector';
import ScenarioInfo from './components/layout/ScenarioInfo';

// Realm components
import VirtualAddressSpace from './components/realms/memory/VirtualAddressSpace';
import PageTableWalker from './components/realms/memory/PageTableWalker';
import PhysicalMemory from './components/realms/memory/PhysicalMemory';
import ProcessStateView from './components/realms/process/ProcessStateView';
import ContextSwitchView from './components/realms/process/ContextSwitchView';
import SchedulerView from './components/realms/scheduler/SchedulerView';

// Shared components
import EventLog from './components/shared/EventLog';

// Navigation items
const REALMS = [
  {
    id: 'memory',
    name: 'Memory',
    icon: HardDrive,
    color: 'indigo',
    views: [
      { id: 'vas', name: 'Virtual Address Space', component: VirtualAddressSpace },
      { id: 'pagetable', name: 'Page Table Walker', component: PageTableWalker },
      { id: 'physical', name: 'Physical Memory', component: PhysicalMemory },
    ]
  },
  {
    id: 'process',
    name: 'Process',
    icon: Cpu,
    color: 'emerald',
    views: [
      { id: 'states', name: 'Process States', component: ProcessStateView },
      { id: 'context', name: 'Context Switch', component: ContextSwitchView },
    ]
  },
  {
    id: 'scheduler',
    name: 'Scheduler',
    icon: Calendar,
    color: 'amber',
    views: [
      { id: 'overview', name: 'Scheduler View', component: SchedulerView },
    ]
  },
];

// Main App Content (inside provider)
const AppContent = () => {
  const { loadScenario, state } = useKernel();
  const [currentRealm, setCurrentRealm] = useState('memory');
  const [currentView, setCurrentView] = useState('vas');
  const [showEventLog, setShowEventLog] = useState(false);
  const [focusedComponent, setFocusedComponent] = useState(null); // 'eventlog' | null

  // Load default scenario on mount
  useEffect(() => {
    if (scenarios.length > 0 && !state.scenarioId) {
      loadScenario(scenarios[0]);
    }
  }, []);

  const realm = REALMS.find(r => r.id === currentRealm);
  const view = realm?.views.find(v => v.id === currentView);
  const ViewComponent = view?.component;

  const getColorClasses = (color, isActive) => {
    const colors = {
      indigo: isActive
        ? 'bg-indigo-600/20 text-indigo-400 border-indigo-500/30'
        : 'hover:bg-indigo-600/10 text-zinc-500 hover:text-indigo-400',
      emerald: isActive
        ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
        : 'hover:bg-emerald-600/10 text-zinc-500 hover:text-emerald-400',
      amber: isActive
        ? 'bg-amber-600/20 text-amber-400 border-amber-500/30'
        : 'hover:bg-amber-600/10 text-zinc-500 hover:text-amber-400',
    };
    return colors[color] || colors.indigo;
  };

  return (
    <div className="min-h-screen flex flex-col font-inter select-none bg-zinc-950 text-zinc-300">
      {/* Top Control Bar */}
      <ControlBar />

      <div className="flex-grow flex overflow-hidden">
        {/* Left Sidebar - Realm Navigation */}
        <aside className="w-64 border-r border-zinc-900 bg-zinc-950/80 flex flex-col shrink-0">
          {/* Logo */}
          <div className="p-4 border-b border-zinc-900">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Terminal className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-white">
                  Kernel Visualizer
                </h1>
                <div className="text-[10px] text-zinc-500">
                  Linux Internals Explorer
                </div>
              </div>
            </div>
          </div>

          {/* Realm Navigation */}
          <nav className="flex-grow p-3 space-y-1 overflow-y-auto">
            {REALMS.map((r) => {
              const isActive = currentRealm === r.id;
              const Icon = r.icon;

              return (
                <div key={r.id}>
                  <button
                    onClick={() => {
                      setCurrentRealm(r.id);
                      setCurrentView(r.views[0].id);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                      getColorClasses(r.color, isActive)
                    } ${isActive ? 'border' : 'border border-transparent'}`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-semibold">{r.name}</span>
                  </button>

                  {/* Sub-views */}
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="ml-7 mt-1 space-y-0.5"
                    >
                      {r.views.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => setCurrentView(v.id)}
                          className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors ${
                            currentView === v.id
                              ? 'bg-white/5 text-white'
                              : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
                          }`}
                        >
                          {v.name}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Event Log Toggle */}
          <div className="p-3 border-t border-zinc-900">
            <button
              onClick={() => setShowEventLog(!showEventLog)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                showEventLog
                  ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5 border border-transparent'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span className="text-sm font-semibold">Event Log</span>
            </button>
          </div>

          {/* Legend */}
          <div className="p-4 border-t border-zinc-900">
            <div className="text-[10px] font-bold text-zinc-600 uppercase mb-2">
              Quick Reference
            </div>
            <div className="space-y-1.5 text-[10px]">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded bg-indigo-500"></div>
                <span className="text-zinc-500">Memory / User Space</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded bg-orange-500"></div>
                <span className="text-zinc-500">Kernel Space</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded bg-emerald-500"></div>
                <span className="text-zinc-500">Running / Mapped</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-grow flex flex-col overflow-hidden relative">
          {/* Background Grid */}
          <div
            className="absolute inset-0 opacity-[0.02] pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(to right, #fff 1px, transparent 1px),
                linear-gradient(to bottom, #fff 1px, transparent 1px)
              `,
              backgroundSize: '40px 40px',
            }}
          />

          {/* Content Area */}
          <div className="relative flex-grow flex overflow-hidden">
            {/* Main View */}
            <div className="flex-grow overflow-y-auto p-6 lg:p-8">
              {/* Scenario Info Panel */}
              <ScenarioInfo />

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${currentRealm}-${currentView}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  {ViewComponent ? (
                    <ViewComponent />
                  ) : (
                    <div className="h-full flex items-center justify-center text-zinc-600">
                      <div className="text-center">
                        <Database className="w-16 h-16 mx-auto mb-4 opacity-30" />
                        <p>Select a view from the sidebar</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Struct Inspector Panel */}
            <StructInspector />
          </div>

          {/* Event Log (Bottom Panel) */}
          <AnimatePresence>
            {showEventLog && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: 200 }}
                exit={{ height: 0 }}
                className="border-t border-zinc-800 bg-zinc-950 overflow-hidden"
              >
                <EventLog
                  maxHeight="180px"
                  onFocusToggle={() => setFocusedComponent(focusedComponent === 'eventlog' ? null : 'eventlog')}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Focused Component Overlay */}
      <AnimatePresence>
        {focusedComponent === 'eventlog' && (
          <EventLog
            isFocused={true}
            onFocusToggle={() => setFocusedComponent(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Root App with Provider
const App = () => {
  return (
    <KernelProvider>
      <AppContent />
    </KernelProvider>
  );
};

export default App;
