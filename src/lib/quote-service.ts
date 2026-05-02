import { Timestamp } from "firebase-admin/firestore";

import { getDb } from "@/lib/firestore";
import { generateStructuredQuote } from "@/lib/quote-parser";
import { StructuredQuote } from "@/lib/types";

function formatCurrency(value: number) {
  return `RM${value.toFixed(2)}`;
}

export function buildQuotePreviewMessage(quote: StructuredQuote) {
  const items = quote.lineItems
    .map(
      (item, index) =>
        `${index + 1}. ${item.description} x${item.quantity} - ${formatCurrency(item.amount)}`,
    )
    .join("\n");

  return [
    `Quote Preview: ${quote.quoteTitle}`,
    "",
    `Client Need: ${quote.clientNeed}`,
    "",
    "Breakdown:",
    items,
    "",
    `Subtotal: ${formatCurrency(quote.subtotal)}`,
    `Total: ${formatCurrency(quote.total)}`,
    "Expiry: 7 days",
    "",
    "Reply YES to generate quote link.",
    "Reply CANCEL to discard this draft.",
    "Reply HELP for available commands.",
  ].join("\n");
}

export async function ensureContractor(phoneNumber: string) {
  const db = getDb();
  const contractorRef = db.collection("contractors").doc(phoneNumber);
  const snapshot = await contractorRef.get();

  if (!snapshot.exists) {
    await contractorRef.set({
      phoneNumber,
      createdAt: Timestamp.now(),
      freeQuotesUsed: 0,
      plan: "free",
    });
  }

  return contractorRef;
}

export async function createQuoteDraft(phoneNumber: string, inputText: string) {
  const db = getDb();
  const structuredQuote = await generateStructuredQuote(inputText);

  const draftRef = await db.collection("quoteDrafts").add({
    contractorPhone: phoneNumber,
    inputText,
    structuredQuote,
    createdAt: Timestamp.now(),
    status: "pending",
  });

  return { draftId: draftRef.id, structuredQuote };
}

export async function getLatestPendingDraft(phoneNumber: string) {
  const db = getDb();
  const draftSnap = await db
    .collection("quoteDrafts")
    .where("contractorPhone", "==", phoneNumber)
    .where("status", "==", "pending")
    .orderBy("createdAt", "desc")
    .limit(1)
    .get();

  if (draftSnap.empty) {
    return null;
  }

  return draftSnap.docs[0];
}

export async function cancelLatestPendingDraft(phoneNumber: string) {
  const latestDraft = await getLatestPendingDraft(phoneNumber);
  if (!latestDraft) return false;

  await latestDraft.ref.update({ status: "cancelled" });
  return true;
}

export async function confirmLatestDraft(phoneNumber: string) {
  const db = getDb();
  const contractorRef = db.collection("contractors").doc(phoneNumber);
  const contractorSnapshot = await contractorRef.get();
  const contractor = contractorSnapshot.data();

  const freeQuotesUsed = Number(contractor?.freeQuotesUsed || 0);
  const plan = contractor?.plan || "free";

  if (plan === "free" && freeQuotesUsed >= 3) {
    return {
      blocked: true as const,
      message:
        "You’ve used your 3 free QuoteLock quotes. Upgrade to Simple RM29/month for unlimited quotes.",
    };
  }

  const latestDraft = await getLatestPendingDraft(phoneNumber);
  if (!latestDraft) {
    return {
      blocked: false as const,
      created: false as const,
      message: "No pending quote found. Send a new quote request first.",
    };
  }

  const draftData = latestDraft.data();
  const now = Timestamp.now();
  const expiresAt = Timestamp.fromDate(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  );

  const quoteRef = db.collection("quotes").doc();
  await quoteRef.set({
    contractorPhone: phoneNumber,
    structuredQuote: draftData.structuredQuote,
    createdAt: now,
    expiresAt,
    status: "active",
    publicSlug: quoteRef.id,
  });

  await latestDraft.ref.update({ status: "confirmed" });

  if (plan === "free") {
    await contractorRef.set(
      { freeQuotesUsed: freeQuotesUsed + 1 },
      { merge: true },
    );
  }

  return {
    blocked: false as const,
    created: true as const,
    publicSlug: quoteRef.id,
  };
}
