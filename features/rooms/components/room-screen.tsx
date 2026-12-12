"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { catalog } from "../../../catalog";
import type { BoardOrientation } from "../../linebound/components/board";
import { Linebound } from "../../linebound/components/match";
import { LineboundRules } from "../../linebound/components/rules-dialog";
import { roomRequest } from "../api";
import type { Room } from "../types";
import { NameForm } from "./name-form";

export function RoomClient({ code }: { code: string }) {
  const path = "/api/rooms/" + code;
  const [roomUpdate, setRoomUpdate] = useState<{
    room: Room;
    animateMove: boolean;
  }>();
  const room = roomUpdate?.room;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [connection, setConnection] = useState<
    "connecting" | "live" | "expired"
  >("connecting");
  const live = connection === "live";
  const [copied, setCopied] = useState(false);
  const [orientation, setOrientation] = useState<BoardOrientation>("auto");
  useEffect(() => {
    try {
      const savedOrientation = localStorage.getItem("sideboard-board-orientation");
      if (savedOrientation === "landscape" || savedOrientation === "portrait") {
        setOrientation(savedOrientation);
      }
    } catch {
      // Use the responsive default if browser storage is unavailable.
    }
  }, []);
  const accept = (next: Room) =>
    setRoomUpdate((previous) => {
      if (previous && next.version <= previous.room.version) return previous;
      return { room: next, animateMove: Boolean(previous?.room.game) };
    });
  useEffect(() => {
    let active = true;
    roomRequest(path)
      .then((result) => {
        if (active) accept(result);
      })
      .catch((reason) => {
        if (active) setError(reason.message);
      });
    return () => {
      active = false;
    };
  }, [path]);
  const seat = room?.seat ?? -1;
  useEffect(() => {
    if (seat < 0) return;
    let socket: WebSocket;
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    let wait = 500;
    function connect() {
      socket = new WebSocket(
        (location.protocol === "https:" ? "wss://" : "ws://") +
          location.host +
          "/live/" +
          code,
      );
      socket.onmessage = (event) => {
        if (!active) return;
        accept(JSON.parse(event.data));
        setConnection("live");
        wait = 500;
      };
      socket.onclose = (event) => {
        if (!active) return;
        if (event.code === 4004) {
          setConnection("expired");
          setError("This room has expired.");
          return;
        }
        setConnection("connecting");
        timer = setTimeout(connect, wait);
        wait = Math.min(wait * 2, 8000);
      };
    }
    connect();
    return () => {
      active = false;
      clearTimeout(timer);
      socket.close();
    };
  }, [code, seat]);
  async function submit(endpoint: string, data: object) {
    if (!room || busy) return;
    setBusy(true);
    setError("");
    try {
      accept(
        await roomRequest(path + endpoint, { ...data, version: room.version }),
      );
    } catch (reason) {
      setError((reason as Error).message);
      try {
        const current = await roomRequest(path);
        accept(current);
        if (endpoint === "/next-round" && current.version > room.version && current.status === "playing") {
          setError("");
        }
      } catch {
        /* Keep the last visible match. */
      }
    } finally {
      setBusy(false);
    }
  }
  if (!room)
    return (
      <main className="flex flex-1 flex-col px-5 py-12">
        {error ? (
          <div className="space-y-4">
            <p role="alert">{error}</p>
            <Link href="/">Back to games</Link>
          </div>
        ) : (
          <div className="grid flex-1 place-items-center text-accent">
            <Spinner aria-label="Loading room" className="size-10 motion-reduce:animate-none" />
          </div>
        )}
      </main>
    );
  const Screen = screens[room.gameId];
  const Rules = rules[room.gameId];
  return (
    <main
      className={
        room.game
          ? "flex flex-1 flex-col gap-4 px-3 py-5 sm:px-5"
          : "flex-1 space-y-4 px-5 py-12"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1
          className={
            room.game
              ? room.status === "playing"
                ? "sr-only"
                : "text-3xl font-bold tracking-tight"
              : "text-5xl font-bold tracking-tighter"
          }
        >
          {catalog[room.gameId].name}
        </h1>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {busy && room.game && (
            <Spinner aria-label="Submitting game action" className="text-accent motion-reduce:animate-none" />
          )}
          {seat >= 0 && live && (
            <span className="text-sm font-semibold text-muted" role="status">
              ● Live
            </span>
          )}
          {seat >= 0 && connection === "connecting" && (
            <Spinner aria-label="Connecting to room" className="text-accent motion-reduce:animate-none" />
          )}
          {room.game && (
            <div className="flex items-center gap-2">
              <Label htmlFor="board-orientation" className="text-muted">Board orientation</Label>
              <NativeSelect
                id="board-orientation"
                value={orientation}
                onChange={(event) => {
                  const value = event.target.value as BoardOrientation;
                  setOrientation(value);
                  try {
                    localStorage.setItem("sideboard-board-orientation", value);
                  } catch {
                    // The setting still applies until the page is closed.
                  }
                }}
              >
                <NativeSelectOption value="auto">Auto</NativeSelectOption>
                <NativeSelectOption value="landscape">Landscape</NativeSelectOption>
                <NativeSelectOption value="portrait">Portrait</NativeSelectOption>
              </NativeSelect>
            </div>
          )}
          <Rules
            playerCount={room.playerCount}
            legacy={room.game !== null && !room.game.standardDeck}
          />
        </div>
      </div>
      {seat < 0 ? (
        room.status === "waiting" ? (
          <>
            <p>
              You’ve been invited to a {room.playerCount}-player match.{" "}
              {room.joinedCount} of {room.playerCount} seats filled.
            </p>
            <NameForm
              label="Join room"
              busy={busy}
              takenColors={room.seatColors}
              submit={(name, color) => void submit("/join", { name, color })}
            />
          </>
        ) : (
          <p>This room is full.</p>
        )
      ) : room.game ? (
        <Screen
          key={room.version}
          room={room}
          animateMove={roomUpdate.animateMove}
          orientation={orientation}
          busy={busy || !live}
          action={(action) => void submit("/action", { action })}
          nextRound={() => void submit("/next-round", {})}
        />
      ) : (
        <>
          <div className="flex items-center gap-3">
            <Spinner aria-label="Waiting for players" className="size-5 text-accent motion-reduce:animate-none" />
            <p role="status">
              {room.joinedCount} of {room.playerCount} seats filled
            </p>
          </div>
          <p>Share the invite link to fill the remaining seats.</p>
          <Input
            className="my-4 min-h-11"
            aria-label="Invite link"
            readOnly
            value={location.href}
            onFocus={(e) => e.target.select()}
          />
          <Button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href);
                setCopied(true);
              } catch {
                setError("Select the invite link to copy it.");
              }
            }}
          >
            {copied ? "Copied" : "Copy invite link"}
          </Button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}

const screens = { linebound: Linebound };
const rules = { linebound: LineboundRules };
