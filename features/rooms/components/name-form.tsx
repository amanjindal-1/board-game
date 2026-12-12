"use client";

import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import {
  isPlayerColor,
  playerColors,
  type PlayerColor,
} from "../../linebound/player-colors";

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
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const color = form.get("color");
    submit(
      String(form.get("name")).trim(),
      isPlayerColor(color) ? color : undefined,
    );
  }
  return (
    <form className="mt-6" onSubmit={handle}>
      <Label className="mb-2 text-muted" htmlFor="name">
        Display name
      </Label>
      <div className="flex flex-wrap gap-2">
        <Input
          className="min-h-11 min-w-0 grow basis-40"
          id="name"
          name="name"
          required
          maxLength={24}
          autoComplete="nickname"
          placeholder="Your name"
        />
        {children}
        <NativeSelect
          name="color"
          aria-label="Chip color"
          className="min-h-11"
          disabled={busy}
        >
          <NativeSelectOption value="">Any chip color</NativeSelectOption>
          {Object.entries(playerColors).map(([color, { label }]) => (
            <NativeSelectOption
              key={color}
              value={color}
              disabled={takenColors.some((taken) => taken === color)}
            >
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="submit" className="relative min-h-11" disabled={busy} aria-busy={busy}>
          <span className={busy ? "opacity-0" : undefined}>{label}</span>
          {busy && (
            <span className="absolute inset-0 grid place-items-center">
              <Spinner aria-hidden="true" className="size-5 motion-reduce:animate-none" />
            </span>
          )}
        </Button>
      </div>
    </form>
  );
}
