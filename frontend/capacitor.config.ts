// Capacitor native mobile bridge config (Android / iOS)
// Run: npm i @capacitor/core @capacitor/cli && npx cap add android && npx cap sync
const config = {
  appId: 'in.gov.tn.tnega.vetri',
  appName: 'Vetri Tamil Nadu & Makkal Arangam',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#0B3D91',
    },
  },
};

export default config;
