import type { ReactNode } from "react";
import { AmbientMesh } from "@/components/branding/ambient-mesh";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center relative isolate p-6">
      <AmbientMesh />
      {children}
    </div>
  );
}
