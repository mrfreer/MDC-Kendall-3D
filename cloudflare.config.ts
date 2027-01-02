import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/index.js" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "campusdash-freerschool",
    entrypoint,
    compatibilityDate: "2026-12-22",
    domains: ["campusdash.freerschool.com", "mdc3d.freerschool.com"],
    workersDev: false,
    assets: {
      runWorkerFirst: ["/api/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      CORKBOARDS: bindings.kv({ id: "0968f63c2dab41db8cb1e592424bcce2" }),
    },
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
