"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  type EditorSection,
  type EditorSectionId,
  computeHorizontalScrollEdges,
  getHorizontalWheelStep,
} from "@/lib/editor";

interface SectionTabsProps {
  sections: EditorSection[];
  activeSection: EditorSectionId;
  onSelectSection: (sectionId: EditorSectionId) => void;
}

const DRAG_THRESHOLD_PX = 6;

/**
 * Horizontally scrollable section switcher for the editor sidebar.
 *
 * Supports vertical mouse-wheel-to-horizontal translation, click-and-drag
 * mouse panning, clickable left/right overflow chevron buttons, a sleek thin
 * horizontal scrollbar, touch/trackpad swiping, and roving-tabindex keyboard
 * navigation.
 */
export function SectionTabs({
  sections,
  activeSection,
  onSelectSection,
}: SectionTabsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dragStateRef = useRef<{
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const updateScrollEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const edges = computeHorizontalScrollEdges(
      el.scrollLeft,
      el.clientWidth,
      el.scrollWidth
    );
    setCanScrollLeft(edges.canScrollLeft);
    setCanScrollRight(edges.canScrollRight);
  }, []);

  // Keep left/right overflow affordances in sync with scroll, resize, and badge changes.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollEdges();
    const rafId = window.requestAnimationFrame(updateScrollEdges);

    el.addEventListener("scroll", updateScrollEdges, { passive: true });
    window.addEventListener("resize", updateScrollEdges);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateScrollEdges);
      observer.observe(el);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener("scroll", updateScrollEdges);
      window.removeEventListener("resize", updateScrollEdges);
      observer?.disconnect();
    };
  }, [sections, updateScrollEdges]);

  // Translate mouse wheel vertical motion (deltaY) into horizontal scrolling.
  // Registered natively with { passive: false } so preventDefault() never warns.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      const step = getHorizontalWheelStep({
        deltaX: e.deltaX,
        deltaY: e.deltaY,
        deltaMode: e.deltaMode,
        clientWidth: el.clientWidth,
        scrollWidth: el.scrollWidth,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
      });

      if (step !== 0) {
        e.preventDefault();
        el.scrollLeft += step;
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
    };
  }, []);

  // Ensure the active tab stays visible even when changed programmatically.
  useEffect(() => {
    const el = tabRefs.current[activeSection];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({
        behavior: "smooth",
        inline: "nearest",
        block: "nearest",
      });
    }
  }, [activeSection]);

  const scrollByDirection = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientWidth * 0.55));
    el.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = scrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;

    // Leave native horizontal scrollbar thumb/track clicks untouched.
    const rect = el.getBoundingClientRect();
    if (e.clientY > rect.top + el.clientHeight) return;

    dragStateRef.current = {
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state) return;
      const dx = moveEvent.clientX - state.startX;
      if (!state.moved && Math.abs(dx) > DRAG_THRESHOLD_PX) {
        state.moved = true;
        setIsDragging(true);
      }
      if (state.moved) {
        el.scrollLeft = state.startScrollLeft - dx;
      }
    };

    const handlePointerUp = () => {
      const state = dragStateRef.current;
      if (state?.moved) {
        suppressClickRef.current = true;
        window.requestAnimationFrame(() => {
          suppressClickRef.current = false;
        });
      }
      dragStateRef.current = null;
      setIsDragging(false);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex = currentIndex;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % sections.length;
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + sections.length) % sections.length;
    } else if (e.key === "Home") {
      e.preventDefault();
      nextIndex = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      nextIndex = sections.length - 1;
    }

    if (nextIndex !== currentIndex) {
      const nextSec = sections[nextIndex];
      if (nextSec) {
        onSelectSection(nextSec.id);
        tabRefs.current[nextSec.id]?.focus();
      }
    }
  };

  return (
    <nav
      aria-label="Editor section navigation"
      className="relative px-2 pt-2 pb-1 sm:px-2.5 sm:pt-2.5 sm:pb-1 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/95 dark:bg-zinc-900/90 shrink-0"
    >
      <div className="relative flex items-center">
        {canScrollLeft && (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pb-1.5 pr-5 bg-gradient-to-r from-zinc-50 via-zinc-50/95 to-transparent dark:from-zinc-900 dark:via-zinc-900/95">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Scroll sections left"
              title="Scroll sections left"
              onClick={() => scrollByDirection("left")}
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200/90 dark:border-zinc-700/90 bg-white/95 dark:bg-zinc-900/95 text-zinc-700 dark:text-zinc-200 shadow-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div
          ref={scrollRef}
          role="tablist"
          aria-label="Editor Configuration Sections"
          data-lenis-prevent
          onPointerDown={handlePointerDown}
          onClickCapture={handleClickCapture}
          className={`flex w-full items-center gap-1 overflow-x-auto overscroll-x-contain pb-1.5 scrollbar-thin text-xs ${
            isDragging ? "cursor-grabbing select-none" : ""
          }`}
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {sections.map((sec, idx) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                ref={(el) => {
                  tabRefs.current[sec.id] = el;
                }}
                id={`tab-${sec.id}`}
                role="tab"
                type="button"
                aria-selected={isActive}
                aria-controls={`panel-${sec.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onSelectSection(sec.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`flex shrink-0 scroll-mx-10 items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 cursor-pointer ${
                  isActive
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70"
                }`}
              >
                <span>{sec.label}</span>
                {sec.badge !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isActive
                        ? "bg-zinc-800 text-zinc-300 dark:bg-zinc-200 dark:text-zinc-700"
                        : "bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {sec.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {canScrollRight && (
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center pb-1.5 pl-5 bg-gradient-to-l from-zinc-50 via-zinc-50/95 to-transparent dark:from-zinc-900 dark:via-zinc-900/95">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Scroll sections right"
              title="Scroll sections right"
              onClick={() => scrollByDirection("right")}
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200/90 dark:border-zinc-700/90 bg-white/95 dark:bg-zinc-900/95 text-zinc-700 dark:text-zinc-200 shadow-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
