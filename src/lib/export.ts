import { fitSize, isReadingSlide, readingFontSize } from "./layout";
import JSZip from "jszip";
import { renderArt, renderBackground, renderPhotoBackground } from "./art";
import { pictureHeight } from "./picture";
import { backgroundFor, BLANK_TEMPLATE_ID, DEFAULT_FONT, layoutFor, presentationTemplate, songIndexes } from "./templates";
import { blobToDataUrl, loadVideoBlob, youtubeThumbnailUrl, youtubeWatchUrl } from "./video";
import type { Assembly, BackgroundAsset, Rect, Slide, SlideKind, SlidePicture, SlideVideo } from "./types";
import { backdropTemplate, slideBackdrop, type ResolvedBackdrop } from "./backdrop";
import type PptxGenJS from "pptxgenjs";

type PptxSlide = ReturnType<PptxGenJS["addSlide"]>;

const SW = 10;
const SH = 5.625;
const inch = (r: Rect) => ({ x: r.x * SW, y: r.y * SH, w: r.w * SW, h: r.h * SH });
const FULL_SLIDE: Rect = { x: 0, y: 0, w: 1, h: 1 };

function addPicture(slide: PptxSlide, picture: SlidePicture) {
  const w = picture.w * SW;
  slide.addImage({ data: picture.data.slice(5), x: picture.x * SW, y: picture.y * SH, w, h: pictureHeight(picture) * SH });
}

async function remoteDataUrl(url: string): Promise<string | undefined> {
  try {
    const response = await fetch(url);
    return response.ok ? await blobToDataUrl(await response.blob()) : undefined;
  } catch {
    return undefined;
  }
}

// Local videos are embedded. A YouTube link becomes its thumbnail, linked to the video, because PowerPoint
// often shows embedded online videos from generated files as an empty placeholder.
async function addVideoSlide(slide: PptxSlide, video: SlideVideo, frame: Rect) {
  const box = inch(frame);
  if (video.kind === "link") {
    const hyperlink = { url: youtubeWatchUrl(video.videoId), tooltip: "Play video" };
    const cover = await remoteDataUrl(youtubeThumbnailUrl(video.videoId));
    if (cover) slide.addImage({ data: cover.slice(5), ...box, hyperlink });
    else slide.addText("Play video", { ...box, fill: { color: "000000" }, color: "FFFFFF", align: "center", valign: "middle", fontSize: 24, hyperlink });
    return;
  }
  const blob = await loadVideoBlob(video.id);
  if (!blob) throw new Error(`The video "${video.name}" is missing from this browser. Add it again in the Media tab.`);
  slide.addMedia({ type: "video", data: await videoData(blob), ...box, ...(video.poster ? { cover: video.poster } : {}) });
}

// pptxgenjs names the embedded file after the MIME subtype, so a .mov or untyped file becomes a broken ".quicktime" or
// empty extension that PowerPoint rejects. Those containers are labelled MP4, which PowerPoint reads.
async function videoData(blob: Blob): Promise<string> {
  const mime = blob.type === "video/webm" ? "video/webm" : "video/mp4";
  return (await blobToDataUrl(blob)).replace(/^data:[^;,]*/, `data:${mime}`).replace(/^data:/, "");
}

async function backdropImage(asset: BackgroundAsset): Promise<string> {
  const blob = await loadVideoBlob(asset.id);
  if (!blob) throw new Error(`The background "${asset.name}" is missing from this browser. Add it again in the Background step.`);
  return (await blobToDataUrl(blob)).slice(5);
}

const darkenRect = (darken: number) => ({
  x: 0,
  y: 0,
  w: SW,
  h: SH,
  fill: { color: "000000", transparency: 100 - darken },
  line: { type: "none" as const },
});

// PowerPoint cannot loop an embedded video from pptxgenjs, so a video backdrop plays once on each slide.
async function addVideoBackdrop(pres: PptxGenJS, slide: PptxSlide, backdrop: ResolvedBackdrop) {
  const { asset, darken } = backdrop;
  await addVideoSlide(slide, { kind: "file", id: asset.id, name: asset.name, poster: asset.poster }, FULL_SLIDE);
  if (darken > 0) slide.addShape(pres.ShapeType.rect, darkenRect(darken));
}

export async function exportPptx(a: Assembly) {
  return exportSlides({ title: a.title, date: a.date, slides: a.slides ?? [], templateId: a.templateId, sectionTemplates: a.sectionTemplates, font: a.font, backgroundColor: a.backgroundColor, logo: a.showLogo === false ? undefined : a.logo, library: a });
}

