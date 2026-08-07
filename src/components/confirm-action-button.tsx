"use client";

export function ConfirmActionButton({ action, children, message, className = "danger-button" }: { action: (formData: FormData) => void | Promise<void>; children: string; message: string; className?: string }) {
  return <button className={className} formAction={action} type="submit" onClick={(event) => { if (!window.confirm(message)) event.preventDefault(); }}>{children}</button>;
}
