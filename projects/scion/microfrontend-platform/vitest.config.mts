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

import type {Plugin, ViteDevServer} from 'vite';
import {defineConfig} from 'vitest/config';
import {type BuildContext, context} from 'esbuild';
import {existsSync} from 'node:fs';
import {join, resolve} from 'node:path';

// Use local browser installed by postinstall for both IDE and with npm run scripts.
process.env['PLAYWRIGHT_BROWSERS_PATH'] ??= '0';

export default defineConfig({
  plugins: [serveFixtureScripts()],
  test: {
    exclude: ['**/spec.util.spec.ts'],
    globals: true, // skip explicit imports in tests for global APIs https://vitest.dev/config/globals
    restoreMocks: true,
    environment: 'node', // Scan specs in Node so that browser mode (see angular.json) doesn't reuse preParse's transform.
    experimental: {
      // Opt in to cross-file .only without affecting the IDE's exact test-name filters.
      // Note: experimental flag, does not work reliably when re-building tests (https://github.com/angular/angular/issues/72471).
      // https://vitest.dev/config/experimental#experimental-preparse
      preParse: process.env['PRE_PARSE'] === '1',
    },
  },
});

/******************************************************************************************************************************************
 * ## Microfrontend in Unit Tests
 *   - create a *.script.ts file with code to be loaded into the iframe.
 *   - create an iframe using {@link MicrofrontendFixture#insertIframe} and load the script via {@link MicrofrontendFixture#loadScript}.
 *   - in the spec, start the host via {@link MicrofrontendPlatformHost.start} and register the micro app's manifest via {@link ManifestFixture#serve}
 *   - in the script, connect to the host via {@link MicrofrontendPlatformClient.connect}.
 *
 * Setup:
 *   - The Vitest dev server bundles each requested fixture script with esbuild and serves it from memory, rebuilding on request so edits are picked up. See {@link serveFixtureScripts}.
 *   - Loading a bundle in an iframe exposes its exports under the global variable `esbuild_script`. See {@link ESBUILD_SCRIPT_GLOBAL_VARIABLE}.
 ******************************************************************************************************************************************/
function serveFixtureScripts(): Plugin {
  const contexts = new Map<string, Promise<BuildContext>>();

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
          res.end(result.outputFiles![0]!.contents);
        }).catch(next);
      });
    },
    async closeBundle() {
      await Promise.all([...contexts.values()].map(async context => (await context).dispose()));
      contexts.clear();
    },
  };
}
