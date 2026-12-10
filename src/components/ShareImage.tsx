/**
 * Layout of the link preview image (WhatsApp, social networks), 1200x630.
 * Used by the opengraph-image.tsx files with Next's ImageResponse.
 * Only supports the Satori CSS subset (flexbox, no Tailwind).
 */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

const DROP_PATH =
  "M12 2.5c-.3 0-.6.2-.8.4C9.4 5.2 5 11 5 15a7 7 0 0 0 14 0c0-4-4.4-9.8-6.2-12.1a1 1 0 0 0-.8-.4Z";

export function ShareImage({
  badge,
  title,
  subtitle,
}: {
  /** Large highlighted text (e.g. blood type). Without it, shows the drop. */
  badge?: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#fffaf9",
        padding: 64,
        fontFamily: "sans-serif",
        color: "#1f1517",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 44, fontWeight: 700 }}>
        <svg width="56" height="56" viewBox="0 0 24 24">
          <path fill="#b3121f" d={DROP_PATH} />
        </svg>
        <span>Gota</span>
        <span style={{ color: "#b3121f", marginLeft: -16 }}>ju</span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 240,
            height: 240,
            borderRadius: 48,
            background: "#b3121f",
            color: "#ffffff",
            fontSize: badge && badge.length > 3 ? 64 : 112,
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {badge ?? (
            <svg width="150" height="150" viewBox="0 0 24 24">
              <path fill="#ffffff" d={DROP_PATH} />
            </svg>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
          <div style={{ fontSize: 36, color: "#6b5b5e", lineHeight: 1.3 }}>{subtitle}</div>
        </div>
      </div>

      <div style={{ fontSize: 28, color: "#6b5b5e" }}>gotaju-psi.vercel.app · Doação de sangue em Sergipe</div>
    </div>
  );
}
