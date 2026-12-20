"use client";

/**
 * The squished switch: the thumb's two edges travel at different speeds, so it stretches as it slides and lands round;
 * pressing it squashes it towards where it will go. The track lights up once the thumb has arrived. (globals.css .squish)
 */
export function SquishSwitch({ checked, onChange, label, disabled, describedBy }: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  describedBy?: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} aria-describedby={describedBy} disabled={disabled}
      className="squish" onClick={() => onChange(!checked)}>
      <span className="squish-thumb" aria-hidden />
    </button>
  );
}
