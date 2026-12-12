import { notFound } from "next/navigation";
import { RoomClient } from "../../../features/rooms/components/room-screen";

export default async function Room({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  if (!/^[a-f0-9]{18}$/.test(code)) notFound();
  return <RoomClient code={code} />;
}
