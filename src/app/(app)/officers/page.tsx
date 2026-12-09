import type { Metadata } from "next";
import { OfficersView } from "@/components/views/OfficersView";

export const metadata: Metadata = { title: "Officers" };
export default function Page() {
  return <OfficersView />;
}
