"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

import { backCloses } from "@/lib/back-closes";

/**
 * The one window that opens over a page: a flyer in full size, the details of a
 * topic. A native <dialog>, because the browser draws it above everything else.
 * A fixed layer inside the page was drawn under the sticky header wherever the
 * page's own wrapper was `isolate`, and the header covered its X.
 *
 * Closes with any button inside marked `data-close`, with Escape, with a press
 * beside the content and with the phone's Back. The dialog hands the focus back
 * to the button that opened it. `className` lays out the whole screen; the
 * children are the content.
 */
export function Overlay({
  label,
  labelledBy,
  className,
  onClose,
  children,
}: {
  label?: string;
  labelledBy?: string;
  className: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const step = useRef<ReturnType<typeof backCloses> | null>(null);
  // Where the press began: a drag out of the text must not close the window.
  const pressed = useRef<EventTarget | null>(null);
  const latest = useRef(onClose);
  useEffect(() => {
    latest.current = onClose;
  });

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    step.current = backCloses(window, () => latest.current());
    return () => {
      step.current?.stop();
      dialog.close();
      document.body.style.overflow = scroll;
    };
  }, []);

  const close = () => step.current?.close();

  return (
    <dialog
      ref={ref}
      aria-label={label}
      aria-labelledby={labelledBy}
      className={`m-0 h-dvh max-h-none w-full max-w-none border-0 ${className}`}
      onPointerDown={(e) => {
        pressed.current = e.target;
      }}
      onClick={(e) => {
        const beside = e.target === e.currentTarget && pressed.current === e.currentTarget;
        if (beside || (e.target as Element).closest("[data-close]")) close();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={(e) => {
        // The browser may close it by itself (a second Escape).
        if (!e.currentTarget.open) close();
      }}
    >
      {children}
    </dialog>
  );
}
