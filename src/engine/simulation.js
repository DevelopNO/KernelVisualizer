/**
 * Kernel Simulation Engine
 *
 * This is the heart of the visualizer - it manages kernel state,
 * executes scenarios, and emits events for the UI to react to.
 */

import * as Events from './events';

// Default simulation state
const createInitialState = () => ({
  // Process table (simplified task_struct)
  processes: new Map(),

  // Physical memory simulation
  physicalMemory: {
    totalFrames: 256, // 1MB with 4KB pages
    frames: Array(256).fill(null).map((_, i) => ({
      pfn: i,           // Physical frame number
      owner: null,      // pid or 'kernel'
      flags: 0,
      refCount: 0,
      mappedVpn: null,  // Virtual page number if mapped
    })),
    freeList: [],       // Buddy allocator free lists by order
  },

  // Scheduler state
  scheduler: {
    currentPid: null,
    runQueue: [],
    waitQueues: new Map(), // reason -> [pids]
    tickCount: 0,
    timeSlice: 10,
  },

  // TLB simulation
  tlb: new Map(), // vpn -> { pfn, flags, pid }

  // Global kernel state
  nextPid: 1,
  nextFd: 3, // 0,1,2 are stdin/stdout/stderr
});

class SimulationEngine {
  constructor() {
    this.state = createInitialState();
    this.timeline = [];
    this.currentEventIndex = -1;
    this.scenario = null;
    this.isPlaying = false;
    this.playSpeed = 1;
    this.playInterval = null;
    this.subscribers = new Set();
    this.eventSubscribers = new Set();

    // Initialize free list (simple version - all frames free initially)
    this.initializeFreeList();
  }

  initializeFreeList() {
    // Simple free list - just track free frame indices
    const freeFrames = [];
    for (let i = 16; i < this.state.physicalMemory.totalFrames; i++) {
      freeFrames.push(i);
    }
    // Reserve first 16 frames for "kernel"
    for (let i = 0; i < 16; i++) {
      this.state.physicalMemory.frames[i].owner = 'kernel';
      this.state.physicalMemory.frames[i].refCount = 1;
    }
    this.state.physicalMemory.freeList = freeFrames;
  }

  // Subscribe to state changes
  subscribe(handler) {
    this.subscribers.add(handler);
    return () => this.subscribers.delete(handler);
  }

  // Subscribe to events (for logging/animation)
  subscribeToEvents(handler) {
    this.eventSubscribers.add(handler);
    return () => this.eventSubscribers.delete(handler);
  }

  notifySubscribers() {
    const state = this.getState();
    this.subscribers.forEach(handler => handler(state));
  }

  notifyEventSubscribers(event) {
    this.eventSubscribers.forEach(handler => handler(event));
  }

  // Get current state (serializable snapshot)
  getState() {
    return {
      processes: Array.from(this.state.processes.entries()).map(([pid, proc]) => ({
        ...proc,
        pid,
      })),
      physicalMemory: {
        ...this.state.physicalMemory,
        freeCount: this.state.physicalMemory.freeList.length,
      },
      scheduler: {
        ...this.state.scheduler,
        waitQueues: Array.from(this.state.scheduler.waitQueues.entries()),
      },
      tlb: Array.from(this.state.tlb.entries()),
      currentEventIndex: this.currentEventIndex,
      totalEvents: this.scenario?.events?.length || 0,
      isPlaying: this.isPlaying,
      playSpeed: this.playSpeed,
      scenarioId: this.scenario?.id,
      scenarioName: this.scenario?.name,
    };
  }

  // Load a scenario
  loadScenario(scenario) {
    this.pause();
    this.scenario = scenario;
    this.timeline = [];
    this.currentEventIndex = -1;

    // Reset to initial state from scenario
    this.state = createInitialState();
    this.initializeFreeList();

    if (scenario.initialState) {
      this.applyInitialState(scenario.initialState);
    }

    this.notifySubscribers();
  }

