"use client";

import { useEffect } from "react";

import { Icon, type IconName } from "@/presentation/components/icon";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  icon?: IconName;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Modal({ open, onClose, title, desc, icon, footer, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="t-modal-scrim"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="t-modal" onClick={(e) => e.stopPropagation()}>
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
      </div>
    </div>
  );
}
