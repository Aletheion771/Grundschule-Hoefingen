import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Vor Veröffentlichung mit der endgültigen Bundle-ID des Herausgebers abgleichen.
  appId: 'de.grundschulehoefingen.app',
  appName: 'Grundschule Höfingen',
  webDir: 'www',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https'
  }
};

export default config;
