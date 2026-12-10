# Unfold

A local Next.js app with three screens. Poses has searchable Pexels and Unsplash photographs, outfit and occasion filters, mirrored previews, and related photos. Chats offers free conversation and optional role-play ideas. Advice suggests a next step, opening lines, and a respectful response to a decline.

## Run locally

Use Node 24 or newer for built-in SQLite. Run `npm ci` and `npm run dev`. Open http://localhost:3000 and select **Create an account**. On a phone connected to the same Wi-Fi, open the computer’s local network address on port 3000. The server must stay running.

Register with a name, unique email, and password. Returning users enter their email and password. The server validates the email format. Sign out under **Account**.

## AI setup

The app runs in mock mode until a key is supplied. For live Chats and Advice add this line to `.env.local`, replacing the placeholder, and restart the server.

```dotenv
OPENAI_API_KEY=your_openai_api_key_here
```

Set `AI_MODE=mock` to keep using scripted replies with a key installed. The server calls the Responses API using `gpt-6-luna` only when a signed-in user requests a reply. Past messages and output length are bounded. SQLite reservations enforce a shared estimated $1 budget and per-user limits. Photos load directly from the image services.

## Local storage

The app creates `.unfold/unfold.sqlite` on first use. Keep the directory on a persistent disk with the server. SQLite stores users, salted password hashes, hashed session tokens, opted-in conversations and usage accounting. Each saved conversation can be listed or deleted only by its owner. The usage table contains timing and cost data. Contact edits are kept in the browser per account.

## Routes

- `/api/account` registers, signs in, restores a session, or signs out.
- `/api/chat` reports mock/live mode or handles a role-play or advice request.
- `/api/sessions` lists and saves the signed-in user’s conversations.
- `/api/sessions/[id]` deletes an owned conversation.

## Chat history and hosting

Chats automatically stores completed exchanges in SQLite and reloads them after sign-in. Luna receives a bounded portion of the selected contact’s recent conversation to adapt its replies. Advice can be saved separately.

The Render Blueprint uses a persistent disk for SQLite. It requires a paid service. A fresh deployment starts with an empty database and scripted replies. Add the OpenAI key in the hosting dashboard when ready.
