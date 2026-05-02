import { notFound } from "next/navigation";

import { getDb } from "@/lib/firestore";

type QuotePageProps = {
  params: Promise<{ quoteId: string }>;
};

function formatCurrency(value: number) {
  return `RM${Number(value || 0).toFixed(2)}`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-MY", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getDaysRemaining(expiresAt: Date, currentTime: number) {
  const diff = expiresAt.getTime() - currentTime;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default async function QuotePage({ params }: QuotePageProps) {
  const { quoteId } = await params;
  const db = getDb();
  const quoteRef = db.collection("quotes").doc(quoteId);
  const quoteSnap = await quoteRef.get();

  if (!quoteSnap.exists) {
    notFound();
  }

  const quote = quoteSnap.data();
  const expiresAt = quote?.expiresAt?.toDate?.() as Date | undefined;

  if (!quote || !expiresAt) {
    notFound();
  }

  const currentTime = Number(new Date());
  const isExpired = currentTime > expiresAt.getTime();
  if (isExpired && quote.status !== "expired") {
    await quoteRef.update({ status: "expired" });
  }

  const daysRemaining = getDaysRemaining(expiresAt, currentTime);

  return (
    <main style={{ maxWidth: 760, margin: "40px auto", padding: "0 16px" }}>
      <h1>{quote.structuredQuote.quoteTitle}</h1>
      <p>{quote.structuredQuote.clientNeed}</p>

      <h2>Line Items</h2>
      <ul>
        {quote.structuredQuote.lineItems.map(
          (
            item: {
              description: string;
              quantity: number;
              unitPrice: number;
              amount: number;
            },
            index: number,
          ) => (
            <li key={`${item.description}-${index}`}>
              {item.description} x{item.quantity} ({formatCurrency(item.unitPrice)}) =
              {" " + formatCurrency(item.amount)}
            </li>
          ),
        )}
      </ul>

      <p>Subtotal: {formatCurrency(quote.structuredQuote.subtotal)}</p>
      <p>Total: {formatCurrency(quote.structuredQuote.total)}</p>

      <h3>Status: {isExpired ? "Expired" : "Active"}</h3>
      <p>Expiry Date: {formatDate(expiresAt)}</p>
      <p>
        {isExpired
          ? "This quote has expired."
          : `Expires in ${daysRemaining} day(s).`}
      </p>
    </main>
  );
}
