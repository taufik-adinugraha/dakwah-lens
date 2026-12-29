"use client";

import { useEffect } from "react";

import { FailedView } from "@/sky/pages/failed/View";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error("Page error boundary:", error);
  }, [error]);
  return <FailedView code={error.digest} />;
}
