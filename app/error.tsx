"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-20">
      <Card className="w-full space-y-4 p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-destructive/15 text-destructive">
          <AlertTriangle className="size-6" />
        </span>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">加载目录数据失败</h1>
          <p className="text-sm text-muted-foreground">
            {error.message || "无法从 Catalog V3 读取数据，请稍后重试。"}
          </p>
        </div>
        <Button type="button" onClick={reset} variant="secondary">
          <RotateCcw className="size-4" />
          重试
        </Button>
      </Card>
    </div>
  );
}
