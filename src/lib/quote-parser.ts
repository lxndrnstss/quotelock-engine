import { StructuredQuote } from "@/lib/types";

const OPENAI_URL = "https://api.openai.com/v1/responses";

function daysFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function buildFallbackQuote(inputText: string): StructuredQuote {
  const safeBudget = inputText.match(/(\d[\d,]*)/);
  const guessedBudget = safeBudget ? Number(safeBudget[1].replace(/,/g, "")) : 3000;

  const lineItems = [
    {
      description: "Materials",
      quantity: 1,
      unitPrice: Math.round(guessedBudget * 0.6),
      amount: Math.round(guessedBudget * 0.6),
    },
    {
      description: "Labour",
      quantity: 1,
      unitPrice: Math.round(guessedBudget * 0.35),
      amount: Math.round(guessedBudget * 0.35),
    },
    {
      description: "Site setup and transport",
      quantity: 1,
      unitPrice: Math.round(guessedBudget * 0.05),
      amount: Math.round(guessedBudget * 0.05),
    },
  ];

  const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);

  return {
    quoteTitle: "Renovation Quote",
    clientNeed: inputText,
    lineItems,
    subtotal,
    total: subtotal,
    assumptions: [
      "Work scope is based on initial WhatsApp brief.",
      "Final measurements and site conditions may adjust pricing.",
    ],
    expiryDate: daysFromNow(7),
  };
}

function normalizeQuote(quote: StructuredQuote): StructuredQuote {
  const normalizedItems = quote.lineItems.map((item) => ({
    description: item.description,
    quantity: Number(item.quantity) || 1,
    unitPrice: Number(item.unitPrice) || 0,
    amount:
      Number(item.amount) ||
      (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
  }));

  const subtotal =
    Number(quote.subtotal) ||
    normalizedItems.reduce((sum, item) => sum + Number(item.amount), 0);
  const total = Number(quote.total) || subtotal;

  return {
    quoteTitle: quote.quoteTitle || "Quotation",
    clientNeed: quote.clientNeed || "",
    lineItems: normalizedItems,
    subtotal,
    total,
    assumptions: quote.assumptions || [],
    expiryDate: quote.expiryDate || daysFromNow(7),
  };
}

export async function generateStructuredQuote(
  inputText: string,
): Promise<StructuredQuote> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return buildFallbackQuote(inputText);
  }

  const prompt = `
You convert contractor messages into quotation JSON.
Return valid JSON only (no markdown).

Required shape:
{
  "quoteTitle": "string",
  "clientNeed": "string",
  "lineItems": [{ "description": "string", "quantity": number, "unitPrice": number, "amount": number }],
  "subtotal": number,
  "total": number,
  "assumptions": ["string"],
  "expiryDate": "ISO date string exactly 7 days from now"
}

User input:
${inputText}
`;

  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      input: prompt,
    }),
  });

  if (!response.ok) {
    return buildFallbackQuote(inputText);
  }

  const data = await response.json();
  const outputText = data.output_text;

  if (!outputText || typeof outputText !== "string") {
    return buildFallbackQuote(inputText);
  }

  try {
    const parsed = JSON.parse(outputText) as StructuredQuote;
    return normalizeQuote(parsed);
  } catch {
    return buildFallbackQuote(inputText);
  }
}
