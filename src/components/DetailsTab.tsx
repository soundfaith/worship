"use client";
import { useState } from "react";
import { BACKGROUND_COLOR_OPTIONS, BLANK_TEMPLATE_ID, TEMPLATES, getTemplate, presentationTemplate } from "@/lib/templates";
import { Section, type TabProps } from "./ui";
import { SlideView } from "./SlideView";
import { useLogoPreference } from "@/lib/assemblies";
import { shrinkImage } from "@/lib/image";
import { uid } from "@/lib/store";
import { captureVideoPoster, deleteVideoBlob, MAX_VIDEO_BYTES, saveVideoBlob } from "@/lib/video";
import type { Assembly, BackgroundAsset, LogoPlacement } from "@/lib/types";
import { DEFAULT_DARKEN } from "@/lib/backdrop";
import { BackdropOptions, BackdropThumb } from "./BackdropThumb";

export function DetailsTab({ a, update }: TabProps) {
  const [logoPreference, setLogoPreference] = useLogoPreference();
  const [error, setError] = useState("");
  const [backgroundBusy, setBackgroundBusy] = useState(false);
  const [backgroundError, setBackgroundError] = useState("");
  const selectedBackgroundColor = presentationTemplate(BLANK_TEMPLATE_ID, a.backgroundColor).bg;
  const library = a.backgrounds ?? [];
  const main = a.background?.assetId ? a.background : undefined;
  const mainAsset = library.find((item) => item.id === main?.assetId);

  const uploadBackgrounds = async (files: File[]) => {
    setBackgroundError("");
    setBackgroundBusy(true);
    const added: BackgroundAsset[] = [];
    const problems: string[] = [];
    for (const file of files) {
      try {
        const id = uid();
        if (file.type.startsWith("video/")) {
          if (file.size > MAX_VIDEO_BYTES) {
            problems.push(`${file.name} is larger than ${Math.round(MAX_VIDEO_BYTES / 1024 / 1024)} MB.`);
            continue;
          }
          const poster = await captureVideoPoster(file);
          await saveVideoBlob(id, file);
          added.push({ id, kind: "video", name: file.name, poster });
        } else if (file.type.startsWith("image/")) {
          const blob = await fetch(await shrinkImage(file, 1600)).then((response) => response.blob());
          await saveVideoBlob(id, blob);
          added.push({ id, kind: "image", name: file.name });
        } else {
          problems.push(`${file.name} is not an image or video.`);
        }
      } catch (cause) {
        problems.push(`${file.name} could not be loaded${cause instanceof Error ? `: ${cause.message}` : "."}`);
      }
    }
    if (added.length) {
      const patch: Partial<Assembly> = { backgrounds: [...library, ...added] };
      if (!main) patch.background = { assetId: added[0].id, loop: true, darken: DEFAULT_DARKEN };
      update(patch);
    }
    setBackgroundError(problems.join(" "));
    setBackgroundBusy(false);
  };

  const removeBackground = async (asset: BackgroundAsset) => {
    const patch: Partial<Assembly> = { backgrounds: library.filter((item) => item.id !== asset.id) };
    if (main?.assetId === asset.id) patch.background = undefined;
    if (a.slides) patch.slides = a.slides.map((slide) => (slide.backdrop?.assetId === asset.id ? { ...slide, backdrop: undefined } : slide));
    update(patch);
    await deleteVideoBlob(asset.id).catch(() => undefined);
  };

  const updateLogo = (logo: LogoPlacement | undefined) => {
    update({ logo, showLogo: logo ? (a.showLogo ?? true) : false });
    setLogoPreference(logo ?? null);
  };
  const uploadLogo = async (file: File) => {
    setError("");
    try {
      const bitmap = await createImageBitmap(file);
      const aspect = bitmap.width / bitmap.height;
      bitmap.close();
      let width = 0.14;
      let height = width / aspect;
      if (height > 0.18) {
        height = 0.18;
        width = height * aspect;
      }
      const logo = { data: await shrinkImage(file, 640, "image/png"), width, height, x: 0.97 - width, y: 0.97 - height };
      updateLogo(logo);
    } catch (cause) {
      setError(`Could not load the logo: ${cause instanceof Error ? cause.message : "unknown error"}.`);
    }
  };

  const resizeLogo = (width: number) => {
    if (!a.logo) return;
    const logo = { ...a.logo, width, height: width * a.logo.height / a.logo.width };
    update({ logo });
    setLogoPreference(logo);
  };

  const maxLogoWidth = a.logo
    ? Math.max(0.02, Math.min(1.9, 1.9 * a.logo.width / a.logo.height))
    : 0.14;

  return (
    <div className="space-y-8">
      <Section title="Choose a template">
          <div className="min-w-0 space-y-4">
            {!TEMPLATES.some((template) => template.id === a.templateId) && (
              <p className="text-sm text-amber-700">{getTemplate(a.templateId).name} is unavailable. Choose another design.</p>
            )}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => update({ templateId: template.id })}
                  aria-pressed={a.templateId === template.id}
                  className={`rounded-xl p-2 text-left transition ${a.templateId === template.id ? "ring-2 ring-accent" : "ring-1 ring-stone-200 hover:ring-accent"}`}
                >
                  <SlideView
                    template={presentationTemplate(template.id, a.backgroundColor)}
                    font={a.font}
                    slide={{ id: template.id, kind: "welcome", title: template.name, body: a.title || "Prayer Assembly" }}
                  />
                  <span className="mt-1 block text-center text-sm">{template.name}</span>
                </button>
              ))}
            </div>
            {a.templateId === BLANK_TEMPLATE_ID && (
              <div className="space-y-3 border-t border-stone-200 pt-4">
                <p className="text-sm font-medium text-stone-700">Background color</p>
                <div className="flex flex-wrap gap-2">
                  {BACKGROUND_COLOR_OPTIONS.map(({ name, color }) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={`${name} background`}
                      aria-pressed={selectedBackgroundColor === color}
                      onClick={() => update({ backgroundColor: color })}
                      className={`h-9 w-9 rounded-full border border-stone-300 transition ${selectedBackgroundColor === color ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : "hover:scale-105"}`}
                      title={name}
                      style={{ backgroundColor: `#${color}` }}
                    />
                  ))}
                  <label className="flex items-center gap-2 text-sm text-stone-500">
                    Custom
                    <input
                      type="color"
                      aria-label="Custom slide background color"
                      value={`#${selectedBackgroundColor}`}
                      onChange={(event) => update({ backgroundColor: event.target.value.slice(1).toUpperCase() })}
                      className="h-9 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
      </Section>
      <Section title="Backgrounds">
        <div className="min-w-0 space-y-5">
          <p className="text-sm text-stone-500">Images and looping videos sit behind your text. Choose one to apply to every slide, or pick different ones per slide in the Slides step.</p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="btn cursor-pointer">
              Add images or videos
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime"
                aria-label="Upload background images or videos"
                className="sr-only"
                disabled={backgroundBusy}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  if (files.length) void uploadBackgrounds(files);
                  event.target.value = "";
                }}
              />
            </label>
            {backgroundBusy && <span className="text-sm text-stone-500" role="status">Preparing…</span>}
          </div>
          {backgroundError && <p role="alert" className="text-sm text-red-700">{backgroundError}</p>}

          <div role="group" aria-label="Main background" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              type="button"
              aria-pressed={!main}
              onClick={() => update({ background: undefined })}
              className={`flex aspect-video items-center justify-center rounded-xl text-sm font-medium transition ${!main ? "ring-2 ring-accent" : "ring-1 ring-stone-200 hover:ring-accent"}`}
            >
              No background
            </button>
            {library.map((asset) => {
              const selected = main?.assetId === asset.id;
              return (
                <div key={asset.id} className="group relative">
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update({ background: { assetId: asset.id, loop: main?.loop ?? true, darken: main?.darken ?? DEFAULT_DARKEN } })}
                    className={`block w-full overflow-hidden rounded-xl transition ${selected ? "ring-2 ring-accent" : "ring-1 ring-stone-200 hover:ring-accent"}`}
                  >
                    <BackdropThumb asset={asset} className="aspect-video w-full" />
                    <span className="block truncate px-2 py-1.5 text-left text-xs text-stone-600" title={asset.name}>{asset.name}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${asset.name}`}
                    onClick={() => void removeBackground(asset)}
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs text-white opacity-100 transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
          {!library.length && <p className="text-sm text-stone-400">No backgrounds yet. Add images or videos to use behind your slides.</p>}

          {main && mainAsset && (
            <div className="space-y-3 border-t border-stone-200 pt-4">
              <p className="text-sm font-medium text-stone-700">Applied to every slide</p>
              <BackdropOptions asset={mainAsset} setting={main} onChange={(background) => update({ background })} />
            </div>
          )}
        </div>
      </Section>
      <Section title="Logo">
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn cursor-pointer">
                {a.logo ? "Replace logo" : "Add logo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-label="Upload presentation logo"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadLogo(file);
                    event.target.value = "";
                  }}
                />
              </label>
              {a.logo && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={a.showLogo !== false}
                    onChange={(event) => update({ showLogo: event.target.checked })}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Show on slides
                </label>
              )}
              {a.logo && <button className="btn btn-ghost" onClick={() => updateLogo(undefined)}>Remove</button>}
            </div>

{a.logo && (
  <div className="mx-auto mt-4 flex max-w-md flex-col items-center">
    <img
      src={a.logo.data}
      alt="Uploaded presentation logo"
      className="h-28 w-28 rounded-xl border border-stone-200 object-contain p-4"
    />

    <input
      type="range"
      min="0.02"
      max={maxLogoWidth}
      step="0.005"
      aria-label="Logo size"
      value={a.logo.width}
      onChange={(event) => resizeLogo(Number(event.target.value))}
      className="mt-4 w-full accent-accent"
    />
  </div>
)}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {!a.logo && logoPreference && <p className="text-xs text-stone-500">Your saved logo will be used in new assemblies.</p>}
          </div>
      </Section>
    </div>
  );
}
