"use client";

import { useState } from "react";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { PlayerCount } from "../../../game";
import { roomRequest } from "../../rooms/api";
import { NameForm } from "../../rooms/components/name-form";

export function CreateRoom({ gameId }: { gameId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [playerCount, setPlayerCount] = useState<PlayerCount>(2);
  return (
    <>
      <NameForm
        label="Create room"
        busy={busy}
        submit={async (name, color) => {
          setBusy(true);
          setError("");
          try {
            location.assign(
              "/rooms/" +
                (
                  await roomRequest("/api/rooms", {
                    gameId,
                    name,
                    playerCount,
                    color,
                  })
                ).code,
            );
          } catch (reason) {
            setError((reason as Error).message);
            setBusy(false);
          }
        }}
      >
        <NativeSelect
          aria-label="Number of players"
          className="min-h-11"
          value={playerCount}
          disabled={busy}
          onChange={(event) =>
            setPlayerCount(event.target.value === "3" ? 3 : 2)
          }
        >
          <NativeSelectOption value={2}>2 players</NativeSelectOption>
          <NativeSelectOption value={3}>3 players</NativeSelectOption>
        </NativeSelect>
      </NameForm>
      <p role="alert">{error}</p>
    </>
  );
}
