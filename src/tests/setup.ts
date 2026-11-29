// Vitest setup file
import '@testing-library/react';

// Polyfill performance.now if missing in test runner
if (typeof performance === 'undefined') {
  (globalThis as any).performance = {
    now: () => Date.now(),
  };
}
