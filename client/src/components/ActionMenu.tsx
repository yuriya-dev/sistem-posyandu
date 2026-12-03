"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "lucide-react";

export interface ActionMenuItem {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  variant?: "default" | "danger"; // danger untuk delete
}

interface ActionMenuProps {
  items: ActionMenuItem[];
  triggerClassName?: string;
  alignDirection?: "bottom" | "top";
}

export default function ActionMenu({ items, triggerClassName, alignDirection }: ActionMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Auto detect or set align direction & compute fixed viewport coordinates
  const handleToggle = () => {
    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = alignDirection ? alignDirection === "top" : spaceBelow < 180;
      setMenuPos({
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        left: Math.max(8, Math.min(window.innerWidth - 200, rect.right - 192)),
        openUp,
      });
    }
    setIsOpen(!isOpen);
  };

  // Close menu when clicking outside, scrolling, or pressing Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleClose = () => setIsOpen(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleClose, true);
    window.addEventListener("resize", handleClose);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleClose, true);
      window.removeEventListener("resize", handleClose);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleMenuItemClick = (callback: () => void) => {
    callback();
    setIsOpen(false);
  };

  return (
    <div className="relative">
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        className={
          triggerClassName ||
          "p-1.5 rounded-lg text-saas-muted hover:text-saas-dark hover:bg-gray-100 transition-all cursor-pointer"
        }
      >
        <MoreHorizontal className="w-5 h-5" />
      </button>

      {/* Dropdown Menu via Portal */}
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: menuPos.top,
              left: menuPos.left,
              transform: menuPos.openUp ? "translateY(-100%)" : undefined,
            }}
            className="w-48 bg-white dark:bg-slate-900 rounded-lg shadow-lg border border-gray-100 dark:border-slate-700 z-50 overflow-hidden"
          >
            {items.map((item, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleMenuItemClick(item.onClick)}
                className={`w-full px-4 py-2.5 flex items-center gap-3 text-sm font-medium transition-all hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer ${
                  item.variant === "danger"
                    ? "text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    : "text-saas-dark dark:text-slate-200 hover:bg-gray-50"
                } ${index !== items.length - 1 ? "border-b border-gray-100 dark:border-slate-800" : ""}`}
              >
                <span className="w-4 h-4 flex items-center justify-center shrink-0">
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