  applyInitialState(initialState) {
    if (initialState.processes) {
      initialState.processes.forEach(proc => {
        // Deep clone the process to avoid sharing references to Maps and arrays
        // This is critical for VMAs and their pages Maps - they must be fresh copies
        const clonedProc = {
          ...proc,
          mm: proc.mm ? {
            ...proc.mm,
            vmas: proc.mm.vmas ? proc.mm.vmas.map(vma => ({
              ...vma,
              // Create a fresh Map for pages - copy entries if they exist
              pages: vma.pages ? new Map(vma.pages) : new Map(),
            })) : [],
          } : {
            pgd: null,
            vmas: [],
            brkStart: 0x555555558000n,
            brkEnd: 0x555555558000n,
            stackStart: 0x7fffffffe000n,
          },
          files: proc.files ? {
            ...proc.files,
            fdTable: proc.files.fdTable ? [...proc.files.fdTable] : [],
          } : {
            fdTable: [
              { fd: 0, path: '/dev/stdin', flags: Events.VM_READ },
              { fd: 1, path: '/dev/stdout', flags: Events.VM_WRITE },
              { fd: 2, path: '/dev/stderr', flags: Events.VM_WRITE },
            ],
          },
          cpuContext: proc.cpuContext ? { ...proc.cpuContext } : {
            rip: 0n,
            rsp: 0x7fffffffe000n,
            rbp: 0n,
            rax: 0n, rbx: 0n, rcx: 0n, rdx: 0n,
            rsi: 0n, rdi: 0n,
            r8: 0n, r9: 0n, r10: 0n, r11: 0n,
            r12: 0n, r13: 0n, r14: 0n, r15: 0n,
            rflags: 0n,
          },
        };

        this.state.processes.set(proc.pid, clonedProc);
        if (proc.pid >= this.state.nextPid) {
          this.state.nextPid = proc.pid + 1;
        }
      });
    }

    if (initialState.scheduler) {
      // Deep clone scheduler state to avoid sharing Map references
      this.state.scheduler = {
        ...this.state.scheduler,
        ...initialState.scheduler,
        waitQueues: initialState.scheduler.waitQueues
          ? new Map(initialState.scheduler.waitQueues)
          : new Map(),
      };
    }
  }

  // Execute next event in scenario
  step() {
    if (!this.scenario || !this.scenario.events) return null;

    if (this.currentEventIndex >= this.scenario.events.length - 1) {
      this.pause();
      return null;
    }

    this.currentEventIndex++;
    const eventDef = this.scenario.events[this.currentEventIndex];
    const event = this.executeEvent(eventDef);

    if (event) {
      this.timeline.push(event);
      this.notifyEventSubscribers(event);
    }

    this.notifySubscribers();
    return event;
  }

  // Execute a specific event and update state
  executeEvent(eventDef) {
    const event = Events.createEvent(
      eventDef.type,
      eventDef.payload || {},
      eventDef.description || ''
    );

    switch (eventDef.type) {
      case Events.PROCESS_CREATE:
        this.handleProcessCreate(eventDef.payload);
        break;
      case Events.PROCESS_EXIT:
        this.handleProcessExit(eventDef.payload);
        break;
      case Events.PROCESS_STATE_CHANGE:
        this.handleProcessStateChange(eventDef.payload);
        break;
      case Events.MMAP_CALL:
        this.handleMmap(eventDef.payload);
        break;
      case Events.BRK_CALL:
        this.handleBrk(eventDef.payload);
        break;
      case Events.PAGE_FAULT:
        this.handlePageFault(eventDef.payload);
        break;
      case Events.PAGE_ALLOC:
        this.handlePageAlloc(eventDef.payload);
        break;
      case Events.PAGE_FREE:
        this.handlePageFree(eventDef.payload);
        break;
      case Events.MUNMAP_CALL:
        this.handleMunmap(eventDef.payload);
        break;
      case Events.CONTEXT_SWITCH:
        this.handleContextSwitch(eventDef.payload);
        break;
      case Events.TIMER_TICK:
        this.handleTimerTick(eventDef.payload);
        break;
      case Events.SYSCALL_ENTER:
        this.handleSyscallEnter(eventDef.payload);
        break;
      case Events.SYSCALL_EXIT:
        this.handleSyscallExit(eventDef.payload);
        break;
      case Events.FILE_OPEN:
        this.handleFileOpen(eventDef.payload);
        break;
      default:
        console.warn('Unknown event type:', eventDef.type);
    }

    return event;
  }

