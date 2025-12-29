/**
 * Scenario 04: Context Switch
 *
 * Deep dive into what happens during a context switch.
 * Introduces: register save/restore, CR3 switch, TLB flush, scheduler.
 */

import * as Events from '../engine/events';

export default {
  id: 'context-switch',
  name: 'Context Switch',
  description: 'Watch the CPU save one process and restore another. When a timer interrupt fires, the kernel saves the current process state and restores another. The CR3 register is updated to point to the new page tables.',
  difficulty: 'intermediate',
  concepts: ['context switch', 'registers', 'CR3', 'TLB', 'scheduler', 'time slice'],

  code: `// Two processes running concurrently
// (conceptual - actual kernel code is in assembly)

// Process A
void process_A() {
    while (1) {
        do_work_A();
        // Timer interrupt here! →
        // 1. Save regs to kernel stack
        // 2. Switch to process B's stack
        // 3. Load CR3 with B's page tables
        // 4. Restore B's registers
    }
}

// Process B
void process_B() {
    while (1) {
        do_work_B();
        // Timer interrupt → switch back to A
    }
}`,

  initialState: {
    processes: [
      {
        pid: 1,
        ppid: 0,
        comm: 'process_A',
        state: Events.TASK_RUNNING,
        mm: {
          pgd: 0x1000n,
          vmas: [
            {
              vmStart: 0x555555554000n,
              vmEnd: 0x555555558000n,
              vmFlags: Events.VM_READ | Events.VM_EXEC,
              vmFile: '/bin/process_a',
              label: '[text]',
              pages: new Map(),
            },
            {
              vmStart: 0x7ffffffde000n,
              vmEnd: 0x7ffffffff000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE | Events.VM_GROWSDOWN,
              vmFile: null,
              label: '[stack]',
              pages: new Map(),
            },
          ],
          brkStart: 0x555555558000n,
          brkEnd: 0x555555558000n,
          stackStart: 0x7fffffffe000n,
        },
        cpuContext: {
          rip: 0x555555554100n,
          rsp: 0x7fffffffe000n,
          rbp: 0x7fffffffe100n,
          rax: 100n,
          rbx: 200n,
          rcx: 300n,
          rdx: 400n,
          rsi: 0n, rdi: 0n,
          r8: 0n, r9: 0n, r10: 0n, r11: 0n, r12: 0n, r13: 0n, r14: 0n, r15: 0n,
          rflags: 0x202n,
        },
        timeSliceRemaining: 1,
        vruntime: 50,
      },
      {
        pid: 2,
        ppid: 0,
        comm: 'process_B',
        state: Events.TASK_RUNNING,
        mm: {
          pgd: 0x2000n,
          vmas: [
            {
              vmStart: 0x555555554000n,
              vmEnd: 0x555555558000n,
              vmFlags: Events.VM_READ | Events.VM_EXEC,
              vmFile: '/bin/process_b',
              label: '[text]',
              pages: new Map(),
            },
            {
              vmStart: 0x7ffffffde000n,
              vmEnd: 0x7ffffffff000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE | Events.VM_GROWSDOWN,
              vmFile: null,
              label: '[stack]',
              pages: new Map(),
            },
          ],
          brkStart: 0x555555558000n,
          brkEnd: 0x555555558000n,
          stackStart: 0x7fffffffe000n,
        },
        cpuContext: {
          rip: 0x555555554200n,
          rsp: 0x7fffffffe500n,
          rbp: 0x7fffffffe600n,
          rax: 999n,
          rbx: 888n,
          rcx: 777n,
          rdx: 666n,
          rsi: 0n, rdi: 0n,
          r8: 0n, r9: 0n, r10: 0n, r11: 0n, r12: 0n, r13: 0n, r14: 0n, r15: 0n,
          rflags: 0x202n,
        },
        timeSliceRemaining: 10,
        vruntime: 30,
      },
    ],
    scheduler: {
      currentPid: 1,
      runQueue: [1, 2],
      tickCount: 99,
    },
  },

  events: [
    {
      type: Events.TIMER_TICK,
      description: 'Timer interrupt fires - time to check if we need to switch',
      payload: {},
    },
    {
      type: Events.PROCESS_STATE_CHANGE,
      description: 'Process A time slice exhausted, marked for reschedule',
      payload: {
        pid: 1,
        newState: Events.TASK_RUNNING,
        reason: 'Time slice expired',
      },
    },
    {
      type: Events.CONTEXT_SWITCH,
      description: 'Context switch: Save A\'s registers, load B\'s registers, switch CR3',
      payload: {
        from: 1,
        to: 2,
        reason: 'Time slice expired',
        savedContext: {
          rip: 0x555555554100n,
          rsp: 0x7fffffffe000n,
          rax: 100n,
          rbx: 200n,
        },
        restoredContext: {
          rip: 0x555555554200n,
          rsp: 0x7fffffffe500n,
          rax: 999n,
          rbx: 888n,
        },
        cr3Change: {
          from: 0x1000n,
          to: 0x2000n,
        },
      },
    },
    {
      type: Events.TIMER_TICK,
      description: 'Process B runs for a tick',
      payload: {},
    },
    {
      type: Events.TIMER_TICK,
      description: 'Process B continues running',
      payload: {},
    },
    {
      type: Events.SYSCALL_ENTER,
      description: 'Process B makes a blocking syscall (read from slow device)',
      payload: {
        pid: 2,
        syscall: 'read',
        args: { fd: 0, count: 100 },
      },
    },
    {
      type: Events.PROCESS_STATE_CHANGE,
      description: 'Process B blocks waiting for I/O',
      payload: {
        pid: 2,
        newState: Events.TASK_INTERRUPTIBLE,
        reason: 'waiting_for_io',
      },
    },
    {
      type: Events.CONTEXT_SWITCH,
      description: 'Scheduler switches to Process A (only runnable process)',
      payload: {
        from: 2,
        to: 1,
        reason: 'Process blocked on I/O',
      },
    },
    {
      type: Events.TIMER_TICK,
      description: 'Process A runs',
      payload: {},
    },
    {
      type: Events.TIMER_TICK,
      description: 'Process A continues',
      payload: {},
    },
    {
      type: Events.PROCESS_WAKE,
      description: 'I/O complete! Interrupt wakes Process B',
      payload: {
        pid: 2,
        reason: 'I/O completed',
      },
    },
    {
      type: Events.PROCESS_STATE_CHANGE,
      description: 'Process B back to runnable state',
      payload: {
        pid: 2,
        newState: Events.TASK_RUNNING,
        reason: 'I/O completed',
      },
    },
    {
      type: Events.SYSCALL_EXIT,
      description: 'read() syscall returns to Process B',
      payload: {
        pid: 2,
        returnValue: 50,
      },
    },
  ],
};

