import { NextRequest, NextResponse } from "next/server";

import {
  buildQuotePreviewMessage,
  cancelLatestPendingDraft,
  confirmLatestDraft,
  createQuoteDraft,
  ensureContractor,
} from "@/lib/quote-service";
import { sendWhatsAppText } from "@/lib/whatsapp";

function getTextBody(message: { text?: { body?: string } }) {
  return message.text?.body?.trim() || "";
}

function getCommand(input: string) {
  return input.trim().toUpperCase();
}

function getPublicQuoteUrl(slug: string) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${appUrl}/q/${slug}`;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const verifyToken = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (
    mode === "subscribe" &&
    verifyToken &&
    verifyToken === process.env.WHATSAPP_VERIFY_TOKEN
  ) {
    return new NextResponse(challenge || "", { status: 200 });
  }

  return NextResponse.json({ error: "Invalid verify token" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const payload = await request.json();
  const message = payload?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

  if (!message) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const from = message.from as string;
  const text = getTextBody(message);

  if (!from || !text) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  await ensureContractor(from);
  const command = getCommand(text);

  if (command === "HELP") {
    await sendWhatsAppText(
      from,
      [
        "QuoteLock Commands:",
        "- Send any job description to create a quote draft",
        "- Reply YES to confirm and generate link",
        "- Reply CANCEL to discard pending draft",
        "- Reply HELP to show this message",
      ].join("\n"),
    );

    return NextResponse.json({ ok: true });
  }

  if (command === "CANCEL") {
    const cancelled = await cancelLatestPendingDraft(from);
    await sendWhatsAppText(
      from,
      cancelled
        ? "Your latest pending quote has been cancelled."
        : "No pending quote found to cancel.",
    );

    return NextResponse.json({ ok: true });
  }

  if (command === "YES") {
    const result = await confirmLatestDraft(from);

    if (result.blocked) {
      await sendWhatsAppText(from, result.message);
      return NextResponse.json({ ok: true, blocked: true });
    }

    if (!result.created) {
      await sendWhatsAppText(from, result.message);
      return NextResponse.json({ ok: true, created: false });
    }

    const shareableLink = getPublicQuoteUrl(result.publicSlug);
    await sendWhatsAppText(
      from,
      `Your quote link is ready:\n${shareableLink}\n\nForward this link to your client.`,
    );

    return NextResponse.json({ ok: true, created: true });
  }

  const { structuredQuote } = await createQuoteDraft(from, text);
  const preview = buildQuotePreviewMessage(structuredQuote);

  await sendWhatsAppText(from, preview);

  return NextResponse.json({ ok: true, draftCreated: true });
}