  // Event handlers
  handleProcessCreate(payload) {
    const { pid, ppid, comm, mm } = payload;

    // Deep clone mm to avoid mutating the scenario's event payload
    // This is critical for seek/replay to work correctly
    const clonedMm = mm ? {
      ...mm,
      vmas: mm.vmas ? mm.vmas.map(vma => ({
        ...vma,
        pages: vma.pages ? new Map(vma.pages) : new Map(),
      })) : [],
    } : {
      pgd: null,
      vmas: [],
      brkStart: 0x555555558000n,
      brkEnd: 0x555555558000n,
      stackStart: 0x7fffffffe000n,
    };

    const process = {
      pid,
      ppid: ppid || 0,
      comm: comm || 'unknown',
      state: Events.TASK_RUNNING,
      mm: clonedMm,
      files: {
        fdTable: [
          { fd: 0, path: '/dev/stdin', flags: Events.VM_READ },
          { fd: 1, path: '/dev/stdout', flags: Events.VM_WRITE },
          { fd: 2, path: '/dev/stderr', flags: Events.VM_WRITE },
        ],
      },
      cpuContext: {
        rip: 0n,
        rsp: 0x7fffffffe000n,
        rbp: 0n,
        rax: 0n, rbx: 0n, rcx: 0n, rdx: 0n,
        rsi: 0n, rdi: 0n,
        r8: 0n, r9: 0n, r10: 0n, r11: 0n,
        r12: 0n, r13: 0n, r14: 0n, r15: 0n,
        rflags: 0n,
      },
      timeSliceRemaining: this.state.scheduler.timeSlice,
      vruntime: 0,
    };

    this.state.processes.set(pid, process);

    // Add to run queue (avoid duplicates)
    if (!this.state.scheduler.runQueue.includes(pid)) {
      this.state.scheduler.runQueue.push(pid);
    }

    if (pid >= this.state.nextPid) {
      this.state.nextPid = pid + 1;
    }
  }

  handleProcessExit(payload) {
    const { pid, exitCode } = payload;
    const process = this.state.processes.get(pid);
    if (!process) return;

    process.state = Events.TASK_ZOMBIE;
    process.exitCode = exitCode || 0;

    // Remove from run queue
    const idx = this.state.scheduler.runQueue.indexOf(pid);
    if (idx !== -1) {
      this.state.scheduler.runQueue.splice(idx, 1);
    }

    // Free allocated pages
    this.state.physicalMemory.frames.forEach((frame, pfn) => {
      if (frame.owner === pid) {
        frame.owner = null;
        frame.refCount = 0;
        frame.mappedVpn = null;
        this.state.physicalMemory.freeList.push(pfn);
      }
    });
  }

  handleProcessStateChange(payload) {
    const { pid, newState, reason } = payload;
    const process = this.state.processes.get(pid);
    if (!process) return;

    const oldState = process.state;
    process.state = newState;

    // Update scheduler queues
    if (oldState === Events.TASK_RUNNING && newState !== Events.TASK_RUNNING) {
      const idx = this.state.scheduler.runQueue.indexOf(pid);
      if (idx !== -1) {
        this.state.scheduler.runQueue.splice(idx, 1);
      }
    }

    if (newState === Events.TASK_RUNNING && oldState !== Events.TASK_RUNNING) {
      if (!this.state.scheduler.runQueue.includes(pid)) {
        this.state.scheduler.runQueue.push(pid);
      }
    }

    if (newState === Events.TASK_INTERRUPTIBLE && reason) {
      if (!this.state.scheduler.waitQueues.has(reason)) {
        this.state.scheduler.waitQueues.set(reason, []);
      }
      this.state.scheduler.waitQueues.get(reason).push(pid);
    }
  }

  handleMmap(payload) {
    const { pid, start, length, prot, flags, path } = payload;
    const process = this.state.processes.get(pid);
    if (!process) return;

    const vma = {
      vmStart: BigInt(start),
      vmEnd: BigInt(start) + BigInt(length),
      vmFlags: prot,
      vmFile: path || null,
      vmPgoff: 0n,
      pages: new Map(), // vpn -> pfn mapping (lazy allocation)
    };

    process.mm.vmas.push(vma);
    process.mm.vmas.sort((a, b) => Number(a.vmStart - b.vmStart));
  }

  handleBrk(payload) {
    const { pid, newBrk } = payload;
    const process = this.state.processes.get(pid);
    if (!process) return;

    const oldBrk = process.mm.brkEnd;
    process.mm.brkEnd = BigInt(newBrk);

    // Find or create heap VMA
    let heapVma = process.mm.vmas.find(v =>
      v.vmStart <= process.mm.brkStart && v.vmEnd >= oldBrk
    );

    if (!heapVma) {
      heapVma = {
        vmStart: process.mm.brkStart,
        vmEnd: process.mm.brkEnd,
        vmFlags: Events.VM_READ | Events.VM_WRITE,
        vmFile: null,
        label: '[heap]',
        pages: new Map(),
      };
      process.mm.vmas.push(heapVma);
    } else {
      heapVma.vmEnd = process.mm.brkEnd;
    }
  }

