"use client";

import {
  Blocks,
  Image as ImageIcon,
  LayoutGrid,
  Shapes,
  Sparkles,
  Type,
  Upload,
} from "lucide-react";
import { motion } from "framer-motion";
import { SPRING } from "@/lib/motion";
import { useEditor } from "@/lib/editor/store";
import { cn } from "@/lib/utils/cn";

export type RailPanel = "pages" | "blocks" | "uploads";

interface LeftRailProps {
  panel: RailPanel;
  onPanelChange: (panel: RailPanel) => void;
  onFocusAssistant: () => void;
}

export function LeftRail({ panel, onPanelChange, onFocusAssistant }: LeftRailProps) {
  const editor = useEditor();
  const anchor = editor.selectedIds[0] ?? null;

  const items = [
    {
      id: "pages",
      label: "Pages",
      Icon: LayoutGrid,
      active: panel === "pages",
      onClick: () => onPanelChange("pages"),
    },
    {
      id: "text",
      label: "Text",
      Icon: Type,
      active: false,
      onClick: () => editor.insertBlock("paragraph", anchor),
    },
    {
      id: "image",
      label: "Image",
      Icon: ImageIcon,
      active: false,
      onClick: () => editor.insertBlock("image", anchor),
    },
    {
      id: "shapes",
      label: "Shapes",
      Icon: Shapes,
      active: false,
      onClick: () => editor.insertBlock("divider", anchor),
    },
    {
      id: "blocks",
      label: "Blocks",
      Icon: Blocks,
      active: panel === "blocks",
      onClick: () => onPanelChange("blocks"),
    },
    {
      id: "uploads",
      label: "Uploads",
      Icon: Upload,
      active: panel === "uploads",
      onClick: () => onPanelChange("uploads"),
    },
    {
      id: "assistant",
      label: "AI Assistant",
      Icon: Sparkles,
      active: false,
      onClick: onFocusAssistant,
    },
  ];

  return (
    <nav className="flex w-[112px] shrink-0 flex-col gap-0.5 border-r border-black/[0.06] bg-white/60 p-2.5 backdrop-blur-xl">
      {items.map(({ id, label, Icon, active, onClick }, index) => (
        <motion.button
          key={id}
          type="button"
          onClick={onClick}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...SPRING, delay: 0.15 + index * 0.04 }}
          whileTap={{ scale: 0.95 }}
          className={cn(
            "relative flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-[12.5px] font-medium transition-colors",
            active ? "text-brand-700" : "text-ink-500 hover:bg-black/[0.05] hover:text-ink",
          )}
        >
          {active ? (
            <motion.span
              layoutId="rail-active"
              transition={SPRING}
              className="absolute inset-0 rounded-[10px] bg-brand-100"
            />
          ) : null}
          <Icon size={15} className={cn("relative", active ? "text-brand-600" : "text-ink-400")} />
          <span className="relative">{label}</span>
        </motion.button>
      ))}
    </nav>
  );
}
