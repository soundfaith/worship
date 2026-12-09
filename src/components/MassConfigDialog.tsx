"use client";

import { useState } from "react";
import { DEFAULT_MASS_OPTIONS, massDraft, thisSundayIso, todayIso, type CreedChoice, type DeckTheme, type FeaturedDraft, type MassDateChoice, type MassOptions, type PenitentialChoice } from "@/lib/featured";
import { formatDate } from "@/lib/slides";
import { useLocalStore } from "@/lib/store";
import { Modal } from "@/components/Modal";

const DATE_OPTIONS: { value: MassDateChoice; title: string }[] = [
  { value: "today", title: "Today's Mass" },
  { value: "sunday", title: "This Sunday's Mass" },
  { value: "custom", title: "Custom Date" },
];

const CREED_OPTIONS: { value: CreedChoice; title: string }[] = [
  { value: "nicene", title: "Nicene Creed" },
  { value: "apostles", title: "Apostles' Creed" },
];

const THEME_OPTIONS: { value: DeckTheme; title: string; detail: string }[] = [
  { value: "light", title: "Light", detail: "Soft cream background, best for bright rooms" },
  { value: "dark", title: "Dark", detail: "Deep background, best for dim sanctuaries" },
];

const PENITENTIAL_OPTIONS: { value: PenitentialChoice; title: string; detail?: string }[] = [
  { value: "confiteor", title: "Confiteor", detail: "\u201cI confess to Almighty God...\u201d" },
  { value: "kyrie", title: "Kyrie only" },
  { value: "omit", title: "Omit" },
];

const INCLUDE_OPTIONS: { key: keyof Pick<MassOptions, "gloria" | "faithful" | "offertory" | "communion" | "concluding">; title: string; detail?: string }[] = [
  { key: "gloria", title: "Gloria", detail: "Sundays outside Advent and Lent" },
  { key: "faithful", title: "Prayer of the Faithful" },
  { key: "offertory", title: "Offertory" },
  { key: "communion", title: "Communion Rite" },
  { key: "concluding", title: "Concluding Rites" },
];

const OPTION_CLASS = "flex cursor-pointer items-center gap-3 py-1 text-stone-800";

export function MassConfigDialog({ onClose, onCreate }: {
  onClose: () => void;
  onCreate: (draft: FeaturedDraft) => void;
}) {
  const [saved, setSaved] = useLocalStore<MassOptions>("worship.massOptions", DEFAULT_MASS_OPTIONS);
  const [options, setOptions] = useState<MassOptions>(() => ({ ...DEFAULT_MASS_OPTIONS, ...saved }));
  const [customDate, setCustomDate] = useState(todayIso());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = (patch: Partial<MassOptions>) => setOptions((o) => ({ ...o, ...patch }));

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const draft = await massDraft(options, customDate);
      setSaved(options);
      onCreate(draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate this Mass.");
      setBusy(false);
    }
  };

  return (
    <Modal labelledBy="mass-config-title" describedBy="mass-config-description" onClose={onClose} className="featured-modal">
      <h2 id="mass-config-title" className="display text-3xl text-stone-900">Mass Configuration</h2>
      <p id="mass-config-description" className="mt-2 text-sm leading-relaxed text-stone-600">
        Your choices are saved and used as defaults for future Mass assemblies. Hymns can be added afterward in the editor.
      </p>

      <fieldset className="mt-4 space-y-0.5" disabled={busy}>
        <legend className="eyebrow mb-1">Date</legend>
        {DATE_OPTIONS.map((option, i) => (
          <label key={option.value} className={OPTION_CLASS}>
            <input
              type="radio"
              name="mass-date"
              className="size-4 accent-[var(--accent)]"
              checked={options.date === option.value}
              onChange={() => update({ date: option.value })}
              data-initial-focus={i === 0 ? true : undefined}
            />
            <span className="flex-1">{option.title}</span>
            {option.value === "today" && <span className="text-xs text-stone-500">{formatDate(todayIso())}</span>}
            {option.value === "sunday" && <span className="text-xs text-stone-500">{formatDate(thisSundayIso())}</span>}
          </label>
        ))}
        {options.date === "custom" && (
          <label className="mt-2 block text-sm text-stone-600">
            Date
            <input
              type="date"
              className="input mt-1"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
            />
          </label>
        )}
      </fieldset>

      <fieldset className="mt-4 space-y-0.5" disabled={busy}>
        <legend className="eyebrow mb-1">Creed</legend>
        {CREED_OPTIONS.map((option) => (
          <label key={option.value} className={OPTION_CLASS}>
            <input
              type="radio"
              name="mass-creed"
              className="size-4 accent-[var(--accent)]"
              checked={options.creed === option.value}
              onChange={() => update({ creed: option.value })}
            />
            <span>{option.title}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="mt-4 grid gap-x-6 gap-y-0.5 sm:grid-cols-3" disabled={busy}>
        <legend className="eyebrow mb-1 sm:col-span-3">Penitential Act</legend>
        {PENITENTIAL_OPTIONS.map((option) => (
          <label key={option.value} className={OPTION_CLASS}>
            <input
              type="radio"
              name="mass-penitential"
              className="size-4 accent-[var(--accent)]"
              checked={options.penitential === option.value}
              onChange={() => update({ penitential: option.value })}
            />
            <span>
              {option.title}
              {option.detail && <span className="block text-xs text-stone-500">{option.detail}</span>}
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset className="mt-4 space-y-0.5" disabled={busy}>
        <legend className="eyebrow mb-1">Slide background</legend>
        {THEME_OPTIONS.map((option) => (
          <label key={option.value} className={OPTION_CLASS}>
            <input
              type="radio"
              name="mass-theme"
              className="size-4 accent-[var(--accent)]"
              checked={options.theme === option.value}
              onChange={() => update({ theme: option.value })}
            />
            <span className="flex-1">
              {option.title}
              <span className="block text-xs text-stone-500">{option.detail}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset className="mt-4 grid gap-x-6 gap-y-0.5 sm:grid-cols-2" disabled={busy}>
        <legend className="eyebrow mb-1 sm:col-span-2">Include</legend>
        {INCLUDE_OPTIONS.map((option) => (
          <label key={option.key} className={OPTION_CLASS}>
            <input
              type="checkbox"
              className="size-4 accent-[var(--accent)]"
              checked={options[option.key]}
              onChange={(e) => update({ [option.key]: e.target.checked })}
            />
            <span>
              {option.title}
              {option.detail && <span className="block text-xs text-stone-500">{option.detail}</span>}
            </span>
          </label>
        ))}
      </fieldset>

      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={submit} disabled={busy || (options.date === "custom" && !customDate)}>
          {busy ? "Preparing…" : "Create assembly"}
        </button>
      </div>
    </Modal>
  );
}
