import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iPhone home screen icon (white drop on red background). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#b3121f",
        }}
      >
        <svg width="112" height="112" viewBox="0 0 24 24">
          <path
            fill="#ffffff"
            d="M12 2.5c-.3 0-.6.2-.8.4C9.4 5.2 5 11 5 15a7 7 0 0 0 14 0c0-4-4.4-9.8-6.2-12.1a1 1 0 0 0-.8-.4Z"
          />
        </svg>
      </div>
    ),
    size,
  );
}
