import type { Assembly, BackgroundAsset, Slide, Template } from "./types";

const LIGHT_TEXT = "FBF8F1";

export const DEFAULT_DARKEN = 35;
export const MAX_DARKEN = 80;

export interface ResolvedBackdrop {
  asset: BackgroundAsset;
  loop: boolean;
  darken: number;
}

// The backdrop a slide shows: its own choice, or the assembly background when it inherits one.
// A photo background takes precedence because it is drawn on top of the backdrop.
export function slideBackdrop(a: Pick<Assembly, "backgrounds" | "background">, slide: Slide): ResolvedBackdrop | undefined {
  if (slide.backgroundImage || slide.backdrop === null) return undefined;
  const setting = slide.backdrop ?? a.background;
  if (!setting) return undefined;
  const asset = a.backgrounds?.find((item) => item.id === setting.assetId);
  return asset ? { asset, loop: setting.loop, darken: setting.darken } : undefined;
}

// Backdrops are usually dark, so text switches to light for readability.
export function backdropTemplate(template: Template): Template {
  const layouts = Object.fromEntries(
    Object.entries(template.layouts ?? {}).map(([name, layout]) => [
      name,
      layout && { ...layout, title: { ...layout.title, color: LIGHT_TEXT }, body: { ...layout.body, color: LIGHT_TEXT } },
    ]),
  ) as Template["layouts"];
  return { ...template, fg: LIGHT_TEXT, layouts };
}
