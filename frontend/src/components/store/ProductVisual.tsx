import type { ProductImageConfig } from "../../types/store";

interface ProductVisualProps {
  image: ProductImageConfig;
  productName: string;
  packSize: string;
  compact?: boolean;
}

const TONE_PALETTE = {
  espresso: {
    canvas: "bg-[#EFE7DA]",
    bottleFill: "#241914",
    bottleCap: "#493329",
    labelBg: "#FFFEFB",
    labelAccent: "#B96F45",
    labelText: "#241914",
  },
  hazelnut: {
    canvas: "bg-[#F3E8D8]",
    bottleFill: "#493329",
    bottleCap: "#241914",
    labelBg: "#FFFEFB",
    labelAccent: "#9D5A34",
    labelText: "#241914",
  },
  roast: {
    canvas: "bg-[#EAE2D6]",
    bottleFill: "#3B2820",
    bottleCap: "#241914",
    labelBg: "#FFFEFB",
    labelAccent: "#B96F45",
    labelText: "#241914",
  },
} as const;

export function ProductVisual({
  image,
  productName,
  packSize,
  compact = false,
}: ProductVisualProps) {
  const palette = TONE_PALETTE[image.tone];

  return (
    <figure className="m-0">
      <div
        className={`relative aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-border-warm ${palette.canvas}`}
      >
        <div className="flex h-full w-full flex-col justify-between p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <span className="rounded border border-border-strong bg-paper/95 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso">
              {image.badge}
            </span>
            <span className="text-[11px] font-medium text-coffee/80">{packSize}</span>
          </div>

          <div className="flex flex-1 items-center justify-center py-2">
            <svg
              role="img"
              aria-label={image.alt}
              viewBox="0 0 280 150"
              className="h-full max-h-36 w-auto"
            >
              {[0, 1, 2].map((idx) => {
                const x = 36 + idx * 74;
                return (
                  <g key={idx} transform={`translate(${x}, 10)`}>
                    {/* Bottle cap */}
                    <rect
                      x="22"
                      y="2"
                      width="20"
                      height="9"
                      rx="2"
                      fill={palette.bottleCap}
                    />
                    {/* Bottle neck */}
                    <path
                      d="M24 11 L40 11 L44 30 L20 30 Z"
                      fill={palette.bottleFill}
                    />
                    {/* Bottle body */}
                    <rect
                      x="10"
                      y="30"
                      width="44"
                      height="96"
                      rx="8"
                      fill={palette.bottleFill}
                    />
                    {/* Label */}
                    <rect
                      x="13"
                      y="52"
                      width="38"
                      height="48"
                      rx="3"
                      fill={palette.labelBg}
                    />
                    <rect
                      x="13"
                      y="52"
                      width="38"
                      height="8"
                      rx="2"
                      fill={palette.labelAccent}
                    />
                    <text
                      x="32"
                      y="74"
                      textAnchor="middle"
                      fontSize="7"
                      fontWeight="700"
                      fill={palette.labelText}
                      letterSpacing="0.8"
                    >
                      DAILY
                    </text>
                    <text
                      x="32"
                      y="84"
                      textAnchor="middle"
                      fontSize="7"
                      fontWeight="700"
                      fill={palette.labelText}
                      letterSpacing="0.8"
                    >
                      BREW
                    </text>
                    <text
                      x="32"
                      y="94"
                      textAnchor="middle"
                      fontSize="5.5"
                      fill="#8A7B70"
                    >
                      200 ml
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex items-end justify-between gap-2 border-t border-border-strong/50 pt-2.5 text-[11px] text-coffee/80">
            <span className="truncate font-medium text-espresso">{productName}</span>
            {!compact && <span className="shrink-0 text-taupe">Illustrative pack visual</span>}
          </div>
        </div>
      </div>

      {!compact && (
        <figcaption className="mt-2 text-xs text-taupe">{image.caption}</figcaption>
      )}
    </figure>
  );
}