  handlePageFault(payload) {
    const { pid, address, write } = payload;
    const process = this.state.processes.get(pid);
    if (!process) return;

    const addr = BigInt(address);
    const vpn = addr >> 12n; // 4KB pages

    // Find VMA containing this address
    const vma = process.mm.vmas.find(v => v.vmStart <= addr && addr < v.vmEnd);
    if (!vma) {
      // Segmentation fault!
      return { fault: 'SIGSEGV', address };
    }

    // Allocate a physical frame
    if (this.state.physicalMemory.freeList.length === 0) {
      return { fault: 'OOM', address };
    }

    const pfn = this.state.physicalMemory.freeList.pop();
    const frame = this.state.physicalMemory.frames[pfn];

    // Update physical memory frame
    frame.owner = pid;
    frame.refCount = 1;
    frame.mappedVpn = vpn;
    frame.flags = Events.PAGE_PRESENT | Events.PAGE_USER;
    if (vma.vmFlags & Events.VM_WRITE) {
      frame.flags |= Events.PAGE_WRITABLE;
    }

    // Update VMA page table (virtual -> physical mapping)
    // This is the page table entry that the MMU will use for translation
    vma.pages.set(vpn, pfn);

    // Update TLB (translation cache)
    this.state.tlb.set(`${pid}:${vpn}`, { pfn, flags: frame.flags, pid });
  }

  handlePageAlloc(payload) {
    const { pid, vpn, pfn } = payload;
    const process = this.state.processes.get(pid);
    if (!process) return;

    const frame = this.state.physicalMemory.frames[pfn];
    if (frame) {
      frame.owner = pid;
      frame.refCount = 1;
      frame.mappedVpn = vpn;
      frame.flags = Events.PAGE_PRESENT | Events.PAGE_USER;

      // Remove from free list
      const idx = this.state.physicalMemory.freeList.indexOf(pfn);
      if (idx !== -1) {
        this.state.physicalMemory.freeList.splice(idx, 1);
      }

      // Update VMA page table - find the VMA containing this VPN
      const addr = BigInt(vpn) << 12n;
      const vma = process.mm.vmas.find(v => v.vmStart <= addr && addr < v.vmEnd);
      if (vma) {
        vma.pages.set(vpn, pfn);
      }

      // Update TLB
      this.state.tlb.set(`${pid}:${vpn}`, { pfn, flags: frame.flags, pid });
    }
  }

  handlePageFree(payload) {
    const { pid, vpn, pfn } = payload;
    const process = this.state.processes.get(pid);

    if (pfn !== undefined && pfn !== null) {
      const frame = this.state.physicalMemory.frames[pfn];
      if (frame) {
        // Free the physical frame
        frame.owner = null;
        frame.refCount = 0;
        frame.mappedVpn = null;
        frame.flags = 0;

        // Add back to free list
        if (!this.state.physicalMemory.freeList.includes(pfn)) {
          this.state.physicalMemory.freeList.push(pfn);
        }
      }
    }

    // Update VMA page table - remove the mapping
    if (process) {
      const addr = BigInt(vpn) << 12n;
      const vma = process.mm.vmas.find(v => v.vmStart <= addr && addr < v.vmEnd);
      if (vma && vma.pages) {
        vma.pages.delete(vpn);
      }

      // Remove from TLB
      this.state.tlb.delete(`${pid}:${vpn}`);
    }
  }

  handleMunmap(payload) {
    const { pid, start, length } = payload;
    const process = this.state.processes.get(pid);
    if (!process) return;

    const startAddr = BigInt(start);
    const endAddr = startAddr + BigInt(length);

    // Find and remove the VMA
    const vmaIndex = process.mm.vmas.findIndex(v =>
      v.vmStart === startAddr && v.vmEnd === endAddr
    );

    if (vmaIndex !== -1) {
      const vma = process.mm.vmas[vmaIndex];

      // Free all pages in this VMA
      if (vma.pages) {
        for (const [vpn, pfn] of vma.pages.entries()) {
          const frame = this.state.physicalMemory.frames[pfn];
          if (frame) {
            frame.owner = null;
            frame.refCount = 0;
            frame.mappedVpn = null;
            frame.flags = 0;

            // Add back to free list
            if (!this.state.physicalMemory.freeList.includes(pfn)) {
              this.state.physicalMemory.freeList.push(pfn);
            }
          }

          // Remove from TLB
          this.state.tlb.delete(`${pid}:${vpn}`);
        }
      }

      // Remove the VMA
      process.mm.vmas.splice(vmaIndex, 1);
    }
  }

