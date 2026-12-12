"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { catalog } from "../../../catalog";
import { Linebound } from "../../linebound/components/match";
import { LineboundRules } from "../../linebound/components/rules-dialog";
import { Loader } from "../../ui/loader";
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
        accept(await roomRequest(path));
      } catch {
        /* Keep the last visible match. */
      }
    } finally {
      setBusy(false);
    }
  }
  if (!room)
    return (
      <main className="mx-auto max-w-2xl px-5 py-12">
        {error ? (
          <div className="space-y-4">
            <p role="alert">{error}</p>
            <Link href="/">Back to games</Link>
          </div>
        ) : (
          <div className="grid min-h-[40vh] place-items-center text-accent">
            <Loader label="Loading room" className="size-10" />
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
          ? "mx-auto max-w-5xl space-y-4 px-3 py-5 sm:px-5"
          : "mx-auto max-w-2xl space-y-4 px-5 py-12"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1
          className={
            room.game
              ? "text-3xl font-bold tracking-tight"
              : "text-5xl font-bold tracking-tighter"
          }
        >
          {catalog[room.gameId].name}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          {busy && room.game && (
            <Loader label="Submitting game action" className="size-4 text-accent" />
          )}
          {seat >= 0 && live && (
            <span className="text-sm font-semibold text-muted" role="status">
              ● Live
            </span>
          )}
          {seat >= 0 && connection === "connecting" && (
            <Loader label="Connecting to room" className="size-4 text-accent" />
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
          busy={busy || !live}
          action={(action) => void submit("/action", { action })}
        />
      ) : (
        <>
          <div className="flex items-center gap-3">
            <Loader label="Waiting for players" className="size-5 text-accent" />
            <p role="status">
              {room.joinedCount} of {room.playerCount} seats filled
            </p>
          </div>
          <p>Share the invite link to fill the remaining seats.</p>
          <input
            className="my-4 block w-full"
            aria-label="Invite link"
            readOnly
            value={location.href}
            onFocus={(e) => e.target.select()}
          />
          <button
            className="button"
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
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}

const screens = { linebound: Linebound };
const rules = { linebound: LineboundRules };
