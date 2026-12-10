type WordmarkProps = {
  /** Pixel size. Leave it out to size the mark with a text class. */
  size?: number;
  className?: string;
};

/**
 * Wordmark: "axion." drawn with Fraunces, then hand-adjusted.
 *
 * Changes from the plain font:
 * - soft, rounded strokes (SOFT axis) with the wonk alternates on, so the
 *   bowls and the terminals curve instead of matching a stock serif.
 * - the i loses its standard dot; a round dot is placed by hand.
 * - the full stop is a drawn circle, not the font's period.
 * - each letter gets a small rotation and shift, so the word sits like set
 *   type rather than typed text.
 */
export function Wordmark({ size, className = '' }: WordmarkProps) {
  return (
    <span
      className={`wordmark ${className}`}
      style={size ? { fontSize: size } : undefined}
      role="img"
      aria-label="axion"
    >
      <span aria-hidden="true">
        <span className="wm-a">a</span>
        <span className="wm-x">x</span>
        <span className="wm-i">
          ı
          <span className="wm-i-dot" />
        </span>
        <span className="wm-o">o</span>
        <span className="wm-n">n</span>
        <span className="wm-stop" />
      </span>
    </span>
  );
}