  handleContextSwitch(payload) {
    const { from, to, reason } = payload;

    // Save context of 'from' process (simulated)
    // Note: In Linux, TASK_RUNNING means "runnable" - either on CPU or in run queue
    // We don't change state, just track who's currently on CPU via scheduler.currentPid
    const fromProcess = this.state.processes.get(from);
    if (fromProcess) {
      fromProcess.timeSliceRemaining = 0;
      // Keep in run queue if still runnable (not blocked/exited)
      if (fromProcess.state === Events.TASK_RUNNING) {
        // Ensure it's in run queue but not duplicated
        if (!this.state.scheduler.runQueue.includes(from)) {
          this.state.scheduler.runQueue.push(from);
        }
      }
    }

    // Restore context of 'to' process
    const toProcess = this.state.processes.get(to);
    if (toProcess) {
      toProcess.timeSliceRemaining = this.state.scheduler.timeSlice;
    }

    // Update current pid - this is who's actually ON the CPU
    this.state.scheduler.currentPid = to;

    // Flush TLB (simplified - in reality only user entries)
    this.state.tlb.clear();
  }

  handleTimerTick(payload) {
    this.state.scheduler.tickCount++;

    const currentPid = this.state.scheduler.currentPid;
    if (currentPid) {
      const process = this.state.processes.get(currentPid);
      if (process) {
        process.timeSliceRemaining--;
        process.vruntime++;
      }
    }
  }

  handleSyscallEnter(payload) {
    const { pid, syscall, args } = payload;
    const process = this.state.processes.get(pid);
    if (process) {
      process.inSyscall = syscall;
      process.syscallArgs = args;
    }
  }

  handleSyscallExit(payload) {
    const { pid, returnValue } = payload;
    const process = this.state.processes.get(pid);
    if (process) {
      process.inSyscall = null;
      process.syscallArgs = null;
      process.cpuContext.rax = BigInt(returnValue || 0);
    }
  }

  handleFileOpen(payload) {
    const { pid, path, flags } = payload;
    const process = this.state.processes.get(pid);
    if (!process) return;

    const fd = this.state.nextFd++;
    process.files.fdTable.push({ fd, path, flags });
    process.cpuContext.rax = BigInt(fd);
  }

  // Playback controls
  play(speed = 1) {
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.playSpeed = speed;

    const interval = Math.max(100, 1000 / speed);
    this.playInterval = setInterval(() => {
      const event = this.step();
      if (!event) {
        this.pause();
      }
    }, interval);

    this.notifySubscribers();
  }

  pause() {
    this.isPlaying = false;
    if (this.playInterval) {
      clearInterval(this.playInterval);
      this.playInterval = null;
    }
    this.notifySubscribers();
  }

  reset() {
    this.pause();
    if (this.scenario) {
      this.loadScenario(this.scenario);
    }
  }

  seek(eventIndex) {
    if (!this.scenario) return;

    // Clamp eventIndex to valid range
    const targetIndex = Math.max(-1, Math.min(eventIndex, this.scenario.events.length - 1));

    // Reset and replay up to targetIndex
    // This ensures that page tables (VMA pages), physical memory frames,
    // and TLB are all kept in sync at any point in the simulation timeline
    this.pause();
    this.state = createInitialState();
    this.initializeFreeList();
    this.timeline = [];
    this.currentEventIndex = -1;

    if (this.scenario.initialState) {
      this.applyInitialState(this.scenario.initialState);
    }

    // Replay events up to and including targetIndex
    // Each event handler updates both page tables and physical memory consistently
    while (this.currentEventIndex < targetIndex) {
      this.step();
    }

    // Always notify subscribers after seek completes
    this.notifySubscribers();
  }

  setSpeed(speed) {
    this.playSpeed = speed;
    if (this.isPlaying) {
      this.pause();
      this.play(speed);
    }
  }
}

// Singleton instance
export const simulation = new SimulationEngine();
export default simulation;

