import { defineConfig } from "vitest/config";

// Des tests jouent des parties entières : 5 s ne suffisent pas sur une machine chargée
export default defineConfig({ test: { testTimeout: 30_000 } });
