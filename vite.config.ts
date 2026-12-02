import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { getApps, initializeApp } from "firebase-admin/app";
import { defineConfig, mergeConfig, type UserConfig } from "vite";
import { devFunctionsPlugin } from "./scripts/devFunctionsPlugin";
import { PRESENTATION } from "./scripts/presentation/Presentation.constants";
import type { NullableUndefined } from "./src/types/Nullable";

const baseConfig: UserConfig = {
  build: {
    rolldownOptions: {
      output: {
        // Vendor chunks keep the app chunk small and cache well between
        // deploys.
        codeSplitting: {
          groups: [
            { name: "firebase", test: /node_modules[\\/]@?firebase/ },
            {
              name: "react",
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
            { name: "vendor", test: /node_modules/ },
          ],
        },
      },
    },
  },
  plugins: [react(), tailwindcss(), devFunctionsPlugin()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
};

// Explicit local-only mode; the default development/production configuration remains unchanged.
const createPresentationConfig = (): UserConfig => {
  if (
    process.env.GCLOUD_PROJECT !== PRESENTATION.PROJECT_ID ||
    process.env.FIRESTORE_EMULATOR_HOST !==
      `${PRESENTATION.HOST}:${PRESENTATION.FIRESTORE_PORT}` ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !==
      `${PRESENTATION.HOST}:${PRESENTATION.AUTH_PORT}`
  ) {
    throw new Error(
      "Presentation mode requires its dedicated local emulators.",
    );
  }
  if (!getApps().length) initializeApp({ projectId: PRESENTATION.PROJECT_ID });
  return mergeConfig(baseConfig, {
    cacheDir: process.env.PRESENTATION_CACHE_DIRECTORY,
    server: {
      host: PRESENTATION.HOST,
      port: PRESENTATION.VITE_PORT,
      strictPort: true,
    },
    plugins: [
      {
        name: "presentation-emulator-ports",
        enforce: "pre",
        load(identifier: string): NullableUndefined<string> {
          if (
            !identifier
              .replaceAll("\\", "/")
              .endsWith("/src/constants/firebase/FirebaseEmulator.constants.ts")
          )
            return;
          return readFileSync(
            fileURLToPath(
              new URL(
                "./src/constants/firebase/FirebaseEmulator.constants.ts",
                import.meta.url,
              ),
            ),
            "utf8",
          )
            .replaceAll("9099", String(PRESENTATION.AUTH_PORT))
            .replaceAll("8080", String(PRESENTATION.FIRESTORE_PORT))
            .replaceAll("5001", String(PRESENTATION.FUNCTIONS_PORT))
            .replaceAll("9199", String(PRESENTATION.STORAGE_PORT));
        },
      },
    ],
  });
};

export default defineConfig(
  process.env.BOOKING_PRESENTATION === PRESENTATION.ENABLED
    ? createPresentationConfig()
    : baseConfig,
);
