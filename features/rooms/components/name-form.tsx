"use client";

import type { FormEvent, ReactNode } from "react";

export function NameForm({
  label,
  busy,
  submit,
  children,
}: {
  label: string;
  busy: boolean;
  submit: (name: string) => void;
  children?: ReactNode;
}) {
  function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(String(new FormData(event.currentTarget).get("name")).trim());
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
        <button className="button" disabled={busy}>
          {label}
        </button>
      </div>
    </form>
  );
}
