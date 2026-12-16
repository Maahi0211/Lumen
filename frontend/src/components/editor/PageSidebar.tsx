"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { useEditor } from "@/lib/editor/store";
import { PAGE_HEIGHT, PAGE_WIDTH, type CourseDocument, type Page } from "@/lib/types/document";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

const THUMB_WIDTH = 92;
const SCALE = THUMB_WIDTH / PAGE_WIDTH;

function Thumbnail({ page, document }: { page: Page; document: CourseDocument }) {
  return (
    <div
      className="overflow-hidden bg-white"
      style={{ width: THUMB_WIDTH, height: PAGE_HEIGHT * SCALE }}
    >
      <div
        className="relative"
        style={{
          width: PAGE_WIDTH,
          height: PAGE_HEIGHT,
          transform: `scale(${SCALE})`,
          transformOrigin: "top left",
          background: page.background ?? "#ffffff",
        }}
      >
        {page.blocks.map((block) => (
          <BlockRenderer
            key={block.id}
            block={block}
            documentId={document.document_id}
            editable={false}
          />
        ))}
      </div>
    </div>
  );
}

export function PageSidebar() {
  const editor = useEditor();
  const { document: doc, activePageIndex } = editor;
  if (!doc) return null;

  return (
    <div className="flex h-full flex-col">
      <p className="px-3.5 pb-2 pt-4 text-[13px] font-semibold tracking-[-0.01em] text-ink">Pages</p>

      <div className="subtle-scroll flex-1 space-y-2.5 overflow-y-auto px-3 pb-3">
        {doc.pages.map((page, index) => {
          const active = index === activePageIndex;
          return (
            <motion.button
              key={page.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING, delay: Math.min(index, 10) * 0.03 }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => editor.setPage(index)}
              aria-current={active}
              className={cn(
                "relative block w-full overflow-hidden rounded-[8px] shadow-card transition-shadow duration-200",
                active
                  ? "ring-2 ring-brand-600 ring-offset-2 ring-offset-white"
                  : "ring-1 ring-black/10 hover:ring-black/25",
              )}
            >
              <Thumbnail page={page} document={doc} />
              <span
                className={cn(
                  "absolute right-1 top-1 rounded-full px-1.5 text-[9px] font-semibold tabular-nums",
                  active ? "bg-brand-600 text-white" : "bg-white/85 text-ink-500",
                )}
              >
                {page.page_number}
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="border-t border-black/[0.06] p-2.5">
        <button
          type="button"
          onClick={editor.addPage}
          className="flex w-full items-center justify-center gap-1.5 rounded-full bg-black/[0.05] py-2 text-[12.5px] font-medium text-ink-700 transition-colors hover:bg-brand-100 hover:text-brand-700"
        >
          <Plus size={13} />
          Add Page
        </button>
      </div>
    </div>
  );
}
