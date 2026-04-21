"use client";

import dynamic from "next/dynamic";

const GlobalTaskRunner = dynamic(
  () => import("./GlobalTaskRunner").then((mod) => mod.GlobalTaskRunner),
  { ssr: false }
);

export function TaskRunnerClient() {
  return <GlobalTaskRunner />;
}
