"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { listWishes, WISH_ADDED } from "@/lib/data";
import { s } from "@/lib/i18n";
import type { Lang, Wedding, Wish } from "@/lib/types";
import { Hibiscus } from "../ornaments";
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

/** Type size for a wish: a short one is set large, a long one small enough to read in one piece. */
const sizeFor = (n: number) =>
  n > 350 ? "text-[1.06rem]" : n > 220 ? "text-[1.2rem]" : n > 120 ? "text-[1.45rem]" : n > 65 ? "text-[1.7rem]" : "text-[1.95rem]";

/** One wish at a time, fading to the next by itself. Swipe or use the buttons to move. */
function OneVoice({ wishes, lang }: { wishes: Wish[]; lang: Lang }) {
  const reduced = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const startX = useRef(0);

  const count = wishes.length;
  const wish = wishes[idx % count];
  const auto = playing && !reduced && count > 1;
  const go = (dir: 1 | -1) => setIdx((i) => (i + dir + count) % count);

  useEffect(() => {
    if (!auto) return;
    // Longer wishes stay on screen longer.
    const timer = setTimeout(() => setIdx((i) => (i + 1) % count), 3800 + wish.message.length * 38);
    return () => clearTimeout(timer);
  }, [auto, count, idx, wish.message.length]);

  // Room for the longest wish, so the page below doesn't jump as they change.
  const longest = Math.max(...wishes.map((w) => w.message.length));
  const room = longest > 220 ? "min-h-[21rem]" : longest > 120 ? "min-h-[17rem]" : "min-h-[13rem]";
  const round = "btn-ghost !h-12 !w-12 !p-0";

  return (
    <div>
      <Hibiscus size={60} className="mx-auto text-gold" />
      <div
        className={`flex touch-pan-y items-center justify-center py-5 text-center ${room}`}
        onPointerDown={(e) => {
          startX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          const moved = e.clientX - startX.current;
          if (count > 1 && Math.abs(moved) > 40) go(moved < 0 ? 1 : -1);
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.figure
            key={wish.id}
            aria-live={auto ? "off" : "polite"}
            className="w-full"
            initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(6px)" }}
            transition={{ duration: reduced ? 0 : 0.5, ease: "easeOut" }}
          >
            <blockquote className={`text-balance break-words font-serif italic leading-[1.32] text-ink ${sizeFor(wish.message.length)}`}>
              “{wish.message}”
            </blockquote>
            <figcaption className="mt-5 font-sans">
              <span className="block break-words text-base text-gold">{wish.name}</span>
              <span className="mt-0.5 block text-sm text-ink-mute">{timeAgo(wish.created_at, lang)}</span>
            </figcaption>
          </motion.figure>
        </AnimatePresence>
      </div>
      {count > 1 && (
        <div className="flex justify-center gap-4">
          <button type="button" aria-label={s("prevWish", lang)} onClick={() => go(-1)} className={round}>
            <ChevronLeft size={20} />
          </button>
          {!reduced && (
            <button type="button" aria-label={s(playing ? "pause" : "resume", lang)} onClick={() => setPlaying((p) => !p)} className={round}>
              {playing ? <Pause size={18} /> : <Play size={18} />}
            </button>
          )}
          <button type="button" aria-label={s("nextWish", lang)} onClick={() => go(1)} className={round}>
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}

export function Guestbook({ w, lang }: { w: Wedding; lang: Lang }) {
  const wishes = useWishes();
  const [all, setAll] = useState(false);
  const [openedAt] = useState(() => Date.now());

  // Wishes are written in the RSVP form, so the invitation to write one follows that form.
  const canWrite = w.sections.rsvp && !(w.rsvp.deadline && openedAt > new Date(`${w.rsvp.deadline}T23:59:59+08:00`).getTime());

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
          // Starts over at the newest wish when one arrives, so a guest sees their own at once.
          <OneVoice key={wishes[0].id} wishes={wishes} lang={lang} />
        )}

        <div className="mt-8 flex flex-col items-center gap-3">
          {canWrite && (
            <a href="#rsvp" className="btn-gold">
              {s("writeWish", lang)}
            </a>
          )}
          {wishes.length > 1 && (
            <button type="button" onClick={() => setAll((a) => !a)} className="btn-ghost">
              {s(all ? "closeList" : "seeAll", lang)}
            </button>
          )}
        </div>
      </Reveal>
    </Section>
  );
}
