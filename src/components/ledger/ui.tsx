import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export const fieldClass =
  "h-11 w-full min-w-0 rounded-lg border border-line bg-paper px-3 text-base text-ink outline-none";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "quiet";
};

export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium disabled:pointer-events-none disabled:opacity-40",
        variant === "primary" && "bg-ink text-sheet",
        variant === "ghost" && "border border-line bg-sheet text-ink",
        variant === "quiet" && "bg-transparent text-muted",
        className,
      )}
      {...props}
    />
  );
}

export function IconButton({
  label,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink disabled:opacity-30",
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Sheet({
  open,
  title,
  description,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay" />
        <Dialog.Content
          className="sheet-panel"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const node = event.currentTarget;
            if (node instanceof HTMLElement) {
              node.querySelector<HTMLElement>("[data-autofocus]")?.focus();
            }
          }}
        >
          <div className="mx-auto mb-4 h-1 w-10 bg-line" aria-hidden />
          <div className="mb-3 flex items-start justify-between gap-3">
            <Dialog.Title className="text-lg font-medium">{title}</Dialog.Title>
            <Dialog.Close
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink"
              aria-label="关闭"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mb-5 text-sm text-muted">{description}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
