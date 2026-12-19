import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {readFileSync} from 'node:fs';
import path from 'path';
import {defineConfig} from 'vite';
import {githubPagesBase} from './vite.base';

/*
 * The app's version, read from the one place it is written down. Inlined at
 * build time rather than imported, so the whole of package.json — scripts,
 * dependency names and versions — does not end up in the shipped bundle.
 */
const {version} = JSON.parse(
  readFileSync(path.resolve(__dirname, 'package.json'), 'utf8'),
);

export default defineConfig(() => {
  return {
    base: githubPagesBase() ?? './',
    define: {
      __APP_VERSION__: JSON.stringify(version),
    },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Set DISABLE_HMR=true to turn HMR and file watching off.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
