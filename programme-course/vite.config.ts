import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import paquet from './package.json' with { type: 'json' };

export default defineConfig({
  base: './',
  plugins: [react()],
  define: { __VERSION__: JSON.stringify(paquet.version) },
  build: { target: 'es2020', assetsInlineLimit: 0 },
  test: { include: ['tests/**/*.test.ts'] },
});
