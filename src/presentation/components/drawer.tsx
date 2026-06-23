"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";

import { Icon, type IconName } from "@/presentation/components/icon";
import {
  drawerVariants,
  scrimVariants,
  transitionDrawer,
  transitionFast,
} from "@/presentation/lib/motion";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  icon?: IconName;
  footer?: React.ReactNode;
  children: React.ReactNode;
  width?: number | string;
}

export function Drawer({
  open,
  onClose,
  title,
  desc,
  icon,
  footer,
  children,
  width = 480,
}: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="t-drawer-scrim"
          variants={scrimVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={transitionFast}
          onClick={onClose}
        >
          <motion.div
            className="t-drawer"
            variants={drawerVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={transitionDrawer}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            style={{ maxWidth: width }}
          >
            <div className="t-drawer__head">
              {icon && (
                <div className="ic">
                  <Icon name={icon} size={20} />
                </div>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3>{title}</h3>
                {desc && <p>{desc}</p>}
              </div>
              <button className="t-drawer__x" onClick={onClose} aria-label="Tutup">
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="t-drawer__body">{children}</div>
            {footer && <div className="t-drawer__foot">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
