import { beforeEach } from 'vitest';
import { resetStore } from '../src/data/store';

// Ogni test parte dai dati del seed.
beforeEach(() => {
  resetStore();
});
