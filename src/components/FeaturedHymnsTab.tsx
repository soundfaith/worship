"use client";
import { useState } from "react";
import { assignHymn, HYMN_SLOTS, type HymnSlot } from "@/lib/featured";
import { uid } from "@/lib/store";
import { contentPatch } from "@/lib/slides";
import { DEFAULT_SONG_FILTERS, type SongTheme } from "@/lib/song-filters";
import { useSongSearch } from "@/lib/useSongs";
import { useCommunityAccess } from "@/lib/community-access";
import type { Song } from "@/lib/types";
import { Icon } from "./Icon";
import { Modal } from "./Modal";
import { CommunityAccessDialog } from "./CommunityAccessDialog";
import { SongFilterPanel } from "./SongFilters";
import { SongResult } from "./SongResult";
import { Section, type TabProps } from "./ui";

export function FeaturedHymnsTab({ a, update }: TabProps) {
  const [picking, setPicking] = useState<HymnSlot | null>(null);
  const plan = a.plan ?? [];

  const link = (slot: HymnSlot, song: Song | null) => {
    update(contentPatch(a, assignHymn(a, slot.id, song, uid())));
  };

  return (
    <div className="space-y-5">
      <Section title="Hymns">
        <p className="mb-4 text-sm text-stone-500">Choose a hymn from the song gallery for each part of the Mass. Its lyrics appear at that point in the deck.</p>
        <ul className="space-y-3">
          {HYMN_SLOTS.map((slot) => {
            const item = plan.find((x) => x.id === slot.id);
            const linked = item?.songUid ? a.songs.find((song) => song.uid === item.songUid) : undefined;
            return (
              <li key={slot.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{slot.label}</p>
                  <p className="mt-0.5 truncate text-sm text-stone-900">{linked ? linked.title : "No hymn chosen"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" className="btn text-sm" onClick={() => setPicking(slot)}>
                    {linked ? "Change" : "Choose"}
                  </button>
                  {linked && (
                    <button type="button" className="icon-btn" aria-label={`Remove ${slot.label}`} onClick={() => link(slot, null)}>
                      <Icon name="close" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      {picking && (
        <HymnPicker
          key={picking.id}
          slot={picking}
          currentSongId={a.songs.find((song) => song.uid === plan.find((x) => x.id === picking.id)?.songUid)?.songId}
          onPick={(song) => {
            link(picking, song);
            setPicking(null);
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  );
}

function HymnPicker({ slot, currentSongId, onPick, onClose }: {
  slot: HymnSlot;
  currentSongId?: string;
  onPick: (song: Song) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [choosing, setChoosing] = useState("");
  // Start pre-filtered to songs tagged for this slot; the user can clear the filter.
  const { results, total, searching, searchError, getSong, loading, filters, setFilters } = useSongSearch(q, {
    ...DEFAULT_SONG_FILTERS,
    themes: [slot.tag as SongTheme],
  });

  const access = useCommunityAccess();
  const pick = async (id: string) => {
    if (choosing) return;
    setChoosing(id);
    setError("");
    try {
      const song = await getSong(id);
      if (!song) {
        setError("Could not load this song. Try again.");
        return;
      }
      onPick(song);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load this song.");
    } finally {
      setChoosing("");
    }
  };

  return (
    <>
    <Modal labelledBy="hymn-picker-title" onClose={onClose} className="song-picker-modal">
      <div className="song-picker-content flex flex-col">
        <header className="shrink-0 border-b border-stone-200 px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="hymn-picker-title" className="display text-2xl text-stone-900">{slot.label}</h2>
            <button type="button" className="icon-btn" aria-label="Close hymn picker" onClick={onClose}><Icon name="close" /></button>
          </div>
          <div className="relative mt-4">
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              className="input !pl-10"
              placeholder="Search songs…"
              aria-label="Filter songs"
              data-initial-focus
              value={q}
              onChange={(event) => setQ(event.target.value)}
            />
          </div>
          <div className="mt-2">
            <SongFilterPanel filters={filters} onChange={setFilters} compact />
          </div>
          <p className="mt-2 text-xs text-stone-500">{loading ? "Loading songs…" : `${total} songs`}</p>
          {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
          {searchError && <p role="alert" className="mt-2 text-sm text-red-600">{searchError}</p>}
        </header>
        <ul className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4" aria-label="Available songs">
          {results.map((song) => (
            <li key={song.id}>
              <SongResult
                s={song}
                onClick={() => access.guard(song, () => void pick(song.id))}
                disabled={!!choosing}
                active={song.id === currentSongId}
                right={choosing === song.id
                  ? <span className="shrink-0 text-xs text-stone-400">Choosing…</span>
                  : <Icon name="plus" className="h-4 w-4 shrink-0 text-stone-300 group-hover:text-accent" />}
              />
            </li>
          ))}
          {!loading && !searching && !searchError && results.length === 0 && <li className="py-8 text-center text-sm text-stone-400">No songs found.</li>}
          {searching && <li className="py-3 text-center text-sm text-stone-400">Searching…</li>}
        </ul>
      </div>
    </Modal>
    {access.dialogOpen && <CommunityAccessDialog onConfirm={access.confirm} onCancel={access.cancel} />}
    </>
  );
}
