/**
 * Kernel Event Types
 * These represent all the events that can occur in the kernel simulation
 */

// Process lifecycle events
export const PROCESS_CREATE = 'PROCESS_CREATE';
export const PROCESS_EXIT = 'PROCESS_EXIT';
export const PROCESS_STATE_CHANGE = 'PROCESS_STATE_CHANGE';

// Memory events
export const MMAP_CALL = 'MMAP_CALL';
export const MUNMAP_CALL = 'MUNMAP_CALL';
export const BRK_CALL = 'BRK_CALL';
export const PAGE_FAULT = 'PAGE_FAULT';
export const PAGE_ALLOC = 'PAGE_ALLOC';
export const PAGE_FREE = 'PAGE_FREE';
export const COW_FAULT = 'COW_FAULT';

// Syscall events
export const SYSCALL_ENTER = 'SYSCALL_ENTER';
export const SYSCALL_EXIT = 'SYSCALL_EXIT';

// Scheduler events
export const CONTEXT_SWITCH = 'CONTEXT_SWITCH';
export const TIMER_TICK = 'TIMER_TICK';
export const PROCESS_WAKE = 'PROCESS_WAKE';
export const PROCESS_SLEEP = 'PROCESS_SLEEP';

// File system events
export const FILE_OPEN = 'FILE_OPEN';
export const FILE_CLOSE = 'FILE_CLOSE';
export const FILE_READ = 'FILE_READ';
export const FILE_WRITE = 'FILE_WRITE';

// Process states (matching Linux kernel)
export const TASK_RUNNING = 'TASK_RUNNING';
export const TASK_INTERRUPTIBLE = 'TASK_INTERRUPTIBLE';
export const TASK_UNINTERRUPTIBLE = 'TASK_UNINTERRUPTIBLE';
export const TASK_STOPPED = 'TASK_STOPPED';
export const TASK_ZOMBIE = 'TASK_ZOMBIE';
export const EXIT_DEAD = 'EXIT_DEAD';

// VMA flags (matching Linux kernel)
export const VM_READ = 0x00000001;
export const VM_WRITE = 0x00000002;
export const VM_EXEC = 0x00000004;
export const VM_SHARED = 0x00000008;
export const VM_GROWSDOWN = 0x00000100; // Stack
export const VM_GROWSUP = 0x00000200;   // Heap direction

// Page flags
export const PAGE_PRESENT = 0x001;
export const PAGE_WRITABLE = 0x002;
export const PAGE_USER = 0x004;
export const PAGE_ACCESSED = 0x020;
export const PAGE_DIRTY = 0x040;

/**
 * Create a kernel event
 */
export function createEvent(type, payload, description = '') {
  return {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type,
    payload,
    description,
    timestamp: Date.now(),
  };
}

/**
 * Format VMA flags as a permission string (rwx)
 */
export function formatVmaFlags(flags) {
  let str = '';
  str += (flags & VM_READ) ? 'r' : '-';
  str += (flags & VM_WRITE) ? 'w' : '-';
  str += (flags & VM_EXEC) ? 'x' : '-';
  if (flags & VM_SHARED) str += 's';
  return str;
}

/**
 * Format page flags as a string
 */
export function formatPageFlags(flags) {
  const parts = [];
  if (flags & PAGE_PRESENT) parts.push('P');
  if (flags & PAGE_WRITABLE) parts.push('W');
  if (flags & PAGE_USER) parts.push('U');
  if (flags & PAGE_ACCESSED) parts.push('A');
  if (flags & PAGE_DIRTY) parts.push('D');
  return parts.join('');
}