export async function exportSlides({ title, date, slides, templateId, sectionTemplates = {}, font, backgroundColor, logo, library = {} }: {
  title: string;
  date?: string;
  slides: Slide[];
  templateId: string;
  sectionTemplates?: Partial<Record<SlideKind, string>>;
  font?: string;
  backgroundColor?: string;
  logo?: Assembly["logo"];
  library?: Pick<Assembly, "backgrounds" | "background">;
}) {
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pres = new PptxGenJS();
  pres.layout = "LAYOUT_16x9";
  pres.title = title || "Assembly";

  // Each image backdrop becomes a slide master, so the picture is stored once rather than on every slide.
  const backdrops = slides.map((sl) => slideBackdrop(library, sl));
  const masters = new Map<string, string>();
  for (const backdrop of backdrops) {
    if (backdrop?.asset.kind !== "image") continue;
    const key = `${backdrop.asset.id}:${backdrop.darken}`;
    if (masters.has(key)) continue;
    const name = `Backdrop${masters.size + 1}`;
    masters.set(key, name);
    pres.defineSlideMaster({
      title: name,
      background: { data: await backdropImage(backdrop.asset) },
      objects: backdrop.darken > 0 ? [{ rect: darkenRect(backdrop.darken) }] : [],
    });
  }

  const songPositions = songIndexes(slides);
  for (const [index, sl] of slides.entries()) {
    const backdrop = backdrops[index];
    const base = presentationTemplate(sectionTemplates[sl.kind] ?? templateId, backgroundColor);
    const t = backdrop ? backdropTemplate(base) : base;
    const found = layoutFor(t, sl);
    const masterName = backdrop?.asset.kind === "image" ? masters.get(`${backdrop.asset.id}:${backdrop.darken}`) : undefined;
    // A slide background would override the master's picture, so only set it when there is no image master.
    const slide = pres.addSlide(masterName ? { masterName } : undefined);
    if (!masterName) slide.background = { color: t.bg };
    if (backdrop?.asset.kind === "video") await addVideoBackdrop(pres, slide, backdrop);

    if (found) {
      const { layout } = found;
      const artworkBackground = backdrop ? undefined : backgroundFor(t, sl, songPositions[index]);
      if (!backdrop && (t.id !== BLANK_TEMPLATE_ID || sl.backgroundImage)) {
        const artwork = sl.backgroundImage
          ? await renderPhotoBackground(t, found.name, layout, sl.backgroundImage.data, sl.backgroundImage.sourceUrl)
          : artworkBackground
            ? await renderBackground(t, artworkBackground)
            : await renderArt(t, found.name, layout);
        slide.addImage({ data: artwork.slice(5), x: 0, y: 0, w: SW, h: SH });
      }
      if (sl.image && layout.image) slide.addImage({ data: sl.image.slice(5), ...inch(layout.image), sizing: { type: "cover", ...inch(layout.image) } });
      if (sl.image2 && layout.image2) slide.addImage({ data: sl.image2.slice(5), ...inch(layout.image2), sizing: { type: "cover", ...inch(layout.image2) } });
      if (sl.picture) addPicture(slide, sl.picture);
      for (const [box, text, boxFont, fit, reading] of [
        ...(!layout.hideTitle ? [[layout.title, sl.title, sl.font || font || t.fontTitle, !!layout.fitTitle, false] as const] : []),
        ...(!layout.hideBody ? [[layout.body, sl.body, sl.font || font || t.fontBody, true, isReadingSlide(sl)] as const] : []),
      ] as const) {
        const content = reading ? text.trim() : text;
        slide.addText(box.caps ? content.toUpperCase() : content, {
          ...inch(box),
          fontFace: boxFont,
          fontSize: fit ? (reading ? readingFontSize(box, text) : fitSize(box, text)) : box.size,
          color: box.color,
          align: box.align,
          valign: "middle",
          charSpacing: box.spacing,
          lineSpacingMultiple: reading ? 1.3 : 1.1,
          margin: 0,
        });
      }
      if (logo && !sl.video) slide.addImage({ data: logo.data.slice(5), ...inch({ x: logo.x, y: logo.y, w: logo.width, h: logo.height }) });
      if (sl.video) await addVideoSlide(slide, sl.video, sl.videoFrame ?? FULL_SLIDE);
      continue;
    }

    if (!masterName) slide.background = { color: t.bg };
    const isSong = sl.kind === "song";
    const lines = sl.body.split("\n").length;
    const longest = Math.max(0, ...sl.body.split("\n").map((l) => l.length));
    const size = Math.max(20, Math.min(44, Math.floor(300 / Math.max(lines * 1.25, longest / 4, 5)) + 14));

    if (sl.picture) addPicture(slide, sl.picture);
    slide.addText(sl.title, {
      x: 0.6, y: 0.3, w: 8.8, h: 0.7,
      fontFace: sl.font || font || t.fontTitle, fontSize: isSong ? 16 : 34, color: t.accent,
      align: "center", bold: !isSong, charSpacing: isSong ? 4 : 0,
    });
    slide.addShape(pres.ShapeType.line, { x: 4.4, y: 1.05, w: 1.2, h: 0, line: { color: t.accent, width: 1 } });
    slide.addText(sl.body, {
      x: 0.6, y: 1.25, w: 8.8, h: 4,
      fontFace: sl.font || font || t.fontBody, fontSize: size, color: t.fg,
      align: "center", valign: "middle", fit: "shrink", lineSpacingMultiple: 1.1,
    });
    if (logo && !sl.video) slide.addImage({ data: logo.data.slice(5), ...inch({ x: logo.x, y: logo.y, w: logo.width, h: logo.height }) });
    if (sl.video) await addVideoSlide(slide, sl.video, sl.videoFrame ?? FULL_SLIDE);
  }
  const photoCredits = [...new Map(
    slides.flatMap((item) => item.backgroundImage?.sourceUrl
      ? [[item.backgroundImage.sourceUrl, item.backgroundImage] as const]
      : []),
  ).values()];
  if (photoCredits.length) {
    const creditTemplate = presentationTemplate(templateId, backgroundColor);
    const creditSlide = pres.addSlide();
    creditSlide.background = { color: creditTemplate.bg };
    creditSlide.addText("Photo credits", {
      x: 0.5, y: 0.35, w: 9, h: 0.55,
      fontFace: creditTemplate.fontTitle, fontSize: 28, bold: true,
      color: creditTemplate.fg, margin: 0,
    });
    const rows = Math.ceil(photoCredits.length / 2);
    const rowHeight = Math.min(0.42, 4.25 / rows);
    photoCredits.forEach((credit, index) => {
      const column = Math.floor(index / rows);
      const row = index % rows;
      const provider = credit.providerLabel ?? "Wikimedia Commons";
      const attribution = provider.includes("Unsplash")
        ? `Photo by ${credit.artist} on Unsplash · "${credit.title}"`
        : `"${credit.title}" by ${credit.artist} · ${provider} · ${credit.license}`;
      creditSlide.addText(attribution, {
        x: column ? 5.2 : 0.5,
        y: 1.15 + row * rowHeight,
        w: 4.3,
        h: rowHeight - 0.03,
        fontFace: font || DEFAULT_FONT,
        fontSize: Math.min(13, Math.max(8, rowHeight * 28)),
        color: creditTemplate.fg,
        margin: 0.02,
        breakLine: false,
        fit: "shrink",
        hyperlink: { url: credit.sourceUrl },
      });
    });
    if (logo) creditSlide.addImage({ data: logo.data.slice(5), ...inch({ x: logo.x, y: logo.y, w: logo.width, h: logo.height }) });
  }
  const safe = (title || "assembly").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "presentation";
  const blob = await deduplicateMedia(await pres.write({ outputType: "arraybuffer" }) as ArrayBuffer);
  downloadBlob(blob, `${safe}${date ? "-" + date : ""}.pptx`);
}

