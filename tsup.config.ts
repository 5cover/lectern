import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      'jsx-runtime': 'src/jsx-runtime.ts',
      'cli/index': 'src/cli/index.ts',
      'profiles/engie/index': 'src/profiles/engie/index.ts',
    },
    format: ['esm'],
    target: 'node20',
    platform: 'node',
    splitting: false,
    sourcemap: true,
    // The parallel browser build owns this directory, including its cleanup.
    clean: ['!client/**'],
    tsconfig: 'tsconfig.build.json',
    dts: {
      entry: {
        index: 'src/index.ts',
        'jsx-runtime': 'src/jsx-runtime.ts',
        'profiles/engie/index': 'src/profiles/engie/index.ts',
      },
    },
    // These are resolved at runtime by the CLI/host, not bundled into the lib.
    external: ['vite', '@preact/preset-vite', 'vite-plugin-singlefile', 'playwright'],
    loader: {
      '.css': 'copy',
      '.svg': 'dataurl',
    },
  },
  {
    entry: { entry: 'src/client/entry.ts' },
    outDir: 'dist/client',
    format: ['esm'],
    target: 'es2022',
    platform: 'browser',
    splitting: true,
    sourcemap: true,
    clean: true,
    tsconfig: 'tsconfig.build.json',
  },
])
