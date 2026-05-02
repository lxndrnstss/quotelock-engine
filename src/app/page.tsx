export default function Home() {
  return (
    <main style={{ maxWidth: 760, margin: "40px auto", padding: "0 16px" }}>
      <h1>QuoteLock WhatsApp Engine MVP</h1>
      <p>
        This app is API-first. Contractors use WhatsApp to generate and send quotes.
      </p>
      <p>
        Main webhook endpoint: <code>/api/whatsapp/webhook</code>
      </p>
      <p>
        Public quote links will be available at <code>/q/[quoteId]</code>
      </p>
    </main>
  );
}
