import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

function syncServiceWorkerVersion(version: string) {
  return {
    name: 'sync-sw-version',
    closeBundle() {
      const swDist = resolve('dist/sw.js');
      try {
        const raw = readFileSync(swDist, 'utf8');
        const next = raw.replace(/__APP_VERSION__/g, version);
        writeFileSync(swDist, next, 'utf8');
      } catch {
        // Ignore if dist/sw.js is absent during non-build modes
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [syncServiceWorkerVersion(pkg.version)],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
