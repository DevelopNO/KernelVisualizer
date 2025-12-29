/**
 * Scenario 01: Hello World
 *
 * The simplest scenario - a process starts, runs, and exits.
 * Introduces: process creation, basic memory layout, process exit.
 */

import * as Events from '../engine/events';

export default {
  id: 'hello-world',
  name: 'Hello World',
  description: 'Watch a simple process start, run, and exit. See the basic memory layout every process gets. The kernel creates a new task_struct, sets up the virtual address space with text/data/bss/stack segments, then schedules it to run.',
  difficulty: 'beginner',
  concepts: ['process creation', 'virtual address space', 'memory segments', 'process exit'],

  // Source code the process is "running"
  code: `#include <stdio.h>

int main() {
    // This line triggers a write() syscall
    printf("Hello, World!\\n");

    // Returning calls exit(0)
    return 0;
}`,

  // Initial kernel state
  initialState: {
    processes: [],
    scheduler: {
      currentPid: null,
      runQueue: [],
      waitQueues: [],
      tickCount: 0,
    },
  },

  // Sequence of events
  events: [
    {
      type: Events.PROCESS_CREATE,
      description: 'Kernel creates new process from executable',
      payload: {
        pid: 1,
        ppid: 0,
        comm: 'hello',
        mm: {
          pgd: 0x1000n,
          vmas: [
            {
              vmStart: 0x555555554000n,
              vmEnd: 0x555555555000n,
              vmFlags: Events.VM_READ | Events.VM_EXEC,
              vmFile: '/bin/hello',
              label: '[text]',
              pages: new Map(),
            },
            {
              vmStart: 0x555555555000n,
              vmEnd: 0x555555556000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE,
              vmFile: '/bin/hello',
              label: '[data]',
              pages: new Map(),
            },
            {
              vmStart: 0x555555556000n,
              vmEnd: 0x555555557000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE,
              vmFile: null,
              label: '[bss]',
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
      },
    },
    {
      type: Events.CONTEXT_SWITCH,
      description: 'Scheduler picks the new process to run',
      payload: {
        from: null,
        to: 1,
        reason: 'First process ready',
      },
    },
    {
      type: Events.PAGE_FAULT,
      description: 'CPU accesses code page - not yet in physical memory',
      payload: {
        pid: 1,
        address: 0x555555554000n,
        write: false,
      },
    },
    {
      type: Events.PAGE_FAULT,
      description: 'Process accesses stack - triggers page fault',
      payload: {
        pid: 1,
        address: 0x7fffffffe000n,
        write: true,
      },
    },
    {
      type: Events.SYSCALL_ENTER,
      description: 'Process calls write() to print "Hello, World!"',
      payload: {
        pid: 1,
        syscall: 'write',
        args: { fd: 1, buf: 'Hello, World!\\n', count: 14 },
      },
    },
    {
      type: Events.SYSCALL_EXIT,
      description: 'write() syscall returns',
      payload: {
        pid: 1,
        returnValue: 14,
      },
    },
    {
      type: Events.SYSCALL_ENTER,
      description: 'Process calls exit(0)',
      payload: {
        pid: 1,
        syscall: 'exit',
        args: { status: 0 },
      },
    },
    {
      type: Events.PROCESS_EXIT,
      description: 'Process terminates, resources freed',
      payload: {
        pid: 1,
        exitCode: 0,
      },
    },
  ],
};

