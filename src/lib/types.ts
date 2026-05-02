export type QuoteLineItem = {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
};

export type StructuredQuote = {
  quoteTitle: string;
  clientNeed: string;
  lineItems: QuoteLineItem[];
  subtotal: number;
  total: number;
  assumptions: string[];
  expiryDate: string;
};

export type ContractorPlan = "free" | "simple" | "hebat";

export type Contractor = {
  phoneNumber: string;
  createdAt: FirebaseFirestore.FieldValue | FirebaseFirestore.Timestamp;
  freeQuotesUsed: number;
  plan: ContractorPlan;
};

export type QuoteDraft = {
  contractorPhone: string;
  inputText: string;
  structuredQuote: StructuredQuote;
  createdAt: FirebaseFirestore.FieldValue | FirebaseFirestore.Timestamp;
  status: "pending" | "confirmed" | "cancelled";
};

export type Quote = {
  contractorPhone: string;
  structuredQuote: StructuredQuote;
  createdAt: FirebaseFirestore.FieldValue | FirebaseFirestore.Timestamp;
  expiresAt: FirebaseFirestore.Timestamp;
  status: "active" | "expired";
  publicSlug: string;
};
