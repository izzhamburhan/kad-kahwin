"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { listWishes, WISH_ADDED } from "@/lib/data";
import { s } from "@/lib/i18n";
import type { Lang, Wish } from "@/lib/types";
import { Panel, Reveal, Section } from "./Section";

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

export function Guestbook({ lang }: { lang: Lang }) {
  const wishes = useWishes();
  return (
    <Section id="ucapan" eyebrow={s("guestbook", lang)} title={s("guestbook", lang)}>
      <Reveal>
        <Panel>
          {wishes.length === 0 ? (
            <p className="py-6 text-center font-serif italic text-ink-mute">{s("noWishes", lang)}</p>
          ) : (
            <ul className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:thin]">
              <AnimatePresence initial={false}>
                {wishes.map((w) => (
                  <motion.li
                    key={w.id}
                    layout
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex w-[78%] max-w-[18rem] shrink-0 snap-center flex-col justify-between rounded-2xl border border-card-line px-5 py-4"
                  >
                    <p className="font-serif text-base leading-relaxed text-ink">“{w.message}”</p>
                    <p className="mt-3 font-sans text-xs text-gold">
                      {w.name} <span className="text-ink-mute">· {timeAgo(w.created_at, lang)}</span>
                    </p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </Panel>
      </Reveal>
    </Section>
  );
}