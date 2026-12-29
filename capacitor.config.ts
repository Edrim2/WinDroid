import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "br.com.edrim2.windroid",
  appName: "WinDroid",
  webDir: "web",
  server: {
    androidScheme: "https",
    cleartext: true
  }
};

export default config;
