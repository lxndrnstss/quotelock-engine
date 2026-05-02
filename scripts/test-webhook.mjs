const baseUrl = process.env.BASE_URL || "http://localhost:3000";

const samplePayload = {
  object: "whatsapp_business_account",
  entry: [
    {
      id: "WABA_ID",
      changes: [
        {
          field: "messages",
          value: {
            messaging_product: "whatsapp",
            metadata: {
              display_phone_number: "60123456789",
              phone_number_id: "123456789",
            },
            contacts: [{ wa_id: "60111222333", profile: { name: "Test User" } }],
            messages: [
              {
                from: "60111222333",
                id: "wamid.TEST",
                timestamp: String(Math.floor(Date.now() / 1000)),
                text: { body: "Kitchen cabinet for condo, budget RM8000" },
                type: "text",
              },
            ],
          },
        },
      ],
    },
  ],
};

const confirmationPayload = structuredClone(samplePayload);
confirmationPayload.entry[0].changes[0].value.messages[0].text.body = "YES";

async function postPayload(payload, label) {
  const response = await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const body = await response.text();
  console.log(`\n[${label}] status=${response.status}`);
  console.log(body);
}

await postPayload(samplePayload, "NEW QUOTE");
await postPayload(confirmationPayload, "YES CONFIRMATION");
