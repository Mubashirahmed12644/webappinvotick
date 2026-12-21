/**
 * An uploaded business logo, drawn as a CIRCLE by default in every design, legacy and new (owner, 2026-12-21:
 * "if a user wants a square he will apply it himself"). The picture is held WHOLE in a round box (`contain`, never
 * cropped to fill): its corners go, its content stays, so no square box sits behind the mark. `square` (owner, 2026-12-22)
 * is for the one logo the person chose as a square design: the same picture, whole, in a softly rounded square. It is never
 * set by default, so every other logo stays a circle.
 *
 * `plate` lays a paper-coloured disc behind the picture, for a frame that is only art (an arch), so a dark wordmark is
 * not lost on a dark zone; a frame that is already a disc passes none.
 */
export function UploadedLogo({ url, size, plate, paper, square }: { url: string; size: number; plate?: boolean; paper?: string; square?: boolean }) {
  return (
    <div data-logo-plate style={{ width: size, height: size, borderRadius: square ? Math.round(size * 0.12) : "50%", background: plate && paper ? paper : "transparent", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", boxSizing: "border-box", padding: plate ? Math.round(size * 0.14) : 0, flex: "none" }}>
      <img data-logo src={url} alt="" style={{ maxWidth: "100%", maxHeight: "100%", width: "auto", height: "auto", objectFit: "contain", display: "block" }} />
    </div>
  );
}
