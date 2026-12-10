"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAssemblies, useSoundFaithDiscoveryEligibility } from "@/lib/assemblies";
import { exportPptx } from "@/lib/export";
import { requestPresentationFullscreen } from "@/lib/fullscreen";
import { editorStepsFor, type EditorStep } from "@/lib/featured";
import type { Assembly } from "@/lib/types";
import { DetailsTab } from "@/components/DetailsTab";
import { SongsTab } from "@/components/SongsTab";
import { FeaturedHymnsTab } from "@/components/FeaturedHymnsTab";
import { ContentTab } from "@/components/ContentTab";
import { ReviewTab } from "@/components/ReviewTab";
import { Icon, type IconName } from "@/components/Icon";
import { PresentButton } from "@/components/PresentButton";

const STEP_ICON: Record<EditorStep, IconName> = {
  Template: "layout",
  Content: "book",
  Songs: "music",
  Slides: "present",
};
const STEP_EXIT_MS = 200;

export function AssemblyEditor({ id }: { id: string }) {
  const [assemblies, setAssemblies] = useAssemblies();
  const [, setDiscoveryEligible] = useSoundFaithDiscoveryEligibility();
  // Null until the user navigates, so the starting step can depend on the assembly once it loads.
  const [tabState, setTabState] = useState<EditorStep | null>(null);
  const [shownState, setShownState] = useState<EditorStep | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const swapTimerRef = useRef(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [presentationError, setPresentationError] = useState("");
  const [presentRequest, setPresentRequest] = useState(0);
  const handledPresentRequestRef = useRef(0);
  const a = assemblies.find((x) => x.id === id);
  const steps = editorStepsFor(a?.featured);
  const startStep: EditorStep = a?.featured ? "Slides" : "Template";
  const tab = tabState ?? startStep;
  const shown = shownState ?? startStep;
  const goTo = (next: EditorStep) => {
    if (next === tab) return;
    handledPresentRequestRef.current = presentRequest;
    setTabState(next);
    setDirection(steps.indexOf(next) > steps.indexOf(shown) ? "forward" : "back");
    setLeaving(true);
    window.clearTimeout(swapTimerRef.current);
    swapTimerRef.current = window.setTimeout(() => {
      setShownState(next);
      setLeaving(false);
    }, STEP_EXIT_MS);
  };
  const requestPresentation = useCallback(() => {
    setPresentationError("");
    window.clearTimeout(swapTimerRef.current);
    setTabState("Slides");
    setShownState("Slides");
    setLeaving(false);
    setPresentRequest((request) => request + 1);
    void requestPresentationFullscreen(true).catch((error: unknown) => {
      setPresentationError(error instanceof Error ? error.message : "Could not enter fullscreen.");
    });
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  useEffect(() => () => window.clearTimeout(swapTimerRef.current), []);

  useEffect(() => {
    const onPresent = () => requestPresentation();
    window.addEventListener("assembly:present", onPresent);
    return () => window.removeEventListener("assembly:present", onPresent);
  }, [requestPresentation]);

  if (!a) {
    return (
      <p className="text-stone-500">
        Assembly not found. <Link href="/" className="underline">Back to assemblies</Link>
      </p>
    );
  }

  const update = (patch: Partial<Assembly>) =>
    setAssemblies((l) => l.map((x) => (x.id === id ? { ...x, ...patch, updatedAt: Date.now() } : x)));

  const exportAssembly = async () => {
    if (!a.slides?.length) {
      setExportError("There are no slides to export. Add a slide first.");
      return;
    }
    setExporting(true);
    setExportError("");
    try {
      await exportPptx(a);
      setDiscoveryEligible(true);
    } catch (e) {
      setExportError(`Export failed: ${e instanceof Error ? e.message : "unknown error"}`);
    } finally {
      setExporting(false);
    }
  };
  return (
    <div className="space-y-8 overflow-x-clip pb-28 sm:space-y-10 sm:pb-32">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow flex items-center gap-3"><span className="gold-rule" aria-hidden="true" />{shown}</p>
          <h1 className="mt-2 truncate font-display text-2xl font-medium tracking-tight text-stone-900 sm:text-3xl">{a.title}</h1>
        </div>
        <Link href="/" aria-label="Home" title="Home" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
          <Icon name="home" className="h-6 w-6" />
        </Link>
      </header>
      {(exportError || presentationError) && tab !== "Slides" && (
        <div className="space-y-2">
          {exportError && <p role="alert" className="rounded-xl border border-red-500 p-3 text-sm text-red-600">{exportError}</p>}
          {presentationError && <p role="status" className="text-sm text-amber-700">{presentationError}</p>}
        </div>
      )}

      <div key={shown} className={`step-panel ${direction === "forward" ? "is-forward" : "is-back"} ${leaving ? "is-leaving" : ""}`}>
        {shown === "Template" && <DetailsTab a={a} update={update} />}
        {shown === "Content" && <ContentTab a={a} update={update} />}
        {shown === "Songs" && (a.featured === "mass" ? <FeaturedHymnsTab a={a} update={update} /> : <SongsTab a={a} update={update} />)}
        {shown === "Slides" && <ReviewTab a={a} update={update} exportError={exportError} presentationError={presentationError} presentRequest={presentRequest} handledPresentRequestRef={handledPresentRequestRef} />}
      </div>

      <nav aria-label="Assembly steps" className="fixed inset-x-0 bottom-0 z-30 !mb-0 border-t border-stone-200/70 bg-surface/90 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] shadow-[var(--shadow-lift)] backdrop-blur-xl sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:w-max sm:-translate-x-1/2 sm:rounded-full sm:border sm:p-2 sm:pb-2 sm:pl-3">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 block h-px bg-stone-200 sm:hidden" />
        <span aria-hidden="true" className="absolute left-0 top-0 block h-px bg-accent transition-[width] duration-500 sm:hidden" style={{ width: `${steps.length > 1 ? (steps.indexOf(tab) / (steps.length - 1)) * 100 : 100}%` }} />
        <div className="flex items-center justify-between gap-2 px-3 pt-3 sm:gap-3 sm:px-0 sm:pt-0">
          <ol className="flex min-w-0 items-center gap-1 sm:gap-1.5">
            {steps.map((step) => (
              <li key={step} className="shrink-0">
                <button
                  type="button"
                  aria-current={tab === step ? "step" : undefined}
                  aria-label={step}
                  title={step}
                  onClick={() => goTo(step)}
                  className={`stepper-item flex items-center gap-1.5 rounded-full py-0.5 pr-1 transition sm:pr-3 ${tab === step ? "is-current" : ""}`}
                >
                  <span className="stepper-number grid h-8 w-8 place-items-center rounded-full border sm:h-9 sm:w-9">
                    <Icon name={STEP_ICON[step]} className="h-4 w-4" />
                  </span>
                  <span className={`${tab === step ? "" : "hidden"} whitespace-nowrap text-xs font-medium sm:inline sm:text-sm`}>{step}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="flex items-center gap-2 sm:gap-2.5">
            <DownloadButton disabled={exporting} onClick={() => void exportAssembly()} className="icon-btn !h-12 !w-12 border border-stone-200 bg-surface" />
            <PresentButton size="md" onClick={requestPresentation} />
          </div>
        </div>
      </nav>
    </div>
  );
}

function DownloadButton({ onClick, disabled, className }: { onClick: () => void; disabled: boolean; className: string }) {
  return (
    <button type="button" className={className} aria-label="Download PowerPoint" title="Download PowerPoint" disabled={disabled} onClick={onClick}>
      <Icon name="download" className="h-5 w-5" />
    </button>
  );
}

