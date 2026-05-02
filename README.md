# QuoteLock (WhatsApp Engine MVP)

QuoteLock is a WhatsApp-first quotation assistant for contractors.
No dashboard is needed for MVP. Contractors generate and send quotes through WhatsApp chat.

## MVP Flow

1. Contractor sends a job request via WhatsApp.
2. Webhook receives the message and stores contractor + draft.
3. OpenAI converts the text into structured quotation JSON.
4. Quote preview is sent back on WhatsApp.
5. Contractor replies `YES` to confirm, `CANCEL` to discard, `HELP` for commands.
6. On `YES`, app creates a quote record and returns a shareable link (`/q/[quoteId]`).
7. Quote expires in 7 days.
8. Free plan is limited to 3 sent quotes per phone number.

## Tech Stack

- Next.js App Router (API routes + public quote page)
- WhatsApp Cloud API
- Firebase Firestore (via `firebase-admin`)
- OpenAI API (Responses API)
- Vercel-ready deployment

## Project Structure

- `src/app/api/whatsapp/webhook/route.ts` - webhook verify + incoming message handler
- `src/lib/firestore.ts` - Firebase Admin initialization
- `src/lib/quote-parser.ts` - OpenAI text-to-quote parser
- `src/lib/whatsapp.ts` - WhatsApp send message helper
- `src/lib/quote-service.ts` - quote state logic (draft, confirm, limits, preview)
- `src/app/q/[quoteId]/page.tsx` - public quote page with expiry status
- `scripts/test-webhook.mjs` - local webhook payload test script

## Environment Variables

Create `.env.local` in project root and paste:

```env
WHATSAPP_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_VERIFY_TOKEN=

OPENAI_API_KEY=

FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Where to paste keys

- **WhatsApp keys**: from Meta Developer App (WhatsApp Cloud API section)
- **OpenAI key**: from your OpenAI API dashboard
- **Firebase service account**:
  - `FIREBASE_PROJECT_ID` from service account JSON
  - `FIREBASE_CLIENT_EMAIL` from service account JSON
  - `FIREBASE_PRIVATE_KEY` from service account JSON (keep `\n` escaped in `.env.local`)

## Run Locally

```bash
npm install
npm run dev
```

Webhook endpoint:

- `GET /api/whatsapp/webhook` for Meta verification
- `POST /api/whatsapp/webhook` for incoming WhatsApp events

## WhatsApp Cloud API Webhook Setup

1. Open Meta App Dashboard -> WhatsApp -> Configuration.
2. Set callback URL to: `https://YOUR_DOMAIN/api/whatsapp/webhook`
3. Set verify token to same value as `WHATSAPP_VERIFY_TOKEN`.
4. Click verify and save.
5. Subscribe to `messages` webhook field.
6. Add your test phone in WhatsApp Cloud API test numbers.

## Firebase Firestore Setup

1. Create Firebase project.
2. Enable Firestore in production mode (or test mode for quick MVP).
3. Go to Project Settings -> Service Accounts -> Generate new private key.
4. Copy service account values into `.env.local`.
5. Firestore collections will be created automatically:
   - `contractors`
   - `quoteDrafts`
   - `quotes`

## Test with Sample Webhook Payloads

Start app first:

```bash
npm run dev
```

In another terminal:

```bash
npm run test:webhook
```

This sends:
- one "new quote" message
- one "YES" confirmation message

## Notes

- If `OPENAI_API_KEY` is missing or API fails, parser uses a safe fallback quote.
- Free users are blocked after 3 confirmed quotes with paywall message.
- Quote expiry is enforced at render time on public quote page.
