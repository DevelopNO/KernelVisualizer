/**
 * Scenario 02: malloc and free
 *
 * Demonstrates heap memory allocation and the brk() syscall.
 * Introduces: heap segment, brk syscall, page faults on heap access.
 */

import * as Events from '../engine/events';

export default {
  id: 'malloc-free',
  name: 'malloc() and free()',
  description: 'See how malloc requests memory from the kernel using brk(), and how pages are allocated on demand. The heap grows upward from the data segment, and pages are only allocated when first accessed.',
  difficulty: 'beginner',
  concepts: ['heap', 'brk syscall', 'demand paging', 'page faults', 'memory allocation'],

  code: `#include <stdlib.h>
#include <string.h>

int main() {
    // malloc() internally calls brk() to expand heap
    char *buffer = malloc(1024);

    // First access triggers a page fault!
    // Kernel allocates physical page on demand
    strcpy(buffer, "Hello, Heap!");

    // More allocations may reuse existing heap
    // or call brk() again if needed
    int *numbers = malloc(100 * sizeof(int));

    // free() returns memory to malloc's free list
    // (doesn't immediately return to kernel)
    free(buffer);
    free(numbers);

    return 0;
}`,

  initialState: {
    processes: [
      {
        pid: 1,
        ppid: 0,
        comm: 'malloc_demo',
        state: Events.TASK_RUNNING,
        mm: {
          pgd: 0x1000n,
          vmas: [
            {
              vmStart: 0x555555554000n,
              vmEnd: 0x555555556000n,
              vmFlags: Events.VM_READ | Events.VM_EXEC,
              vmFile: '/bin/malloc_demo',
              label: '[text]',
              pages: new Map(),
            },
            {
              vmStart: 0x555555556000n,
              vmEnd: 0x555555558000n,
              vmFlags: Events.VM_READ | Events.VM_WRITE,
              vmFile: '/bin/malloc_demo',
              label: '[data/bss]',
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
        files: {
          fdTable: [
            { fd: 0, path: '/dev/stdin', flags: Events.VM_READ },
            { fd: 1, path: '/dev/stdout', flags: Events.VM_WRITE },
            { fd: 2, path: '/dev/stderr', flags: Events.VM_WRITE },
          ],
        },
        cpuContext: {
          rip: 0x555555554000n,
          rsp: 0x7fffffffe000n,
          rbp: 0n, rax: 0n, rbx: 0n, rcx: 0n, rdx: 0n,
          rsi: 0n, rdi: 0n,
          r8: 0n, r9: 0n, r10: 0n, r11: 0n, r12: 0n, r13: 0n, r14: 0n, r15: 0n,
          rflags: 0n,
        },
      },
    ],
    scheduler: {
      currentPid: 1,
      runQueue: [1],
      tickCount: 0,
    },
  },

  events: [
    {
      type: Events.SYSCALL_ENTER,
      description: 'malloc(4096) internally calls brk() to request heap space',
      payload: {
        pid: 1,
        syscall: 'brk',
        args: { newBrk: '0x55555555c000' },
      },
    },
    {
      type: Events.BRK_CALL,
      description: 'Kernel extends the heap VMA - no physical memory allocated yet!',
      payload: {
        pid: 1,
        newBrk: 0x55555555c000n,
      },
    },
    {
      type: Events.SYSCALL_EXIT,
      description: 'brk() returns new break address',
      payload: {
        pid: 1,
        returnValue: 0x55555555c000,
      },
    },
    {
      type: Events.PAGE_FAULT,
      description: 'First write to allocated memory triggers page fault',
      payload: {
        pid: 1,
        address: 0x555555558000n,
        write: true,
      },
    },
    {
      type: Events.PAGE_FAULT,
      description: 'Writing to second page of allocation',
      payload: {
        pid: 1,
        address: 0x555555559000n,
        write: true,
      },
    },
    {
      type: Events.SYSCALL_ENTER,
      description: 'malloc(8192) - allocator needs more space',
      payload: {
        pid: 1,
        syscall: 'brk',
        args: { newBrk: '0x555555560000' },
      },
    },
    {
      type: Events.BRK_CALL,
      description: 'Kernel extends heap VMA further',
      payload: {
        pid: 1,
        newBrk: 0x555555560000n,
      },
    },
    {
      type: Events.SYSCALL_EXIT,
      description: 'brk() returns',
      payload: {
        pid: 1,
        returnValue: 0x555555560000,
      },
    },
    {
      type: Events.PAGE_FAULT,
      description: 'Accessing newly allocated region',
      payload: {
        pid: 1,
        address: 0x55555555c000n,
        write: true,
      },
    },
    {
      type: Events.TIMER_TICK,
      description: 'Timer interrupt - process continues',
      payload: {},
    },
    {
      type: Events.SYSCALL_ENTER,
      description: 'free() - memory returned to allocator (not kernel)',
      payload: {
        pid: 1,
        syscall: 'brk',
        args: { newBrk: '0x555555558000' },
      },
    },
    {
      type: Events.BRK_CALL,
      description: 'Kernel shrinks heap - pages can be reclaimed',
      payload: {
        pid: 1,
        newBrk: 0x555555558000n,
      },
    },
    {
      type: Events.SYSCALL_EXIT,
      description: 'brk() returns',
      payload: {
        pid: 1,
        returnValue: 0x555555558000,
      },
    },
  ],
};

