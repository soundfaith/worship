"use client";
import { useEffect, useState } from "react";
import { MAX_DARKEN } from "@/lib/backdrop";
import type { BackdropSetting, BackgroundAsset } from "@/lib/types";
import { videoObjectUrl } from "@/lib/video";

export function BackdropThumb({ asset, className = "" }: { asset: BackgroundAsset; className?: string }) {
  const [loaded, setLoaded] = useState<{ id: string; url?: string }>();
  useEffect(() => {
    if (asset.kind !== "image") return;
    let live = true;
    videoObjectUrl(asset.id).then((url) => live && setLoaded({ id: asset.id, url }), () => undefined);
    return () => {
      live = false;
    };
  }, [asset.id, asset.kind]);
  const src = asset.kind === "image" ? (loaded?.id === asset.id ? loaded.url : undefined) : asset.poster;

  return (
    <div className={`relative overflow-hidden bg-stone-100 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />}
      {asset.kind === "video" && (
        <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">Video</span>
      )}
    </div>
  );
}

export function BackdropOptions({ asset, setting, onChange }: { asset: BackgroundAsset; setting: BackdropSetting; onChange: (setting: BackdropSetting) => void }) {
  return (
    <div className="space-y-3">
      {asset.kind === "video" && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={setting.loop}
            onChange={(event) => onChange({ ...setting, loop: event.target.checked })}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Loop continuously
        </label>
      )}
      <label className="block text-sm">
        <span className="flex justify-between text-stone-600">
          <span>Darken</span>
          <span className="tabular-nums">{setting.darken}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={MAX_DARKEN}
          step={5}
          value={setting.darken}
          aria-label="Darken background"
          onChange={(event) => onChange({ ...setting, darken: Number(event.target.value) })}
          className="mt-1 w-full accent-accent"
        />
      </label>
    </div>
  );
}
