import type { Metadata } from "next";
import { EchoRoomClient } from "@/components/echo-room-client";

export const metadata: Metadata = {
  title: "回声人格",
  description: "从真实表达开始，让 EchoMe 逐渐理解你的人格、经历与表达方式。",
};

export default function EchoRoomPage() {
  return <EchoRoomClient />;
}
