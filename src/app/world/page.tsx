import type { Metadata } from "next";
import { WorldClient } from "@/components/world-client";

export const metadata: Metadata = {
  title: "平行小世界",
  description: "让由你的记忆与人格形成的数字自我，在另一个世界继续生活。",
};

export default function WorldPage() {
  return <WorldClient />;
}
