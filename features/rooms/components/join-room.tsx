"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function roomCode(value: string) {
  if (/^[a-f0-9]{18}$/i.test(value)) return value.toLowerCase();

  try {
    const url = new URL(value, location.origin);
    if (url.protocol === "https:" || url.protocol === "http:")
      return /^\/rooms\/([a-f0-9]{18})\/?$/i.exec(url.pathname)?.[1].toLowerCase();
  } catch {
    return undefined;
  }
}

export function JoinRoom() {
  const router = useRouter();
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("invite") ?? "").trim();
    const code = roomCode(value);
    if (code) router.push("/rooms/" + code);
    else setError("Enter a valid room link or code.");
  }

  return (
    <form className="mt-6 max-w-md" onSubmit={submit}>
      <Label htmlFor="room-invite" className="mb-2">Room link or code</Label>
      <div className="flex gap-2">
        <Input
          id="room-invite"
          name="invite"
          placeholder="Paste a room link or code"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-invalid={!!error}
          aria-describedby={error ? "room-invite-error" : undefined}
          onChange={() => setError("")}
        />
        <Button type="submit" variant="outline">Join room</Button>
      </div>
      {error && <p id="room-invite-error" className="mt-2 text-sm" role="alert">{error}</p>}
    </form>
  );
}
