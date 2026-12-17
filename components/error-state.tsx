"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  description?: string;
  digest?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  description = "This page could not load. Try again, or go back to the dashboard.",
  digest,
  onRetry,
}: ErrorStateProps) {
  const [retrying, setRetrying] = React.useState(false);

  const handleRetry = () => {
    setRetrying(true);
    if (onRetry) {
      onRetry();
      setRetrying(false);
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-center shadow-card sm:p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-300">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-foreground sm:text-xl">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        {digest ? <p className="mt-2 text-xs text-muted-foreground/70">Reference: {digest}</p> : null}
        <div className="mt-6 flex flex-col-reverse justify-center gap-2 sm:flex-row">
          <Button asChild variant="outline">
            <Link href="/dashboard">
              <Home /> Dashboard
            </Link>
          </Button>
          <Button onClick={handleRetry} loading={retrying}>
            {!retrying ? <RotateCcw /> : null} Try again
          </Button>
        </div>
      </div>
    </div>
  );
}
