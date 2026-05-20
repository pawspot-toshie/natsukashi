# natsukashi

`natsukashi` is a simple memory app for leaving family and personal stories to children.

The core idea is not a social network or a decorative family tree. It is a place where children can later open the app and find the things they may wish they had asked:

- Who was connected to whom
- What kind of person someone was
- What stories I heard from my parents
- What I was like when I was young
- What I want my children to know after I am gone

## Run locally

```bash
npm install
npm run dev
```

Then open the local URL shown in the terminal, usually:

```text
http://localhost:5173
```

## MVP features

- Japanese-first single-page React app
- Simple tree that starts with father and mother
- Extra paternal and maternal relatives shown beside the main tree
- A central "私" record
- Child records below the user
- Add people to the chart
- Add stories to each person
- Story types for family knowledge, memories, relationships, and messages to children
- Sample family records and stories
- Local browser storage with `localStorage`

No login, backend, database, AI, audio recording, or photo upload is included in this MVP.
