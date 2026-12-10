# Unfold

A local Next.js app with three screens. Poses has searchable Pexels and Unsplash photographs, outfit and occasion filters, mirrored previews, and related photos. Chats offers free conversation and optional role-play ideas. Advice suggests a next step, opening lines, and a respectful response to a decline.

## Run locally

Use Node 24 and a MongoDB Atlas cluster or another MongoDB replica set. Copy `.env.example` to `.env.local` and set `MONGODB_URI`. Run `npm ci` and `npm run dev`. Open http://localhost:3000 and select **Create an account**. On a phone connected to the same Wi-Fi, open the computer’s local network address on port 3000. The server must stay running.

Register with a name, unique email, and password. Returning users enter their email and password. The server validates the email format. Sign out under **Account**.

## AI setup

The app runs in mock mode until a key is supplied. For live Chats and Advice add this line to `.env.local`, replacing the placeholder, and restart the server.

```dotenv
OPENAI_API_KEY=your_openai_api_key_here
```

Set `AI_MODE=mock` to keep using scripted replies with a key installed. The server calls the Responses API using `gpt-6-luna` only when a signed-in user requests a reply. Past messages and output length are bounded. MongoDB reservations enforce a shared estimated $1 budget and per-user limits. Photos load directly from the image services.

## Database storage

MongoDB stores users, salted password hashes, hashed session tokens, completed chat exchanges, manually saved conversations, and usage accounting. The usage collection contains timing and cost data. Contact edits are kept in the browser per account. The default database is `unfold`. Set `MONGODB_DATABASE` to choose another name. Existing local SQLite data stays in its original file. A fresh MongoDB deployment starts with a new database.

## Routes

- `/api/account` registers, signs in, restores a session, or signs out.
- `/api/chat` reports mock/live mode or handles a role-play or advice request.
- `/api/sessions` lists and saves the signed-in user’s conversations.
- `/api/sessions/[id]` deletes an owned conversation.

## Chat history and hosting

Chats automatically stores completed exchanges in MongoDB and reloads them after sign-in. Luna receives a bounded portion of the selected contact’s recent conversation to adapt its replies. Advice can be saved separately.

The Render Blueprint uses a free web service with MongoDB Atlas for persistence. Set `MONGODB_URI` in Render using an Atlas database user with read/write permissions on the app database. In Atlas Network Access, allow the outbound IP ranges shown on the Render service. Atlas supplies the database URI separately from the OpenAI key.

Add `OPENAI_API_KEY` in Render when you want live replies. Until then, Chats and Advice use scripted replies. Pose photos load directly from Pexels and Unsplash using the bundled catalog.
