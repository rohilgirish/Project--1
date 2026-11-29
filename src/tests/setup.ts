// Vitest setup file
import '@testing-library/react';
import 'fake-indexeddb/auto';
import { Blob as NodeBlob } from 'buffer';

// Use Node's native Blob so structuredClone in fake-indexeddb clones and recovers Blobs authentically
if (typeof NodeBlob !== 'undefined') {
  (globalThis as any).Blob = NodeBlob;
  if (typeof window !== 'undefined') {
    (window as any).Blob = NodeBlob;
  }
}

// Polyfill performance.now if missing in test runner
if (typeof performance === 'undefined') {
  (globalThis as any).performance = {
    now: () => Date.now(),
  };
}
