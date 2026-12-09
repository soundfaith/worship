"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { blankAssembly, duplicateAssembly, useAssemblies, useLogoPreference, usePreferredFont, useRecurring, useSoundFaithDiscoveryEligibility } from "@/lib/assemblies";
import { buildSlides, coverSlide, formatDate } from "@/lib/slides";
import { applyFeaturedDraft, type FeaturedDraft } from "@/lib/featured";
import { requestPresentationFullscreen } from "@/lib/fullscreen";
import { getTemplate, TEMPLATES } from "@/lib/templates";
import type { Assembly, Slide } from "@/lib/types";
import { Icon, IconButton } from "@/components/Icon";
import { SlideView } from "@/components/SlideView";
import { Presentation } from "@/components/Presentation";
import { PresentButton } from "@/components/PresentButton";
import { ConfirmDialog, PromptDialog } from "@/components/Modal";
import { FeaturedDialog, type FeaturedKind } from "@/components/FeaturedDialog";
import { MassConfigDialog } from "@/components/MassConfigDialog";

const FEATURED: { kind: FeaturedKind; title: string; description: string; art: string }[] = [
  { kind: "mass", title: "This Sunday's Mass", description: "Readings by reference, responses, creed, and hymn slots.", art: "/featured/mass-card.svg" },
  { kind: "rosary", title: "Rosary", description: "Today's mystery or a set of mysteries, full or simplified.", art: "/featured/rosary-card.svg" },
  { kind: "divine-mercy", title: "Divine Mercy Chaplet", description: "Opening prayer, five decades, and closing, full or simplified.", art: "/featured/divine-mercy-card.svg" },
];

