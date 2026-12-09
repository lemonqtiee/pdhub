import type { Metadata } from "next";
import { DeploymentView } from "@/components/views/DeploymentView";

export const metadata: Metadata = { title: "Deployment" };
export default function Page() {
  return <DeploymentView />;
}
