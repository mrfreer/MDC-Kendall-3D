import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "campusdash-freerschool",
    compatibilityDate: "2026-12-13",
    domains: ["campusdash.freerschool.com", "mdc3d.freerschool.com"],
    workersDev: false,
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        invocationLogs: true,
        persist: true,
      },
      traces: {
        enabled: true,
        persist: true,
      },
    },
  },
});
