import { ImageResponse } from "next/og";
import { SHARE_IMAGE_SIZE, ShareImage } from "@/components/ShareImage";

export const alt = "Gotaju — mural de doação de sangue em Sergipe";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

/** Default site preview (home page and other pages). */
export default function Image() {
  return new ImageResponse(
    (
      <ShareImage
        title="Uma gota pode salvar uma vida."
        subtitle="Veja quem precisa de sangue em Sergipe e doe no Hemose ou no IHHS."
      />
    ),
    size,
  );
}
