/*
 * Copyright (c) 2018-2020 Swiss Federal Railways
 *
 * This program and the accompanying materials are made
 * available under the terms of the Eclipse Public License 2.0
 * which is available at https://www.eclipse.org/legal/epl-2.0/
 *
 * SPDX-License-Identifier: EPL-2.0
 */

/******************************************************************************************************************************************
 * ## Project-specific Customizations
 * - We do not activate `zone.js` nor Angular Testbed as SCION Microfrontend Platform is framework-agnostic.
 * - To simulate asynchronous passage of time, use Vitest fake timers instead of Angular fakeAsync zone (tick, flush).
 *
 * ## Microfrontend in Unit Tests
 *   - create a *.script.ts file with code to be loaded into the iframe.
 *   - create an iframe using {@link MicrofrontendFixture#insertIframe} and load the script via {@link MicrofrontendFixture#loadScript}.
 *   - in the spec, start the host via {@link MicrofrontendPlatformHost.start} and register the micro app's manifest via {@link ManifestFixture#serve}
 *   - in the script, connect to the host via {@link MicrofrontendPlatformClient.connect}.
 *
 * Setup:
 *   - The Vitest dev server bundles each requested fixture script with esbuild and serves it from memory (see `vitest.config.ts`).
 *   - Loading a bundle in an iframe exposes its exports under the global variable `esbuild_script`.
 *
 *
 *     #### Script: "src/lib/microfrontend.script.ts"
 *     ```ts
 *     export async function connectToHost(): Promise<void> {
 *       ...
 *     }
 *     ```
 *
 *     #### In-memory bundle served at "/lib/microfrontend.script.ts"
 *     ```js
 *     var esbuild_script = (() => {
 *      ...
 *      function connectToHost() {
 *        ...
 *      }
 *      ...
 *     }
 *     )();
 *     ```
 ******************************************************************************************************************************************/

export {};
