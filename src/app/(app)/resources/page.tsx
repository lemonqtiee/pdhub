import type { Metadata } from "next";
import { ResourcesView } from "@/components/views/ResourcesView";

export const metadata: Metadata = { title: "Resources" };
export default function Page() {
  return <ResourcesView />;
}
