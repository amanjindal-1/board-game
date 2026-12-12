import { notFound } from "next/navigation";
import { GameDetails } from "../../../features/game-details/components/game-details";

export default async function Game({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  if (gameId !== "linebound") notFound();
  return <GameDetails gameId={gameId} />;
}
