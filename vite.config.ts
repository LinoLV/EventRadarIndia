import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

function resolveBase(): string {
  const explicit = process.env.VITE_BASE_PATH;
  if (explicit) return explicit.endsWith('/') ? explicit : `${explicit}/`;
  const repo = process.env.GITHUB_REPOSITORY;
  if (repo) {
    const [owner, name] = repo.split('/');
    if (name && name !== `${owner}.github.io`) return `/${name}/`;
  }
  return '/';
}

const base = resolveBase();

function rootIcon(): Plugin {
  const rootIconPath = resolve(process.cwd(), 'icon.png');
  const publicIconPath = resolve(process.cwd(), 'public/icon.png');
  const useRootIcon = () => existsSync(rootIconPath) && !existsSync(publicIconPath);

  return {
    name: 'root-icon',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];
        if ((url === '/icon.png' || url === `${base}icon.png`) && useRootIcon()) {
          res.setHeader('Content-Type', 'image/png');
          res.end(readFileSync(rootIconPath));
          return;
        }
        next();
      });
    },
    closeBundle() {
      if (useRootIcon()) {
        copyFileSync(rootIconPath, resolve(process.cwd(), 'dist/icon.png'));
      }
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), rootIcon()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    fileParallelism: false,
    testTimeout: 30000,
  },
});
