import { defineConfig } from 'vitest/config';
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

export default defineConfig({
  base,
  plugins: [react()],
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