export default function Home() {
  const router = useRouter();
  const [assemblies, setAssemblies] = useAssemblies();
  const [discoveryEligible, setDiscoveryEligible] = useSoundFaithDiscoveryEligibility();
  const [recurring] = useRecurring();
  const [preferredFont] = usePreferredFont();
  const [logoPreference] = useLogoPreference();
  const [q, setQ] = useState("");
  const [deleteAssembly, setDeleteAssembly] = useState<Assembly | null>(null);
  const [duplicateTarget, setDuplicateTarget] = useState<Assembly | null>(null);
  const [featuredKind, setFeaturedKind] = useState<FeaturedKind | null>(null);
  const [presenting, setPresenting] = useState<{ assembly: Assembly; slides: Slide[] } | null>(null);
  const [presentationError, setPresentationError] = useState("");
  const presentationRequestRef = useRef(0);
  const featuredTrack = useRef<HTMLUListElement>(null);
  const scrollFeatured = (direction: 1 | -1) => {
    const track = featuredTrack.current;
    if (!track) return;
    const card = track.firstElementChild as HTMLElement | null;
    const step = card ? card.offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0) : track.clientWidth;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };
  const needle = q.trim().toLowerCase();

  useEffect(() => {
    if (assemblies.length > 0 && !discoveryEligible) setDiscoveryEligible(true);
  }, [assemblies.length, discoveryEligible, setDiscoveryEligible]);

  const sorted = [...assemblies].sort((a, b) => b.date.localeCompare(a.date));

  const create = (from?: Assembly, title?: string) => {
    const a = from ? duplicateAssembly(from) : blankAssembly(preferredFont || undefined);
    if (title) a.title = title;
    if (!from && logoPreference) {
      a.logo = structuredClone(logoPreference);
      a.showLogo = true;
    }
    setAssemblies((l) => [...l, a]);
    setDiscoveryEligible(true);
    router.push(`/assembly/${a.id}`);
  };

  const createFeatured = (draft: FeaturedDraft) => {
    const a = applyFeaturedDraft(blankAssembly(preferredFont || undefined), draft);
    setAssemblies((l) => [...l, a]);
    setDiscoveryEligible(true);
    router.push(`/assembly/${a.id}`);
  };

  const inAssembly = (a: Assembly) => {
    const searchable = [
      a.title,
      a.activity,
      a.theme,
      a.presider,
      formatDate(a.date),
    ]
      .filter(Boolean)
      .map((x) => x.toLowerCase());

    const songMatch = a.songs.some((song) =>
      song.title.toLowerCase().includes(needle)
    );

    return searchable.some((x) => x.includes(needle)) || songMatch;
  };

  const aHits = needle ? sorted.filter(inAssembly) : sorted;
  const closePresentation = useCallback(() => {
    presentationRequestRef.current++;
    setPresenting(null);
    setPresentationError("");
  }, []);
  const present = (assembly: Assembly) => {
    setPresentationError("");
    try {
      const slides = assembly.slides ?? buildSlides(assembly);
      if (!slides.length) {
        setPresentationError("There are no slides to present. Add a slide first.");
        return;
      }
      const request = ++presentationRequestRef.current;
      setPresenting({ assembly, slides });
      void requestPresentationFullscreen().then(() => {
        if (presentationRequestRef.current !== request && document.fullscreenElement) {
          void document.exitFullscreen().catch((error: unknown) => console.error("Could not exit fullscreen:", error));
        }
      }, (error: unknown) => {
        if (presentationRequestRef.current === request) {
          setPresentationError(error instanceof Error ? error.message : "Could not enter fullscreen.");
        }
      });
    } catch (error) {
      setPresentationError(`Could not prepare presentation: ${error instanceof Error ? error.message : "unknown error"}`);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-7 sm:space-y-14 sm:px-6 sm:py-12">
        <section className="relative overflow-hidden rounded-[2rem] border border-stone-200 bg-surface px-6 py-10 shadow-[var(--shadow)] sm:px-12 sm:py-14">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent/15 blur-3xl" />
          <div className="relative grid items-center gap-12 md:grid-cols-[1.2fr_1fr]">
            <div className="min-w-0">
              <p className="eyebrow flex items-center gap-3"><span className="gold-rule" aria-hidden="true" />SoundFaith · Assembly</p>
              <h1 className="mt-5 font-display text-[2.6rem] font-medium leading-[1.05] tracking-tight text-stone-900 sm:text-6xl">
                Every gathering, <em className="font-display italic text-accent">prepared with care.</em>
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-stone-500">
                Plan the readings, songs, and slides for your next prayer service, then present or export in a few clicks.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button type="button" className="btn btn-primary !px-6 !py-3 !text-base !rounded-xl" onClick={() => create()}>
                  <Icon name="plus" className="h-5 w-5" /> New assembly
                </button>
                <Link href="/songs" className="btn !px-6 !py-3 !text-base !rounded-xl">Browse songs</Link>
              </div>
              {presentationError && !presenting && <p role="alert" className="mt-4 text-sm text-red-600">{presentationError}</p>}
            </div>
            <SlideStack />
          </div>
        </section>

        <section className="space-y-6" aria-labelledby="featured-heading">
          <div className="flex items-center justify-between gap-4">
            <h2 id="featured-heading" className="eyebrow flex items-center gap-3">
              <span className="gold-rule" aria-hidden="true" />Featured assemblies
            </h2>
            <div className="flex gap-1">
              <button type="button" className="icon-btn" aria-label="Previous featured assembly" onClick={() => scrollFeatured(-1)}>
                <Icon name="chevron" className="h-5 w-5 rotate-90" />
              </button>
              <button type="button" className="icon-btn" aria-label="Next featured assembly" onClick={() => scrollFeatured(1)}>
                <Icon name="chevron" className="h-5 w-5 -rotate-90" />
              </button>
            </div>
          </div>
          <ul ref={featuredTrack} className="-my-2 flex snap-x snap-mandatory gap-4 overflow-x-auto py-2 [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden">
            {FEATURED.map((f) => (
              <li key={f.kind} className="w-[82%] shrink-0 snap-start sm:w-[44%]">
                <button type="button" className="card card-interactive group flex w-full flex-col overflow-hidden text-left" onClick={() => setFeaturedKind(f.kind)}>
                  <span className="relative block aspect-[16/9] w-full overflow-hidden">
                    <Image src={f.art} alt="" fill unoptimized sizes="(min-width: 640px) 44vw, 82vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  </span>
                  <span className="block p-6">
                    <span className="block font-display text-2xl leading-tight text-stone-900">{f.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-stone-500">{f.description}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

      <section className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {(aHits.length > 0 || needle) && (
              <h2 className="eyebrow flex items-center gap-3">
                <span className="gold-rule" aria-hidden="true" />
                {needle ? "Matching assemblies" : `My assemblies · ${sorted.length}`}
              </h2>
            )}
          </div>
          {assemblies.length > 0 && (
            <div className="relative w-full sm:max-w-xs">
              <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-stone-400" />
              <input
                className="input !py-2.5 !pl-11"
                placeholder="Search assemblies and songs…"
                aria-label="Global search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          )}
        </div>

        {!needle && aHits.length === 0 ? (
          <div className="rounded-[1.5rem] border border-dashed border-stone-300 px-6 py-16 text-center">
            <span className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-accent/12 text-accent">
              <Icon name="cross" className="h-6 w-6" />
            </span>
            <p className="font-display text-2xl text-stone-900">No assemblies yet</p>
            <p className="mx-auto mt-2 max-w-sm text-stone-500">
              Create your first assembly to begin planning the readings, songs, and slides.
            </p>
          </div>
        ) : (
          <>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {aHits.map((a, index) => (
                <AssemblyCard
                  key={a.id}
                  a={a}
                  style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
                  onPresent={() => present(a)}
                  onDuplicate={() => setDuplicateTarget(a)}
                  onDelete={() => setDeleteAssembly(a)}
                />
              ))}
            </ul>

            {aHits.length === 0 && needle && (
              <p className="py-8 text-center text-stone-500">
                No assemblies match.
              </p>
            )}
          </>
        )}
      </section>
      </div>

      {discoveryEligible && (
        <footer className="mt-12 border-t border-stone-200/80">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5 text-xs text-stone-500">
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-stone-100">
                <Image src="/soundfaith.svg" alt="" width={20} height={20} className="size-4 opacity-80" />
              </span>
              <p className="truncate">
                <span className="font-medium text-stone-700">Built by SoundFaith</span>
                <span className="hidden sm:inline">
                  <span className="mx-1.5">·</span>
                  Catholic prayer, Scripture, worship and formation tools.
                </span>
              </p>
            </div>
            <a
              href="https://soundfaith.app"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-xs font-medium text-stone-600 transition hover:text-stone-900"
            >
              Explore SoundFaith →
            </a>
          </div>
        </footer>
      )}
      {deleteAssembly && <ConfirmDialog title="Delete assembly?" message={`“${deleteAssembly.title || "Untitled assembly"}” will be permanently deleted from this browser.`} confirmLabel="Delete assembly" onCancel={() => setDeleteAssembly(null)} onConfirm={() => {
        setAssemblies((list) => list.filter((item) => item.id !== deleteAssembly.id));
        setDeleteAssembly(null);
      }} />}
      {duplicateTarget && (
        <PromptDialog
          title="Duplicate assembly"
          label="New title"
          defaultValue={`${duplicateTarget.title || 'Untitled assembly'} (copy)`}
          confirmLabel="Duplicate"
          onCancel={() => setDuplicateTarget(null)}
          onConfirm={(title) => {
            create(duplicateTarget, title);
            setDuplicateTarget(null);
          }}
        />
      )}
      {featuredKind === "mass" && (
        <MassConfigDialog
          onClose={() => setFeaturedKind(null)}
          onCreate={(draft) => {
            setFeaturedKind(null);
            createFeatured(draft);
          }}
        />
      )}
      {(featuredKind === "rosary" || featuredKind === "divine-mercy") && (
        <FeaturedDialog
          kind={featuredKind}
          onClose={() => setFeaturedKind(null)}
          onCreate={(draft) => {
            setFeaturedKind(null);
            createFeatured(draft);
          }}
        />
      )}
      {presenting && <Presentation assembly={presenting.assembly} slides={presenting.slides} onClose={closePresentation} error={presentationError} />}
    </div>
  );
}

function SlideStack() {
  return (
    <div aria-hidden="true" className="relative mx-auto h-64 w-full max-w-sm md:h-80">
      <div className="absolute left-[8%] top-[10%] h-[70%] w-[70%] -rotate-[10deg] rounded-2xl border border-stone-200 bg-stone-100 shadow-[var(--shadow)]" />
      <div className="absolute left-[16%] top-[6%] h-[70%] w-[70%] rotate-[6deg] rounded-2xl border border-stone-200 bg-surface shadow-[var(--shadow)]" />
      <div className="absolute left-[18%] top-[14%] flex h-[70%] w-[70%] flex-col items-center justify-center gap-4 rounded-2xl border border-accent/40 bg-gradient-to-br from-surface to-stone-100 shadow-[var(--shadow-lift)]">
        <svg viewBox="0 0 40 40" className="h-12 w-12" fill="none">
          <path d="M20 8v24M12 16h16" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="20" cy="20" r="17" stroke="var(--accent)" strokeOpacity="0.35" />
        </svg>
        <span className="h-px w-16 bg-accent/50" />
        <span className="h-1.5 w-28 rounded-full bg-stone-200" />
        <span className="h-1.5 w-20 rounded-full bg-stone-200" />
      </div>
    </div>
  );
}

function AssemblyCard({ a, onPresent, onDuplicate, onDelete, style }: { a: Assembly; onPresent: () => void; onDuplicate: () => void; onDelete: () => void; style?: React.CSSProperties }) {
  const template = getTemplate(a.sectionTemplates.welcome ?? a.templateId);
  return (
    <li style={style} className="card card-interactive assembly-card-enter group overflow-hidden">
      <Link href={`/assembly/${a.id}`} className="block" aria-label={`Open ${a.title || "assembly"}`}>
        <div className="overflow-hidden p-3 pb-0">
          <SlideView slide={a.slides?.find((s) => s.kind === "welcome") ?? coverSlide(a)} template={template} font={a.font} className="!shadow-none transition duration-500 group-hover:scale-[1.02]" />
        </div>
        <div className="px-5 pb-1 pt-4">
          <p className="eyebrow truncate !text-[0.66rem]">{formatDate(a.date)}</p>
          <p className="mt-1.5 truncate font-display text-2xl leading-tight text-stone-900">{a.title || "Untitled assembly"}</p>
          <p className="mt-1 truncate text-sm text-stone-500">
            {[a.activity, a.songs.length ? `${a.songs.length} ${a.songs.length === 1 ? "song" : "songs"}` : ""].filter(Boolean).join(" · ") || "\u00a0"}
          </p>
        </div>
      </Link>
      <div className="flex items-center justify-between border-t border-stone-200/70 px-3 py-2.5 pl-5">
        <PresentButton size="sm" label={`Present ${a.title || "assembly"}`} onClick={onPresent} />
        <span className="flex">
          <IconButton icon="copy" label="Duplicate assembly" onClick={onDuplicate} />
          <IconButton icon="trash" label="Delete assembly" danger onClick={onDelete} />
        </span>
      </div>
    </li>
  );
}


function Group({ title, show, children }: { title: string; show: boolean; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <div className="card p-5">
      <h3 className="eyebrow mb-3">{title}</h3>
      <div className="space-y-1.5 text-stone-700">{children}</div>
    </div>
  );
}
