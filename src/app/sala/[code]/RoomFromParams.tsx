"use client";
import { useParams } from "next/navigation";
import Room from "@/components/Room";

export default function RoomFromParams() {
  const params = useParams<{ code: string }>();
  const code = String(params?.code ?? "").toUpperCase();
  if (!code) return null;
  return <Room code={code} />;
}
