import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.classboard.offline',
  appName: 'CODEEX Studio Offline',
  webDir: 'dist',
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false, backgroundColor: '#111214' },
};
export default config;
