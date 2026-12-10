import { ImageResponse } from "next/og";
import { z } from "zod";
import { SHARE_IMAGE_SIZE, ShareImage } from "@/components/ShareImage";
import { requestBloodTypeLabel } from "@/lib/blood";
import { shortDate } from "@/lib/format";
import { getPublicRequest, listSites } from "@/lib/requests";

export const alt = "Pedido de doação de sangue no Gotaju";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

/** Request preview on WhatsApp: blood type, site and deadline. Never shows the patient name. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const request = z.uuid().safeParse(id).success ? await getPublicRequest(id) : null;

  if (!request) {
    return new ImageResponse(
      (
        <ShareImage
          title="Pedido de doação de sangue"
          subtitle="Veja quem precisa de sangue em Sergipe."
        />
      ),
      size,
    );
  }

  const sites = await listSites();
  const siteName = sites.find((s) => s.id === request.site_id)?.short_name ?? "Sergipe";
  const any = request.blood_type === "ANY";

  return new ImageResponse(
    (
      <ShareImage
        badge={any ? "Todos" : requestBloodTypeLabel(request.blood_type)}
        title={any ? "Precisa-se de sangue de qualquer tipo" : "Precisa-se de sangue"}
        subtitle={`Doe no ${siteName} até ${shortDate(request.deadline)}. Você pode ajudar?`}
      />
    ),
    size,
  );
}
