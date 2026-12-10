"use client";

import { useEffect } from "react";

/**
 * Error in the root layout itself. It replaces the whole document, so it
 * has no global CSS: styles are inline.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#fffaf9",
          color: "#1f1517",
          textAlign: "center",
          padding: 24,
        }}
      >
        <title>Erro | Gotaju</title>
        <div style={{ maxWidth: 420 }}>
          <p style={{ fontSize: 48, fontWeight: 700, color: "#b3121f", margin: 0 }}>Gotaju</p>
          <h1 style={{ fontSize: 24 }}>O site está com um problema</h1>
          <p style={{ color: "#6b5b5e" }}>Já estamos olhando. Tente de novo em alguns minutos.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: 16,
              background: "#b3121f",
              color: "#fff",
              border: 0,
              borderRadius: 8,
              padding: "12px 20px",
              fontWeight: 600,
              fontSize: 16,
              cursor: "pointer",
            }}
          >
            Tentar de novo
          </button>
        </div>
      </body>
    </html>
  );
}
