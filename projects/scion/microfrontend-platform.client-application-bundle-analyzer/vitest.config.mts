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

import {defineConfig} from 'vitest/config';

// Use local browser installed by postinstall for both IDE and with npm run scripts.
process.env['PLAYWRIGHT_BROWSERS_PATH'] ??= '0';

export default defineConfig({
  test: {
    restoreMocks: true,
    environment: 'node', // Scan specs in Node so that browser mode (see angular.json) doesn't reuse preParse's transform.
    globals: true, // skip explicit imports in tests for global APIs https://vitest.dev/config/globals
  },
});
