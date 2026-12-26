import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1,
});

// Session Replay is ~40KB gzip; load it after the page has settled.
window.setTimeout(() => {
  void import("@/lib/sentry-replay").then(({ replayIntegration }) => {
    Sentry.addIntegration(replayIntegration());
  });
}, 3000);

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
