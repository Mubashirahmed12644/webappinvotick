import { paymentQrArt, paymentQrModulePx, type PaymentQrStyle } from "@/lib/payment-qr";

/**
 * The "Scan to pay" code as it stands on the document: the picture and, under it, the label — except the framed style,
 * whose frame says it. Sizes are fixed sheet px: the text beside it is fitted round it, the code is never shrunk
 * (under 3 cm on paper a phone struggles to read it).
 */
export function PaymentQrBlock({ qr, label, color, min = 0 }: { qr: { data: string; style: PaymentQrStyle }; label: string; color?: string; min?: number }) {
  const art = paymentQrArt(qr, label);
  if (!art) return null;
  // `min`: a design with room for it draws the code larger than the usual size, never smaller.
  const px = Math.max(paymentQrModulePx(art.modules), min / art.modules);
  const width = Math.round(art.width * px * 100) / 100;
  const height = Math.round(art.height * px * 100) / 100;
  return (
    <div data-payment-qr={qr.style} style={{ flex: "none", width, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <svg width={width} height={height} viewBox={`0 0 ${art.width} ${art.height}`} role="img" aria-label={label} style={{ display: "block" }}>
        {art.shapes.map((s, i) => (
          <path key={i} d={s.d} fill={s.fill} fillRule={s.evenOdd ? "evenodd" : undefined} />
        ))}
        {art.label && (
          <text
            x={art.label.x}
            y={art.label.y}
            fill="#ffffff"
            fontSize={art.label.size}
            fontWeight={700}
            textAnchor="middle"
            dominantBaseline="central"
            {...(art.label.squeeze ? { textLength: art.label.maxWidth, lengthAdjust: "spacingAndGlyphs" as const } : {})}
          >
            {art.label.text}
          </text>
        )}
      </svg>
      {!art.label && (
        <p data-payment-qr-label className="break-words text-center font-bold text-[#1c1b1f]" style={{ fontSize: 12, lineHeight: 1.3, maxWidth: width, color }}>
          {label}
        </p>
      )}
    </div>
  );
}
