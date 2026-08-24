/*
 * Copyright (c) 2018-2026 Swiss Federal Railways
 *
 * This program and the accompanying materials are made
 * available under the terms of the Eclipse Public License 2.0
 * which is available at https://www.eclipse.org/legal/epl-2.0/
 *
 * SPDX-License-Identifier: EPL-2.0
 */

// Vitest configuration file, see link for more information
// https://vitest.dev/config/
// https://vitest.dev/guide/projects

import type {Plugin, ViteDevServer} from 'vite';
import {defineConfig} from 'vitest/config';
import {context, type BuildContext} from 'esbuild';
import {existsSync} from 'node:fs';
import {join, resolve} from 'node:path';

export default defineConfig({
  plugins: [serveFixtureScripts()],
  test: {
    exclude: ['**/spec.util.spec.ts'],
    globals: true, // skip explicit imports in tests for global APIs https://vitest.dev/config/globals
    experimental: {
      // Opt in to cross-file .only without affecting the IDE's exact test-name filters.
      preParse: process.env['PRE_PARSE'] === '1',
    },
  },
});

/** Serves fixture scripts from memory, rebuilding on request so edits picked up. */
function serveFixtureScripts(): Plugin {
  const contexts = new Map<string, Promise<BuildContext<{write: false}>>>();

  return {
    name: 'serve-esbuild-scripts',
    configureServer(server: ViteDevServer): void {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0];
        if (!path?.endsWith('.script.ts')) {
          next();
          return;
        }

        const entry = resolve(import.meta.dirname, join('src', path));
        if (!existsSync(entry)) {
          next();
          return;
        }

        if (!contexts.has(entry)) {
          contexts.set(entry, context({
            absWorkingDir: import.meta.dirname,
            entryPoints: [entry],
            tsconfig: 'tsconfig.script.spec.json',
            bundle: true,
            globalName: 'esbuild_script',
            format: 'iife',
            write: false,
          }));
        }

        // Rebuild scripts when they are requested, use context to prevent rebuilding when not nessecary.
        void contexts.get(entry)!.then(ctx => ctx.rebuild()).then(result => {
          res.setHeader('Content-Type', 'application/javascript');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(result.outputFiles[0]!.contents);
        }).catch(next);
      });
    },
    async closeBundle() {
      await Promise.all([...contexts.values()].map(async context => (await context).dispose()));
      contexts.clear();
    },
  };
}
