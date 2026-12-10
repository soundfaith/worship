"use client";
import { useState } from "react";
import { useLocalStore } from "./store";
import type { SongIndexEntry } from "./types";

// Library songs without a public tag are community songs. Songs the user imported are their own and are not gated.
export const isCommunitySong = (song: Pick<SongIndexEntry, "visibility" | "custom">) => !song.custom && song.visibility !== "public";

// Lightweight acknowledgement, not access control: remembered per browser until its storage is cleared.
export function useCommunityAccess() {
  const [acknowledged, setAcknowledged] = useLocalStore<boolean>("worship.communitySongsAcknowledged", false);
  const [pending, setPending] = useState<(() => void) | null>(null);

  const guard = (song: Pick<SongIndexEntry, "visibility" | "custom">, proceed: () => void) => {
    if (acknowledged || !isCommunitySong(song)) proceed();
    else setPending(() => proceed);
  };
  const confirm = () => {
    setAcknowledged(true);
    const proceed = pending;
    setPending(null);
    proceed?.();
  };
  const cancel = () => setPending(null);

  return { guard, dialogOpen: pending !== null, confirm, cancel };
}
