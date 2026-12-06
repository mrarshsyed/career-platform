"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/icons";
import { cn } from "@/lib/cn";
import { Button, IconButton, type ButtonVariant } from "./button";

/**
 * Modal dialog and drawer on the native `<dialog>` element.
 *
 * `showModal()` gives focus containment, Escape to close, an inert background
 * and top-layer stacking without a dependency. Focus moves into the dialog on
 * open and returns to the element that opened it on close.
 */
export interface DialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly children?: ReactNode;
  readonly footer?: ReactNode;
  /** "center" for dialogs, "start"/"end" for drawers (logical sides, RTL aware). */
  readonly placement?: "center" | "start" | "end";
  /** Close when the backdrop is clicked. Off for destructive confirmations. */
  readonly dismissOnBackdrop?: boolean;
  readonly role?: "dialog" | "alertdialog";
  /** Decorative icon beside the title (confirmations). */
  readonly icon?: { readonly name: IconName; readonly tone: "primary" | "destructive" };
  readonly className?: string;
}

const placements = {
  center:
    "m-auto w-[min(32rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] rounded-(--card-radius)",
  start: "my-0 ms-0 me-auto h-dvh max-h-dvh w-[min(20rem,calc(100vw-3rem))] rounded-none",
  end: "my-0 me-0 ms-auto h-dvh max-h-dvh w-[min(24rem,calc(100vw-3rem))] rounded-none",
} as const;

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  placement = "center",
  dismissOnBackdrop = true,
  role = "dialog",
  icon,
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const openRef = useRef(open);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    openRef.current = open;
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      // React does not render `autoFocus` as an attribute, so mark initial focus explicitly.
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    // Backdrop clicks close the dialog; Escape is the keyboard equivalent (native <dialog>).
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      role={role === "alertdialog" ? "alertdialog" : undefined}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      aria-modal="true"
      onClose={() => {
        // Fires for every close; only report it when the parent still thinks it is open.
        if (openRef.current) onOpenChange(false);
        returnFocus.current?.focus();
        returnFocus.current = null;
      }}
      onCancel={(event) => {
        // Escape: let React state drive the close so `open` stays the source of truth.
        event.preventDefault();
        onOpenChange(false);
      }}
      onClick={(event) => {
        if (dismissOnBackdrop && event.target === event.currentTarget) onOpenChange(false);
      }}
      className={cn(
        "bg-popover text-popover-foreground border-border fixed inset-0 border p-0 shadow-xl",
        "backdrop:bg-(--overlay-backdrop)",
        placements[placement],
        className,
      )}
    >
      {/* Inner wrapper so clicks on content never count as backdrop clicks. */}
      <div className="flex h-full max-h-[inherit] flex-col">
        <div className="flex items-start justify-between gap-4 p-(--card-padding) pb-2">
          {icon && (
            <span
              aria-hidden="true"
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-full",
                icon.tone === "destructive"
                  ? "bg-error-surface text-error-surface-foreground"
                  : "bg-accent text-accent-foreground",
              )}
            >
              <Icon name={icon.name} />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 id={titleId} className="text-h5 text-foreground">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-body-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          <IconButton
            label="Close"
            icon="x"
            size="sm"
            onClick={() => {
              onOpenChange(false);
            }}
          />
        </div>
        {children && (
          <div className="min-h-0 flex-1 overflow-y-auto px-(--card-padding) pb-(--card-padding)">
            {children}
          </div>
        )}
        {footer && (
          <div className="border-border flex flex-wrap justify-end gap-2 border-t px-(--card-padding) py-3 max-sm:flex-col-reverse max-sm:*:w-full">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}

/** Side panel for navigation or detail views. Same accessibility as `Dialog`. */
export function Drawer({
  side = "end",
  ...props
}: Omit<DialogProps, "placement" | "role"> & { side?: "start" | "end" }) {
  return <Dialog placement={side} {...props} />;
}

export interface ConfirmDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: ReactNode;
  readonly description: ReactNode;
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  readonly onConfirm: () => void;
  readonly tone?: "default" | "destructive";
  /** What the action applies to (a job, an organization, a reason), shown in the body. */
  readonly children?: ReactNode;
}

/**
 * Confirmation step for consequential actions (`alertdialog`). The cancel
 * button receives initial focus (`data-autofocus`), so Enter never confirms by accident.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  tone = "default",
  children,
}: ConfirmDialogProps) {
  const confirmVariant: ButtonVariant = tone === "destructive" ? "destructive" : "primary";
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      role="alertdialog"
      dismissOnBackdrop={false}
      icon={
        tone === "destructive"
          ? { name: "alert-triangle", tone: "destructive" }
          : { name: "help-circle", tone: "primary" }
      }
      footer={
        <>
          <Button
            variant="outline"
            data-autofocus
            onClick={() => {
              onOpenChange(false);
            }}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}
