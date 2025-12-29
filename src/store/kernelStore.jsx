/**
 * Kernel Store - React Context-based state management
 *
 * This provides reactive state management for the kernel simulation,
 * using React's Context and hooks instead of Zustand.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import simulation from '../engine/simulation';

// Create context
const KernelContext = createContext(null);

// Provider component
export function KernelProvider({ children }) {
  const [state, setState] = useState(() => simulation.getState());
  const [events, setEvents] = useState([]);
  const [selectedPid, setSelectedPid] = useState(null);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Subscribe to simulation state changes
  useEffect(() => {
    const unsubscribe = simulation.subscribe((newState) => {
      setState(newState);

      // Auto-select first process if none selected
      if (!selectedPid && newState.processes.length > 0) {
        setSelectedPid(newState.processes[0].pid);
      }
    });

    return unsubscribe;
  }, [selectedPid]);

  // Subscribe to events for logging
  useEffect(() => {
    const unsubscribe = simulation.subscribeToEvents((event) => {
      setEvents(prev => [event, ...prev].slice(0, 100)); // Keep last 100 events
    });

    return unsubscribe;
  }, []);

  // Simulation controls
  const loadScenario = useCallback((scenario) => {
    setEvents([]);
    simulation.loadScenario(scenario);
    if (scenario.initialState?.processes?.[0]) {
      setSelectedPid(scenario.initialState.processes[0].pid);
    }
  }, []);

  const step = useCallback(() => simulation.step(), []);
  const play = useCallback((speed) => simulation.play(speed), []);
  const pause = useCallback(() => simulation.pause(), []);
  const reset = useCallback(() => {
    setEvents([]);
    simulation.reset();
  }, []);
  const seek = useCallback((index) => {
    // Clear events when seeking (they'll be replayed by the simulation)
    setEvents([]);
    simulation.seek(index);
  }, []);
  const setSpeed = useCallback((speed) => simulation.setSpeed(speed), []);

  // Derived state
  const selectedProcess = state.processes.find(p => p.pid === selectedPid);
  const currentProcess = state.processes.find(p => p.pid === state.scheduler.currentPid);

  const value = {
    // State
    state,
    events,
    selectedPid,
    selectedProcess,
    currentProcess,
    selectedAddress,
    zoomLevel,

    // Selection actions
    setSelectedPid,
    setSelectedAddress,
    setZoomLevel,

    // Simulation controls
    loadScenario,
    step,
    play,
    pause,
    reset,
    seek,
    setSpeed,

    // Convenience getters
    isPlaying: state.isPlaying,
    playSpeed: state.playSpeed,
    currentEventIndex: state.currentEventIndex,
    totalEvents: state.totalEvents,
    scenarioId: state.scenarioId,
    scenarioName: state.scenarioName,

    // Get current event from the events array (events are stored newest first)
    currentEvent: events.length > 0 ? events[0] : null,
  };

  return (
    <KernelContext.Provider value={value}>
      {children}
    </KernelContext.Provider>
  );
}

// Hook to use kernel state
export function useKernel() {
  const context = useContext(KernelContext);
  if (!context) {
    throw new Error('useKernel must be used within a KernelProvider');
  }
  return context;
}

// Hook to get selected process
export function useSelectedProcess() {
  const { selectedProcess } = useKernel();
  return selectedProcess;
}

// Hook to get physical memory state
export function usePhysicalMemory() {
  const { state } = useKernel();
  return state.physicalMemory;
}

// Hook to get scheduler state
export function useScheduler() {
  const { state } = useKernel();
  return state.scheduler;
}

// Hook to get all processes
export function useProcesses() {
  const { state } = useKernel();
  return state.processes;
}

// Hook to get event log
export function useEventLog() {
  const { events } = useKernel();
  return events;
}

export default KernelProvider;

