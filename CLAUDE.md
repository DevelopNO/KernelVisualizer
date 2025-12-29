# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A Linux kernel internals visualizer built with React. Simulates and visualizes memory management, process states, and scheduler behavior through interactive scenarios.

## Commands

- `npm run dev` - Start development server (Vite)
- `npm run build` - Build for production

No test framework is configured.

## Architecture

### Core Data Flow

```
Scenarios (src/scenarios/) → SimulationEngine (src/engine/) → KernelStore (src/store/) → React Components
```

1. **SimulationEngine** (`src/engine/simulation.js`): Singleton that manages kernel state (processes, physical memory, scheduler, TLB). Processes events from scenarios and maintains timeline for playback/seek. State uses Maps internally but exports serializable snapshots.

2. **Events** (`src/engine/events.js`): Defines event types (PROCESS_CREATE, PAGE_FAULT, CONTEXT_SWITCH, etc.) and kernel constants (process states like TASK_RUNNING, VMA flags like VM_READ, page flags like PAGE_PRESENT).

3. **KernelStore** (`src/store/kernelStore.jsx`): React Context provider that wraps SimulationEngine. Provides `useKernel()` hook and specialized hooks (`usePhysicalMemory()`, `useScheduler()`, `useProcesses()`, `useSelectedProcess()`).

4. **Scenarios** (`src/scenarios/`): Define initial state and event sequences. Each scenario exports `{ id, name, description, events[], initialState }`. Events have `{ type, payload, description }`.

### UI Structure

- **Realms**: Top-level visualization categories (Memory, Process, Scheduler)
- **Views**: Specific visualizations within realms (e.g., Memory realm has VirtualAddressSpace, PageTableWalker, PhysicalMemory)
- **Layout components** (`src/components/layout/`): ControlBar (playback), ProcessSelector, StructInspector, ScenarioInfo
- **Realm components** (`src/components/realms/`): Organized by realm (memory/, process/, scheduler/)

### Key Concepts

- **VMA (Virtual Memory Area)**: Regions in process address space with `vmStart`, `vmEnd`, `vmFlags`, `pages` Map (vpn→pfn)
- **Physical frames**: Array of 256 frames (4KB each), first 16 reserved for kernel
- **Process state**: Mirrors Linux (TASK_RUNNING, TASK_INTERRUPTIBLE, TASK_ZOMBIE, etc.)
- **TLB**: Maps `"${pid}:${vpn}"` → `{ pfn, flags, pid }`

### Adding New Scenarios

Create file in `src/scenarios/` following existing patterns. Must export scenario object and add to `src/scenarios/index.js`. Events are processed sequentially by SimulationEngine.

### Adding New Event Types

1. Add constant to `src/engine/events.js`
2. Add handler method in `SimulationEngine.executeEvent()` and `handle*()` method in `src/engine/simulation.js`
