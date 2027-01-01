# PracticeGerman

A web app for practising German by writing. You write a few sentences, and an AI model corrects
them, explains the mistakes and shows how a native speaker would say it.

Try it: [practicegerman.vercel.app](https://practicegerman.vercel.app/)

I built it because many learners finish a course and still find it hard to say something of their
own. A good habit is to
[describe your day in German every evening](https://www.youtube.com/watch?v=Mg9sF6JC5lk).

## What it does

- Corrects your sentences, explains each mistake and gives a more natural version
- Lists the vocabulary and verb conjugations from your text
- Reads the feedback aloud and highlights each word as it is spoken
- Lets you choose your level (A1 to C2), the language you are learning and the language you
  already speak

## How it is built

- Next.js 15, React 19 and TypeScript, with Tailwind CSS and shadcn/ui
- OpenAI API with structured output, so every answer has the same fields
- Zod checks each request before it reaches the model
- Limits for each visitor: 2 requests a minute and 6 a day
- Vitest and React Testing Library
- Hosted on Vercel

The limits are kept in memory on each server, so they slow down misuse but are not a strict cap.

## Run it locally

You need an OpenAI API key.

```bash
npm install
echo "OPENAI_API_KEY=your_api_key_here" > .env.local
npm run dev
```

Run the tests:

```bash
npm test
```
