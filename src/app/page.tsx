import { Suspense } from "react";
import LoginForm from "@/components/LoginForm";
import Workspace from "@/components/Workspace";
import { isAuthenticated } from "@/lib/auth";
import { listFolders } from "@/lib/repositories";

async function WorkspaceGate() {
  if (!(await isAuthenticated())) return <LoginForm />;
  return <Workspace initialFolders={await listFolders()} />;
}

export default function Home() {
  return (
    <Suspense fallback={<main className="grid min-h-dvh place-items-center">Loading workspace…</main>}>
      <WorkspaceGate />
    </Suspense>
  );
}
