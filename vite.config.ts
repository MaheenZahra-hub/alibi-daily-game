import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { builtinModules } from 'node:module';

export default defineConfig(({ mode }) => {
  if (mode === 'server') {
    return {
      ssr: { noExternal: true },
      build: {
        emptyOutDir: false,
        ssr: 'src/server/index.ts',
        outDir: 'dist/server',
        target: 'node22',
        rollupOptions: {
          external: [...builtinModules, ...builtinModules.map((m) => `node:${m}`)],
          output: {
            format: 'cjs',
            entryFileNames: 'index.cjs',
            inlineDynamicImports: true,
          },
        },
      },
    };
  }

  return {
    root: 'src/client',
    plugins: [react(), tailwindcss()],
    build: {
      outDir: '../../dist/client',
      emptyOutDir: true,
    },
  };
});
