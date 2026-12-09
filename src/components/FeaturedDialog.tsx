"use client";

import { useState } from "react";
import { divineMercyDraft, rosaryDraft, type DeckTheme, type FeaturedDraft, type RosaryChoice, type RosaryVersion } from "@/lib/featured";
import type { FeaturedId } from "@/lib/types";
import { useLocalStore } from "@/lib/store";
import { Modal } from "@/components/Modal";

export type FeaturedKind = FeaturedId;

const ROSARY_OPTIONS: { value: RosaryChoice; title: string }[] = [
  { value: "today", title: "Today's Mystery" },
  { value: "joyful", title: "Joyful Mysteries" },
  { value: "sorrowful", title: "Sorrowful Mysteries" },
  { value: "glorious", title: "Glorious Mysteries" },
  { value: "luminous", title: "Luminous Mysteries" },
];

const VERSION_OPTIONS: { value: RosaryVersion; title: string; detail: string }[] = [
  { value: "full", title: "Full version", detail: "Every Hail Mary and mystery prayer" },
  { value: "simplified", title: "Simplified version", detail: "One slide per decade" },
];

const THEME_OPTIONS: { value: DeckTheme; title: string; detail: string }[] = [
  { value: "light", title: "Light", detail: "Soft cream background, best for bright rooms" },
  { value: "dark", title: "Dark", detail: "Deep blue background, best for dim sanctuaries" },
];

const OPTION_CLASS = "flex cursor-pointer items-center gap-3 py-1.5 text-stone-800";

// Rosary and Divine Mercy Chaplet share this dialog; the chaplet has no mystery set.
export function FeaturedDialog({ kind, onClose, onCreate }: {
  kind: Exclude<FeaturedKind, "mass">;
  onClose: () => void;
  onCreate: (draft: FeaturedDraft) => void;
}) {
  const isRosary = kind === "rosary";
  const [rosaryChoice, setRosaryChoice] = useState<RosaryChoice>("today");
  const [version, setVersion] = useState<RosaryVersion>("full");
  const [theme, setTheme] = useLocalStore<DeckTheme>(isRosary ? "worship.rosaryTheme" : "worship.mercyTheme", "dark");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const draft = isRosary ? await rosaryDraft(rosaryChoice, version, theme) : divineMercyDraft(version, theme);
      onCreate(draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate this assembly.");
      setBusy(false);
    }
  };

  return (
    <Modal labelledBy="featured-title" describedBy="featured-description" onClose={onClose} className="featured-modal">
      <h2 id="featured-title" className="display text-3xl text-stone-900">{isRosary ? "Rosary" : "Divine Mercy Chaplet"}</h2>
      <p id="featured-description" className="mt-2 text-sm leading-relaxed text-stone-600">
        {isRosary ? "Choose a mystery set and how much of the prayer to include." : "Choose how much of the chaplet to include."}
      </p>

      {isRosary && (
        <fieldset className="mt-5 space-y-2" disabled={busy}>
          <legend className="sr-only">Mystery set</legend>
          {ROSARY_OPTIONS.map((option, i) => (
            <label key={option.value} className={OPTION_CLASS}>
              <input
                type="radio"
                name="rosary-choice"
                className="size-4 accent-[var(--accent)]"
                checked={rosaryChoice === option.value}
                onChange={() => setRosaryChoice(option.value)}
                data-initial-focus={i === 0 ? true : undefined}
              />
              <span className="flex-1">{option.title}</span>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset className="mt-5 space-y-2" disabled={busy}>
        <legend className="eyebrow mb-2">Version</legend>
        {VERSION_OPTIONS.map((option) => (
          <label key={option.value} className={OPTION_CLASS}>
            <input
              type="radio"
              name="rosary-version"
              className="size-4 accent-[var(--accent)]"
              checked={version === option.value}
              onChange={() => setVersion(option.value)}
            />
            <span className="flex-1">
              {option.title}
              <span className="block text-xs text-stone-500">{option.detail}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className="mt-5 space-y-2" disabled={busy}>
        <legend className="eyebrow mb-2">Slide background</legend>
        {THEME_OPTIONS.map((option) => (
          <label key={option.value} className={OPTION_CLASS}>
            <input
              type="radio"
              name="rosary-theme"
              className="size-4 accent-[var(--accent)]"
              checked={theme === option.value}
              onChange={() => setTheme(option.value)}
            />
            <span className="flex-1">
              {option.title}
              <span className="block text-xs text-stone-500">{option.detail}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-7 flex flex-wrap justify-end gap-2">
        <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={submit} disabled={busy}>
          {busy ? "Preparing…" : "Create assembly"}
        </button>
      </div>
    </Modal>
  );
}
