"use client";

export function PresentButton({
  onClick,
  label = "Present",
  size = "md",
}: {
  onClick: () => void;
  label?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={`present-btn present-btn-${size}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.75 5v14L17.25 12Z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