// pptxgenjs stores every slide's media separately, so the same video or image is embedded once per slide.
// Point the duplicate relationships at a single copy and drop the rest to keep the file small.
async function deduplicateMedia(buffer: ArrayBuffer): Promise<Blob> {
  const zip = await JSZip.loadAsync(buffer);
  const mime = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  if (!globalThis.crypto?.subtle) return new Blob([buffer], { type: mime });

  const canonical = new Map<string, string>();
  const replaced = new Map<string, string>();
  for (const name of Object.keys(zip.files).filter((n) => n.startsWith("ppt/media/") && !zip.files[n].dir)) {
    const bytes = await zip.file(name)!.async("arraybuffer");
    const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
    const first = canonical.get(digest);
    if (first) replaced.set(name.split("/").pop()!, first.split("/").pop()!);
    else canonical.set(digest, name);
  }
  if (!replaced.size) return new Blob([buffer], { type: mime });

  const rels = Object.keys(zip.files).filter((n) => /^ppt\/(slides|slideLayouts|slideMasters)\/_rels\/.+\.rels$/.test(n));
  for (const rel of rels) {
    const xml = await zip.file(rel)!.async("string");
    const next = xml.replace(/Target="\.\.\/media\/([^"]+)"/g, (match, file: string) => {
      const target = replaced.get(file);
      return target ? `Target="../media/${target}"` : match;
    });
    if (next !== xml) zip.file(rel, next);
  }
  for (const name of Object.keys(zip.files)) {
    if (name.startsWith("ppt/media/") && replaced.has(name.split("/").pop()!)) zip.remove(name);
  }
  return zip.generateAsync({ type: "blob", mimeType: mime, compression: "DEFLATE" });
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
