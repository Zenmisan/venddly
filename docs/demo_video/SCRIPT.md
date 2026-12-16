# Venddly demo video: narration script (corrected 2026-12-16)

Checked against the code on 2026-12-16. Changes from the first draft:
- **AI models (scene 10):** the old line said "Llama and Claude". The code uses GPT-OSS on Groq, with Gemini 2.5 Flash and Claude as backups. Whisper is correct.
- **Payment (scene 8):** now says the customer pays through a secure Paystack link, which is how checkout works. Real payments are not switched on yet, so the demo shows a test payment.
- **New line (scene 9):** Zinc tells customers it is an AI and hands the chat to the owner when asked. Both are true, and the lawyer required them.
- **Zinc's name:** Zinc is the Venddly AI. Each shop can rename its assistant, so the line now says "by default".

Leave a short pause (about 1 second) between scenes. The video is cut on those pauses.

---

**Scene 1: The problem**
Imagine wanting to buy something from a vendor on WhatsApp. You send a message, wait for hours, and eventually decide to buy from someone else.
This actually happened to me.
And it made me wonder: how many businesses are losing customers simply because they cannot reply on time?

**Scene 2: What Venddly is**
That's the problem we're solving with Venddly.
Venddly is an AI-powered commerce platform that helps businesses turn WhatsApp conversations into sales.

**Scene 3: Meet Zinc**
At the centre of Venddly is Zinc, an AI sales assistant that attends to customers, recommends products and takes orders for the business.

**Scene 4: Getting started**
Getting started is simple. A business owner creates an account, enters their store name, and connects their existing WhatsApp number, either by scanning a QR code or by using a pairing code.
And that's it. Customers don't move to another app. They keep chatting on WhatsApp, while Zinc handles the conversations.

**Scene 5: Zinc in action**
Now, let's see Zinc in action.
A customer sends a message to the business, just like they normally would. Zinc understands the enquiry and replies with the right information, so the owner doesn't have to answer every message by hand.

**Scene 6: Product discovery**
Customers can also ask about specific products, or describe what they're looking for.
Zinc searches the business's product catalogue and recommends options that match. It feels more like talking to a real sales assistant.

**Scene 7: Voice notes**
And customers don't even have to type. Zinc understands voice notes, so customers can talk the way they already do.

**Scene 8: Cart and checkout**
Once a customer finds what they want, Zinc adds it to their cart, keeps track of the items and works out the total, including delivery.
Then the customer checks out and pays through a secure Paystack link, without leaving the chat.

**Scene 9: Trust**
Zinc always tells customers they're chatting with an AI, and if they ask for a person, it hands the chat straight to the business owner.

**Scene 10: Wrap-up and tech**
The goal is simple: the whole buying experience, inside a WhatsApp conversation customers already know.
That's how Venddly helps businesses attend to customers and make sales, even when they're not available.
Venddly is built with React, Fastify, PostgreSQL and Prisma, with WhatsApp integration through Baileys. Our AI runs on open models through Groq, with Gemini and Claude as backups, and Whisper powers voice-note understanding.
We're continuing to improve the platform, with a focus on reliability, payments, and making intelligent commerce accessible to businesses across Africa.

**Scene 11: Close**
Venddly. Chat. Sell. Grow.

---

## Shot list (what is on screen)

| Scene | Screen |
|---|---|
| 1 | Title card: "You send a message. You wait. You buy elsewhere." |
| 2 | Venddly landing page, hero then scroll |
| 3 | Features page (Zinc section) |
| 4 | Sign up, store name step, WhatsApp connect (QR code, then pairing code) |
| 5 | Demo chat: greeting and first enquiry |
| 6 | Demo chat: product question and recommendations; merchant catalog |
| 7 | Caption card for voice notes (a phone recording can replace it) |
| 8 | Demo chat: add to cart, total, checkout link; merchant Orders page |
| 9 | Demo chat AI notice; Inbox handoff |
| 10 | Home dashboard, then a tech-stack card |
| 11 | Logo and tagline card |
