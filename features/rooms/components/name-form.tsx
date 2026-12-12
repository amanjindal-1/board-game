"use client";

import type { FormEvent, ReactNode } from "react";
import { isPlayerColor, playerColors, type PlayerColor } from "../../linebound/player-colors";

export function NameForm({
  label,
  busy,
  submit,
  takenColors = [],
  children,
}: {
  label: string;
  busy: boolean;
  submit: (name: string, color?: PlayerColor) => void;
  takenColors?: PlayerColor[];
  children?: ReactNode;
}) {
  function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const color = form.get("color");
    submit(String(form.get("name")).trim(), isPlayerColor(color) ? color : undefined);
  }
  return (
    <form className="mt-6" onSubmit={handle}>
      <label className="mb-2 block text-muted" htmlFor="name">
        Display name
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="name"
          name="name"
          required
          maxLength={24}
          autoComplete="nickname"
          placeholder="Your name"
        />
        {children}
        <select name="color" aria-label="Chip color" className="min-h-11 rounded-lg border border-line bg-panel px-3" disabled={busy}>
          <option value="">Any chip color</option>
          {Object.entries(playerColors).map(([color, { label }]) => (
            <option key={color} value={color} disabled={takenColors.some(taken => taken === color)}>{label}</option>
          ))}
        </select>
        <button className="button" disabled={busy}>
          {label}
        </button>
      </div>
    </form>
  );
}
