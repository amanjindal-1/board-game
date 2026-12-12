import type { Room } from "./types";

export async function roomRequest(
  path: string,
  payload?: object,
): Promise<Room> {
  const response = await fetch(
    path,
    payload
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      : { cache: "no-store" },
  );
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}
