"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";

import { Icon, type IconName } from "@/presentation/components/icon";
import {
  modalVariants,
  scrimVariants,
  transitionFast,
  transitionMedium,
} from "@/presentation/lib/motion";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  icon?: IconName;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, desc, icon, footer, children, className }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="t-modal-scrim"
          variants={scrimVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={transitionFast}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            className={`t-modal${className ? ` ${className}` : ""}`}
            variants={modalVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={transitionMedium}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="t-modal__head">
              {icon && (
                <div className="ic">
                  <Icon name={icon} size={20} />
                </div>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3>{title}</h3>
                {desc && <p>{desc}</p>}
              </div>
              <button className="t-modal__x" onClick={onClose} aria-label="Tutup">
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="t-modal__body">{children}</div>
            {footer && <div className="t-modal__foot">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
