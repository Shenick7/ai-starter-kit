import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Free-plan deploy: no R2 (R2 requires a payment method on this account).
// SSR/dynamic routes render in the Worker. Build-time prerendered pages are
// served from Workers Static Assets. Persistent ISR would need R2 or KV.
export default defineCloudflareConfig({});
