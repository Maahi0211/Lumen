"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { Logo } from "@/components/ui/Logo";
import { EASE_APPLE } from "@/lib/motion";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api/client";
import { getDocument } from "@/lib/api/documents";
import { PAGE_HEIGHT, PAGE_WIDTH, type CourseDocument } from "@/lib/types/document";

/** The course as the reader sees it: no selection, no handles, no toolbars. */
export function CoursePreview({ documentId }: { documentId: string }) {
  const router = useRouter();
  const [doc, setDoc] = useState<CourseDocument | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const loaded = await getDocument(documentId);
        if (!cancelled) setDoc(loaded);
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof ApiError ? caught.message : "Preview failed to load.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  return (
    <div className="app-backdrop min-h-screen">
      <header className="no-print glass sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-black/[0.06] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => router.push(`/editor/${documentId}`)}>
            <ArrowLeft size={13} />
            Back to editor
          </Button>
          <Logo className="hidden sm:inline-flex" />
          <span className="hidden h-4 w-px bg-black/10 sm:block" />
          <p className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
            {doc?.course_title ?? "Preview"}
          </p>
        </div>
        {doc ? (
          <p className="text-[12.5px] text-ink-400">
            {doc.pages.length} pages · version {doc.version}
          </p>
        ) : null}
      </header>

      <main className="mx-auto flex w-full max-w-[860px] flex-col items-center gap-6 px-4 py-8">
        {error ? (
          <p className="rounded-[14px] bg-red-50 px-4 py-3 text-[13px] text-red-800">
            {error}
          </p>
        ) : !doc ? (
          <p className="flex items-center gap-2 py-16 text-[13px] text-ink-500">
            <Loader2 size={15} className="animate-spin text-brand-600" />
            Loading preview…
          </p>
        ) : (
          doc.pages.map((page, pageIndex) => (
            <motion.div
              key={page.id}
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.8, ease: EASE_APPLE, delay: pageIndex === 0 ? 0.1 : 0 }}
              className="relative shrink-0 overflow-hidden rounded-[6px] bg-white shadow-canvas"
              style={{
                width: PAGE_WIDTH,
                height: PAGE_HEIGHT,
                background: page.background ?? "#ffffff",
              }}
            >
              {page.blocks.map((block) => (
                <BlockRenderer
                  key={block.id}
                  block={block}
                  documentId={doc.document_id}
                  editable={false}
                />
              ))}
            </motion.div>
          ))
        )}
      </main>
    </div>
  );
}
