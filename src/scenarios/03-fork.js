/**
 * Scenario 03: fork()
 *
 * Demonstrates process forking with copy-on-write semantics.
 * Introduces: fork syscall, COW pages, process cloning, task_struct creation.
 */

import * as Events from '../engine/events';

export default {
  id: 'fork',
  name: 'Process Fork',
  description: 'See how fork() creates a child process with copy-on-write page tables. The kernel clones the task_struct and page tables, but marks pages as COW. When either process writes, a page fault triggers the actual copy.',
  difficulty: 'intermediate',
  concepts: ['fork', 'copy-on-write', 'page tables', 'task_struct', 'process cloning'],

  // Source code
  code: `#include <stdio.h>
#include <unistd.h>

int shared_data = 42;

int main() {
    pid_t pid = fork();  // Clone the process

    if (pid == 0) {
        // Child process
        shared_data = 100;  // COW fault here!
        printf("Child: data = %d\\n", shared_data);
    } else {
        // Parent process
        printf("Parent: data = %d\\n", shared_data);
    }

    return 0;
}`,

  initialState: {
    processes: [
      {
        pid: 1,
        ppid: 0,
        comm: 'parent',
        state: Events.TASK_RUNNING,
        mm: {
          pgd: 0x1000n,
          vmas: [
            {
              vmStart: 0x555555554000n,
              vmEnd: 0x555555556000n,
              vmFlags: Events.VM_READ | Events.VM_EXEC,
              vmFile: '/bin/fork_demo',
              label: '[text]',
              pages: new Map([[0x555555554n, 20], [0x555555555n, 21]]),
            },
            {
              vmStart: 0x555555556000n,
              vmEnd: 0x555555558000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE,
              vmFile: '/bin/fork_demo',
              label: '[data]',
              pages: new Map([[0x555555556n, 22], [0x555555557n, 23]]),
            },
            {
              vmStart: 0x555555558000n,
              vmEnd: 0x55555555a000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE,
              vmFile: null,
              label: '[heap]',
              pages: new Map([[0x555555558n, 24], [0x555555559n, 25]]),
            },
            {
              vmStart: 0x7ffffffde000n,
              vmEnd: 0x7ffffffff000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE | Events.VM_GROWSDOWN,
              vmFile: null,
              label: '[stack]',
              pages: new Map([[0x7fffffffen, 26]]),
            },
          ],
          brkStart: 0x555555558000n,
          brkEnd: 0x55555555a000n,
          stackStart: 0x7fffffffe000n,
        },
        files: {
          fdTable: [
            { fd: 0, path: '/dev/stdin', flags: Events.VM_READ },
            { fd: 1, path: '/dev/stdout', flags: Events.VM_WRITE },
            { fd: 2, path: '/dev/stderr', flags: Events.VM_WRITE },
            { fd: 3, path: '/home/user/data.txt', flags: Events.VM_READ },
          ],
        },
        cpuContext: {
          rip: 0x555555554100n,
          rsp: 0x7fffffffe000n,
          rbp: 0x7fffffffe100n,
          rax: 0n, rbx: 42n, rcx: 0n, rdx: 0n,
          rsi: 0n, rdi: 0n,
          r8: 0n, r9: 0n, r10: 0n, r11: 0n, r12: 0n, r13: 0n, r14: 0n, r15: 0n,
          rflags: 0x202n,
        },
      },
    ],
    scheduler: {
      currentPid: 1,
      runQueue: [1],
      tickCount: 100,
    },
  },

  events: [
    {
      type: Events.SYSCALL_ENTER,
      description: 'Parent process calls fork()',
      payload: {
        pid: 1,
        syscall: 'fork',
        args: {},
      },
    },
    {
      type: Events.PROCESS_CREATE,
      description: 'Kernel creates new task_struct for child (copies parent)',
      payload: {
        pid: 2,
        ppid: 1,
        comm: 'parent', // Same name initially
        mm: {
          pgd: 0x2000n, // New page directory
          vmas: [
            {
              vmStart: 0x555555554000n,
              vmEnd: 0x555555556000n,
              vmFlags: Events.VM_READ | Events.VM_EXEC,
              vmFile: '/bin/fork_demo',
              label: '[text]',
              // COW: Points to SAME physical frames
              pages: new Map([[0x555555554n, 20], [0x555555555n, 21]]),
            },
            {
              vmStart: 0x555555556000n,
              vmEnd: 0x555555558000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE,
              vmFile: '/bin/fork_demo',
              label: '[data]',
              pages: new Map([[0x555555556n, 22], [0x555555557n, 23]]),
            },
            {
              vmStart: 0x555555558000n,
              vmEnd: 0x55555555a000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE,
              vmFile: null,
              label: '[heap]',
              pages: new Map([[0x555555558n, 24], [0x555555559n, 25]]),
            },
            {
              vmStart: 0x7ffffffde000n,
              vmEnd: 0x7ffffffff000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE | Events.VM_GROWSDOWN,
              vmFile: null,
              label: '[stack]',
              pages: new Map([[0x7fffffffen, 26]]),
            },
          ],
          brkStart: 0x555555558000n,
          brkEnd: 0x55555555a000n,
          stackStart: 0x7fffffffe000n,
        },
      },
    },
    {
      type: Events.SYSCALL_EXIT,
      description: 'fork() returns child PID (2) to parent',
      payload: {
        pid: 1,
        returnValue: 2,
      },
    },
    {
      type: Events.CONTEXT_SWITCH,
      description: 'Scheduler switches to child process',
      payload: {
        from: 1,
        to: 2,
        reason: 'New process ready',
      },
    },
    {
      type: Events.SYSCALL_EXIT,
      description: 'fork() returns 0 to child (I am the child)',
      payload: {
        pid: 2,
        returnValue: 0,
      },
    },
    {
      type: Events.PAGE_FAULT,
      description: 'Child writes to heap - triggers COW page fault!',
      payload: {
        pid: 2,
        address: 0x555555558000n,
        write: true,
      },
    },
    {
      type: Events.COW_FAULT,
      description: 'Kernel copies the page, gives child its own copy',
      payload: {
        pid: 2,
        address: 0x555555558000n,
        oldPfn: 24,
        newPfn: 30,
      },
    },
    {
      type: Events.TIMER_TICK,
      description: 'Timer interrupt',
      payload: {},
    },
    {
      type: Events.CONTEXT_SWITCH,
      description: 'Scheduler switches back to parent',
      payload: {
        from: 2,
        to: 1,
        reason: 'Time slice expired',
      },
    },
    {
      type: Events.PAGE_FAULT,
      description: 'Parent writes to same heap address - gets its own copy',
      payload: {
        pid: 1,
        address: 0x555555558000n,
        write: true,
      },
    },
  ],
};

