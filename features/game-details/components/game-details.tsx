import { catalog } from "../../../catalog";
import { LineboundRules } from "../../linebound/components/rules-dialog";
import { CreateRoom } from "./create-room";

export function GameDetails({ gameId }: { gameId: "linebound" }) {
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-5 py-12 md:py-16">
      <p className="text-sm font-semibold text-muted">
        2 or 3 players · Private rooms
      </p>
      <h1 className="text-5xl font-bold tracking-tighter sm:text-6xl">
        {catalog.linebound.name}
      </h1>
      <p className="text-lg text-muted">{catalog.linebound.description}</p>
      <CreateRoom gameId={gameId} />
      <LineboundRules />
    </main>
  );
}
