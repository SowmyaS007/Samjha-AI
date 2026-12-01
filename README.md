# Samjha AI

**. Understand.ACT. Move Forward.**

Samjha AI is a voice-first, multilingual paperwork guide that helps people understand official forms and notices in simpler language, identify information or documents requested, and work out practical next steps.

> Samjha AI is an independent informational assistant. It is not a government service and does not determine eligibility, verify documents, or submit applications.

## What it does

- Upload a PDF, JPG, or PNG document (up to 5 MB).
- Get an AI-generated explanation of the document's type, purpose, and key message.
- See requested actions, potentially missing information, and a practical next-step checklist.
- Download a plain-text checklist.
- Ask follow-up questions about the uploaded document using text or voice.
- Select English, Kannada, Hindi, Tamil, or Telugu for the guidance.
- Listen to supported responses using browser speech synthesis.

Voice recognition and spoken output depend on browser, device, and language support. Text interaction remains the fallback where speech features are unavailable.

## Demo flow

1. Open Samjha AI and choose a language.
2. Upload a sample or your own supported document.
3. Review the explanation and action checklist.
4. Download the checklist if needed.
5. Open **Ask Samjha** and ask a follow-up question by typing or speaking.

The sample notice is provided for demonstration. AI-generated explanations are informational and should be checked against the relevant official department or portal.

## Technology

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite
- Bun package manager (lockfile: `bun.lock`)
- Tailwind CSS and shadcn/ui components
- Lovable AI Gateway via `@lovable.dev/ai-gateway`
- Browser speech recognition and speech synthesis APIs where supported

## Run locally

### Prerequisites

- [Bun](https://bun.sh/) (version 1.x)
- For AI-powered document explanations and chat: a valid `LOVABLE_API_KEY` in the server environment. Inside Lovable (preview and published app) this key is created and managed by the platform automatically. Lovable does not document a way to view or copy it for use outside Lovable, so a local or Docker run starts and shows every screen, but shows an "AI is not set up on this server" notice until a valid key is present.

### Setup

```bash
git clone https://github.com/SowmyaS007/samjha-ai.git
cd samjha-ai
bun install --frozen-lockfile
```

Create a local environment file:

```bash
cp .env.example .env
```

Add your Lovable AI Gateway key to `.env`:

```dotenv
LOVABLE_API_KEY=your_lovable_api_key
```

Keep this key private. It is used by server-side AI functions; do not expose it in client-side code or commit your real `.env` file.

Start the development server:

```bash
bun run dev -- --host 0.0.0.0 --port 3000
```

Open [http://localhost:3000](http://localhost:3000).

## Run with Docker Compose

### Prerequisites

- Docker Desktop (or Docker Engine with the Docker Compose plugin)

### Start

```bash
git clone https://github.com/SowmyaS007/samjha-ai.git
cd samjha-ai
cp .env.example .env
```

Edit `.env` and set `LOVABLE_API_KEY`, then run:

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000).

Stop the application with `Ctrl+C`, or run:

```bash
docker compose down
```

The included Compose configuration runs the TanStack Start/Vite development server inside the container so that the server-side AI functions are available for the hackathon demo. It is a reproducible demo/development setup, not a hardened production deployment.

## Environment variables

| Variable | Required for | Description |
| --- | --- | --- |
| `LOVABLE_API_KEY` | AI document explanation and Ask Samjha | Server-side key used to authenticate with Lovable AI Gateway. Keep it secret. |

The app starts without the key. In that case every screen shows a notice that AI is not set up, and document explanation and Ask Samjha return the same clear message instead of a generic error; the upload controls stay usable so the request can be retried once a key is configured. The placeholder value from `.env.example` is treated as "no key".

The key is read only on the server, by `@lovable.dev/ai-gateway`, at the moment an AI request is made. It is never sent to the browser and must never be put in a `VITE_*` variable. The server log line `Samjha AI is not configured: set a valid LOVABLE_API_KEY…` means the key is missing or was rejected.

With Docker Compose, put the key in a `.env` file next to `compose.yaml` (or export it in your shell) and restart the container: `docker compose up --build`.

## Privacy and safe use

- Use sample or appropriately redacted documents for demos and testing.
- Do not enter Aadhaar numbers, OTPs, PAN numbers, bank details, passwords, or government portal credentials.
- Uploaded document content is sent to the configured AI service to generate an explanation. Do not upload sensitive personal documents unless you have reviewed and accepted the applicable service and data-handling terms.
- Samjha AI provides guidance, not legal advice or an official eligibility decision. Confirm deadlines, fees, eligibility, and submission requirements with the relevant government department.

## Current scope and limitations

This hackathon MVP focuses on explaining a user-provided document and guiding follow-up questions. The Ask Samjha chat interface and server-side AI request flow are present in the repository; the current preview has an observed issue where some chat requests remain in the thinking state without displaying a reply. This response flow is under investigation and should be retested before presenting it as a working feature. The document upload and explanation flow is the primary demonstrated path. It does not authenticate users with government systems, fetch private records, verify identity, submit applications, or guarantee an application outcome. Speech capabilities vary by browser and device.

## Project

- GitHub: https://github.com/SowmyaS007/samjha-ai
- Built with [Lovable](https://lovable.dev)
- AI Gateway information: [TanStack AI — Lovable AI Gateway adapter](https://github.com/TanStack/ai/blob/main/docs/adapters/lovable.md)

