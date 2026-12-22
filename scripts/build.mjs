import { existsSync } from 'node:fs';
import { copyFile, mkdir, rm } from 'node:fs/promises';
import { build } from 'vite';

await rm('dist', { recursive: true, force: true });
await build();
await build({
  configFile: false,
  publicDir: false,
  build: {
    target: 'es2022',
    outDir: 'dist/server',
    lib: { entry: 'worker/index.ts', formats: ['es'], fileName: () => 'index.js' },
  },
});
if (existsSync('.openai/hosting.json')) {
  await mkdir('dist/.openai', { recursive: true });
  await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');
}
