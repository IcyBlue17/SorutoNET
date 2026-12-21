import * as Sentry from "@sentry/nextjs";

const bunVersion = (process.versions as { bun?: string }).bun;
const [bunMajor = 0, bunMinor = 0] = (bunVersion ?? "").split(".").map((part) => Number(part));
// Vercel's Bun runtime is currently 1.4.x, which cannot run Sentry's diagnostics-channel
// module hooks (they require Bun 1.5+ preload or the Bun bundler plugin). Mark the
// orchestrion runtime present and skip installing those hooks so Sentry does not log the
// expected "No diagnostics-channel injection detected" warning on every cold start.
// Error capture through instrumentation / error boundaries does not depend on the hooks.
const oldBun = Boolean(bunVersion) && (bunMajor < 1 || (bunMajor === 1 && bunMinor < 5));
if (oldBun) {
  const globalStore = globalThis as {
    __SENTRY_ORCHESTRION__?: { runtime?: string[] };
  };
  globalStore.__SENTRY_ORCHESTRION__ ??= {};
  globalStore.__SENTRY_ORCHESTRION__.runtime ??= [];
}

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
  ...(oldBun ? { enableRuntimeChannelInjection: false } : {}),
});
