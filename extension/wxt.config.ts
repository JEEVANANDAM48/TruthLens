import { defineConfig } from 'wxt';

export default defineConfig({
  extensionApi: 'chrome',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'TruthLens Digital Trust Verifier',
    description:
      'Verify suspicious URLs and selected messages with TruthLens on explicit user action only.',
    version: '0.1.0',
    permissions: ['activeTab', 'contextMenus', 'storage'],
  },
});
