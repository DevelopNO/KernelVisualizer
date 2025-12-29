export const SYSCALL_STEPS = [
  {
    line: 0,
    syscall: "Initial State",
    desc: "Memory is empty. No heap segments allocated yet.",
    log: "Kernel: Process started. Virtual address space initialized.",
    heap: [],
    mapped: [],
    freeList: []
  },
  {
    line: 1,
    syscall: "sbrk(1024)",
    desc: "Increasing the program data segment (heap). This creates 1024 bytes of raw memory.",
    log: "brk: 0x555555554000 -> 0x555555554400 (+1024 bytes)",
    heap: [
      { id: 'raw', size: 1024, status: 'unallocated', metadata: false }
    ],
    mapped: [],
    freeList: []
  },
  {
    line: 2,
    syscall: "p1 = malloc(256)",
    desc: "Allocating 256 bytes. A header is added to track the block size and usage.",
    log: "malloc: Found 1024B raw chunk. Carving 256B + Header.",
    heap: [
      { id: 'p1', size: 256, status: 'used', metadata: true, pBit: 1 },
      { id: 'rem', size: 768, status: 'unallocated', metadata: false }
    ],
    mapped: [],
    freeList: []
  },
  {
    line: 3,
    syscall: "p2 = malloc(300)",
    desc: "Allocating another 300 bytes. Added header for management.",
    log: "malloc: Found 768B raw chunk. Carving 300B + Header.",
    heap: [
      { id: 'p1', size: 256, status: 'used', metadata: true, pBit: 1 },
      { id: 'p2', size: 300, status: 'used', metadata: true, pBit: 1 },
      { id: 'rem', size: 468, status: 'unallocated', metadata: false }
    ],
    mapped: [],
    freeList: []
  },
  {
    line: 4,
    syscall: "free(p1)",
    desc: "Marking p1 as free and adding it to the free list.",
    log: "free: Block at 0x555555554000 marked as FREE.",
    heap: [
      { id: 'p1', size: 256, status: 'free', metadata: true, pBit: 1, footer: true },
      { id: 'p2', size: 300, status: 'used', metadata: true, pBit: 0 },
      { id: 'rem', size: 468, status: 'unallocated', metadata: false }
    ],
    mapped: [],
    freeList: [{ addr: "0x4000", size: 256 }]
  },
  {
    line: 5,
    syscall: "p3 = malloc(100)",
    desc: "Splitting p1's 256B free chunk to fit a 100B request. Remaining 156B stays free.",
    log: "malloc: splitting 256B chunk into 100B (Used) and 156B (Free).",
    heap: [
      { id: 'p3', size: 100, status: 'used', metadata: true, pBit: 1 },
      { id: 'f_rem', size: 156, status: 'free', metadata: true, pBit: 1, footer: true },
      { id: 'p2', size: 300, status: 'used', metadata: true, pBit: 0 },
      { id: 'rem', size: 468, status: 'unallocated', metadata: false }
    ],
    mapped: [],
    freeList: [{ addr: "0x4064", size: 156 }]
  },
  {
    line: 6,
    syscall: "mmap(4096)",
    desc: "Requesting a large page (4096B) from the kernel directly. This goes to the mapping segment.",
    log: "mmap: Allocated 4096B at 0x7ffff7ff0000 (Anonymous Mapping).",
    heap: [
      { id: 'p3', size: 100, status: 'used', metadata: true, pBit: 1 },
      { id: 'f_rem', size: 156, status: 'free', metadata: true, pBit: 1, footer: true },
      { id: 'p2', size: 300, status: 'used', metadata: true, pBit: 0 },
      { id: 'rem', size: 468, status: 'unallocated', metadata: false }
    ],
    mapped: [
      { id: 'm1', size: 4096, addr: '0x7ffff7ff0000', label: 'Mapped Page' }
    ],
    freeList: [{ addr: "0x4064", size: 156 }]
  },
  {
    line: 7,
    syscall: "free(p2)",
    desc: "p2 is freed. It sees the previous 156B block is free and coalesces with it.",
    log: "free: Coalescing 300B (p2) with preceding 156B (f_rem). New chunk: 456B.",
    heap: [
      { id: 'p3', size: 100, status: 'used', metadata: true, pBit: 1 },
      { id: 'coalesced', size: 456, status: 'free', metadata: true, pBit: 1, footer: true },
      { id: 'rem', size: 468, status: 'unallocated', metadata: false }
    ],
    mapped: [
      { id: 'm1', size: 4096, addr: '0x7ffff7ff0000', label: 'Mapped Page' }
    ],
    freeList: [{ addr: "0x4064", size: 456 }]
  },
  {
    line: 8,
    syscall: "munmap(m1)",
    desc: "Unmapping the 4096B region. The memory is returned to the kernel.",
    log: "munmap: Region at 0x7ffff7ff0000 released.",
    heap: [
      { id: 'p3', size: 100, status: 'used', metadata: true, pBit: 1 },
      { id: 'coalesced', size: 456, status: 'free', metadata: true, pBit: 1, footer: true },
      { id: 'rem', size: 468, status: 'unallocated', metadata: false }
    ],
    mapped: [],
    freeList: [{ addr: "0x4064", size: 456 }]
  }
];

export const CODE_LINES = [
  "void *p, *p2, *p3, *large;",
  "sbrk(1024); // Request initial heap",
  "p1 = malloc(256);",
  "p2 = malloc(300);",
  "free(p1);",
  "p3 = malloc(100); // Reuse split chunk",
  "large = mmap(0, 4096, ...);",
  "free(p2); // Coalesce with p1-rem",
  "munmap(large, 4096);",
];
