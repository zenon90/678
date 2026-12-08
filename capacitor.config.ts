import type { CapacitorConfig } from '@capacitor/cli';

const appUrl = process.env.ZENON_APP_URL || 'https://zenon.app';

const config: CapacitorConfig = {
  appId: 'com.zenon90.app',
  appName: 'Zenon',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    allowMixedContent: false
  },
  server: {
    url: appUrl,
    cleartext: false
  }
};

export default config;
