'use client';

/** A submit button that asks before sending its form (delete actions). */
export function ConfirmButton({ message, children, className }: { message: string; children: React.ReactNode; className?: string }) {
  return (
    <button
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
      type="submit"
    >
      {children}
    </button>
  );
}
