"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Download,
  Eye,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  Redo2,
  Undo2,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { popover, SPRING } from "@/lib/motion";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { useEditor } from "@/lib/editor/store";
import { asString } from "@/lib/editor/blocks";
import { cn } from "@/lib/utils/cn";

interface EditorToolbarProps {
  onPreview: () => void;
  onExport: () => void;
  onReload: () => void;
  exporting: boolean;
  reloading: boolean;
}

interface ChapterEntry {
  id: string;
  number: number;
  title: string;
  pageIndex: number;
}

export function EditorToolbar({
  onPreview,
  onExport,
  onReload,
  exporting,
  reloading,
}: EditorToolbarProps) {
  const editor = useEditor();
  const { document: doc, activePageIndex } = editor;
  const [menuOpen, setMenuOpen] = useState(false);
  const [chapterOpen, setChapterOpen] = useState(false);

  /** Chapter list derived from the document itself, not hardcoded. */
  const chapters = useMemo<ChapterEntry[]>(() => {
    if (!doc) return [];
    const found = new Map<string, ChapterEntry>();
    doc.pages.forEach((page, pageIndex) => {
      page.blocks.forEach((block) => {
        const id = block.meta.chapter_id;
        if (!id || found.has(id)) return;
        if (block.type !== "heading") return;
        found.set(id, {
          id,
          number: block.meta.chapter_number ?? found.size + 1,
          title: asString(block.content.text),
          pageIndex,
        });
      });
    });
    return [...found.values()].sort((a, b) => a.number - b.number);
  }, [doc]);

  const current =
    [...chapters].reverse().find((chapter) => chapter.pageIndex <= activePageIndex) ?? null;

  return (
    <motion.header
      initial={{ y: -48, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={SPRING}
      className="glass relative z-30 flex items-center gap-3 border-b border-black/[0.06] px-4 py-2"
    >
      <Link href="/" aria-label="Lumen home" className="flex items-center">
        <Logo />
      </Link>

      {chapters.length > 0 ? (
        <div className="relative ml-3">
          <button
            type="button"
            onClick={() => setChapterOpen((open) => !open)}
            className="flex items-center gap-2 rounded-full px-3 py-1.5 text-left transition-colors hover:bg-black/[0.05]"
          >
            <span className="text-[11.5px] font-medium text-ink-400">
              Chapter {String(current?.number ?? 1).padStart(2, "0")}
            </span>
            <span className="max-w-[240px] truncate text-[12.5px] font-semibold text-ink">
              {current?.title ?? doc?.course_title}
            </span>
            <motion.span animate={{ rotate: chapterOpen ? 180 : 0 }} transition={SPRING} className="flex"><ChevronDown size={13} className="text-ink-400" /></motion.span>
          </button>
          <AnimatePresence>
          {chapterOpen ? (
            <motion.div
              variants={popover}
              initial="hidden"
              animate="show"
              exit="exit"
              style={{ transformOrigin: "top left" }}
              className="glass absolute left-0 top-11 z-30 w-72 overflow-hidden rounded-[16px] py-1.5 shadow-pop"
            >
              {chapters.map((chapter) => (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => {
                    editor.setPage(chapter.pageIndex);
                    setChapterOpen(false);
                  }}
                  className={cn(
                    "mx-1.5 flex w-[calc(100%-12px)] items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] transition-colors hover:bg-black/[0.05]",
                    chapter.id === current?.id ? "text-brand-700" : "text-ink-700",
                  )}
                >
                  <span className="w-6 shrink-0 tabular-nums text-ink-400">
                    {String(chapter.number).padStart(2, "0")}
                  </span>
                  <span className="truncate">{chapter.title}</span>
                </button>
              ))}
            </motion.div>
          ) : null}
          </AnimatePresence>
        </div>
      ) : null}

      <div className="ml-auto flex items-center gap-2">
        <AnimatePresence>
        {editor.dirty ? (
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-800"
            title="Manual edits live in this browser session. The backend POC has no document-save endpoint, so Export PDF renders the last version the backend stored."
          >
            Local changes
          </motion.span>
        ) : null}
        </AnimatePresence>

        <div className="flex items-center rounded-full bg-black/[0.05] px-0.5">
          <IconButton
            aria-label="Undo"
            disabled={!editor.canUndo}
            onClick={editor.undo}
            className="h-8 w-8"
          >
            <Undo2 size={14} />
          </IconButton>
          <span className="h-4 w-px bg-black/10" aria-hidden />
          <IconButton
            aria-label="Redo"
            disabled={!editor.canRedo}
            onClick={editor.redo}
            className="h-8 w-8"
          >
            <Redo2 size={14} />
          </IconButton>
        </div>

        <Button variant="outline" size="sm" onClick={onPreview}>
          <Eye size={13} />
          Preview
        </Button>

        <Button size="sm" onClick={onExport} disabled={exporting}>
          {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
          Export PDF
        </Button>

        <div className="relative">
          <IconButton
            aria-label="More options"
            active={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MoreHorizontal size={15} />
          </IconButton>
          <AnimatePresence>
          {menuOpen ? (
            <motion.div
              variants={popover}
              initial="hidden"
              animate="show"
              exit="exit"
              style={{ transformOrigin: "top right" }}
              className="glass absolute right-0 top-10 z-30 w-64 overflow-hidden rounded-[16px] shadow-pop"
            >
              <button
                type="button"
                onClick={() => {
                  onReload();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 px-4 py-3 text-left text-[13px] text-ink-700 transition-colors hover:bg-black/[0.05]"
              >
                {reloading ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <RefreshCw size={12} />
                )}
                Reload from backend
              </button>
              <div className="border-t border-black/[0.06] px-4 py-3 text-[11.5px] text-ink-400">
                <p>Document {doc?.document_id}</p>
                <p className="mt-0.5">
                  Version {doc?.version} · {doc?.pages.length} pages
                </p>
              </div>
            </motion.div>
          ) : null}
          </AnimatePresence>
        </div>
      </div>
    </motion.header>
  );
}
