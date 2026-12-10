import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { addDays, todaySergipe } from "@/lib/blood";
import { reminderEmail } from "@/lib/email/reminder";
import { sendEmail } from "@/lib/email/send";
import { createAdminClient } from "@/lib/supabase/admin";
import { createUnsubscribeToken } from "@/lib/unsubscribe";

/** Reminders overdue by longer than this are not sent (avoids untimely emails). */
const GRACE_DAYS = 7;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/**
 * Sends "você já pode doar" to everyone who reached their next eligible date.
 * Called once a day by the Vercel scheduler, with
 * `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const today = todaySergipe();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!;

  const { data: pending, error } = await admin
    .from("donations")
    .select("id, user_id, profiles!inner(reminder_enabled)")
    .is("reminder_sent_at", null)
    .lte("next_eligible_on", today)
    .gte("next_eligible_on", addDays(today, -GRACE_DAYS))
    .eq("profiles.reminder_enabled", true)
    .limit(500);

  if (error) {
    console.error("reminders cron:", error.message);
    return NextResponse.json({ error: "query failed" }, { status: 500 });
  }

  let sent = 0;
  let failed = 0;

  for (const donation of pending) {
    // Claim before sending: if the cron runs twice, only one sends.
    const { data: claimed } = await admin
      .from("donations")
      .update({ reminder_sent_at: new Date().toISOString() })
      .eq("id", donation.id)
      .is("reminder_sent_at", null)
      .select("id")
      .maybeSingle();
    if (!claimed) continue;

    try {
      const { data: found, error: userError } = await admin.auth.admin.getUserById(donation.user_id);
      if (userError || !found.user.email) throw new Error("user has no email");

      const unsubscribeLink = `${siteUrl}/descadastrar?token=${createUnsubscribeToken(donation.user_id)}`;
      await sendEmail(reminderEmail({ to: found.user.email, siteUrl, unsubscribeLink }));
      sent++;
    } catch (err) {
      failed++;
      console.error(`reminders cron: donation ${donation.id} failed:`, err);
      // Release it so it is retried tomorrow.
      await admin.from("donations").update({ reminder_sent_at: null }).eq("id", donation.id);
    }
  }

  return NextResponse.json({ sent, failed });
}
