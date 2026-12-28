"use client";

import { useEffect, useState } from "react";
import { listWishes, WISH_ADDED } from "@/lib/data";
import { s } from "@/lib/i18n";
import type { Lang, Wedding, Wish } from "@/lib/types";
import { Reveal, Section } from "./Section";

const timeAgo = (iso: string, lang: Lang) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 6e4);
  const rtf = new Intl.RelativeTimeFormat(lang === "ms" ? "ms" : "en", { numeric: "auto" });
  if (mins < 60) return rtf.format(-mins, "minute");
  if (mins < 1440) return rtf.format(-Math.round(mins / 60), "hour");
  return rtf.format(-Math.round(mins / 1440), "day");
};

/** The wishes guests sent with their RSVP, newest first, without their look. */
export function useWishes() {
  const [wishes, setWishes] = useState<Wish[]>([]);

  useEffect(() => {
    const add = (e: Event) => setWishes((w) => [(e as CustomEvent<Wish>).detail, ...w]);
    window.addEventListener(WISH_ADDED, add);
    listWishes()
      .then(setWishes)
      .catch(() => setWishes([]));
    return () => window.removeEventListener(WISH_ADDED, add);
  }, []);

  return wishes;
}

export const timeAgoLabel = timeAgo;

/** Rows show the newest wishes; "see all" lists every one. */
const NEWEST = 24;
/** The card column is at most 480px wide, so one pass of a row must be wider than that to loop unseen. */
const MIN_PASS = 520;
const SPEED = 20; // px per second

const cardWidth = (w: Wish) => (w.message.length > 140 ? 300 : w.message.length > 65 ? 250 : 210);

/** One row of wishes sliding sideways for ever: the same pass twice, moved by exactly one pass. */
function Drift({ wishes, reverse, paused }: { wishes: Wish[]; reverse?: boolean; paused: boolean }) {
  const once = wishes.reduce((sum, w) => sum + cardWidth(w) + 14, 0);
  const repeats = Math.ceil(MIN_PASS / once);
  const pass = Array.from({ length: repeats }, () => wishes).flat();
  return (
    <div className="drift-lane">
      <ul
        className="drift flex w-max"
        style={{
          animationDuration: `${(once * repeats) / SPEED}s`,
          animationDirection: reverse ? "reverse" : "normal",
          animationPlayState: paused ? "paused" : undefined,
        }}
      >
        {[...pass, ...pass].map((w, i) => (
          <li key={`${w.id}-${i}`} aria-hidden={i >= wishes.length} className="flex shrink-0 pr-3.5">
            <div
              className="flex flex-col justify-between gap-3.5 rounded-[4px_26px_4px_26px] bg-bg-3 px-[22px] py-5"
              style={{ width: cardWidth(w) }}
            >
              <p className="line-clamp-4 break-words font-serif text-[1.18rem] leading-snug text-ink">{w.message}</p>
              <p className="truncate font-sans text-sm text-ink-soft">{w.name}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Guestbook({ w, lang }: { w: Wedding; lang: Lang }) {
  const wishes = useWishes();
  const [paused, setPaused] = useState(false);
  const [all, setAll] = useState(false);
  const [openedAt] = useState(() => Date.now());

  // Wishes are written in the RSVP form, so the invitation to write one follows that form.
  const canWrite = w.sections.rsvp && !(w.rsvp.deadline && openedAt > new Date(`${w.rsvp.deadline}T23:59:59+08:00`).getTime());
  const newest = wishes.slice(0, NEWEST);
  // Two rows need enough wishes that a guest doesn't see the same one twice at once.
  const rows = newest.length < 6 ? [newest] : [newest.filter((_, i) => i % 2 === 0), newest.filter((_, i) => i % 2 === 1)];

  return (
    <Section id="ucapan" eyebrow={s("guestbook", lang)} title={s("guestbook", lang)}>
      <Reveal>
        {wishes.length === 0 ? (
          <p className="py-2 text-center font-serif text-lg italic text-ink-soft">{s("noWishes", lang)}</p>
        ) : all ? (
          <ul tabIndex={0} aria-label={s("guestbook", lang)} className="max-h-[26rem] overflow-y-auto px-2 [scrollbar-color:var(--gold-lo)_transparent] [scrollbar-width:thin]">
            {wishes.map((x) => (
              <li key={x.id} className="border-b border-card-line py-4 last:border-0">
                <p className="break-words font-serif text-[1.18rem] leading-snug text-ink">{x.message}</p>
                <p className="mt-1.5 font-sans text-sm text-ink-soft">
                  {x.name} <span className="text-ink-mute">· {timeAgo(x.created_at, lang)}</span>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="-mx-6 grid gap-3.5">
            {rows.map((row, i) => (
              <Drift key={i} wishes={row} reverse={i === 1} paused={paused} />
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          {wishes.length > 0 && !all && (
            <button type="button" onClick={() => setPaused((p) => !p)} className="btn-ghost motion-reduce:!hidden">
              {s(paused ? "resume" : "pause", lang)}
            </button>
          )}
          {wishes.length > 0 && (
            <button type="button" onClick={() => setAll((a) => !a)} className="btn-ghost">
              {s(all ? "closeList" : "seeAll", lang)}
            </button>
          )}
          {canWrite && (
            <a href="#rsvp" className="btn-gold">
              {s("writeWish", lang)}
            </a>
          )}
        </div>
      </Reveal>
    </Section>
  );
}
