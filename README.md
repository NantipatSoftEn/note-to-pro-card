# Note to Pro Card

เว็บจดโน้ตการ์ด ONE PIECE CARD GAME อ่านเอฟเฟกต์เป็นภาษาไทย และจัดเด็ค

- **คลังการ์ด** ค้นหาและกรองการ์ด ดูสรุปเอฟเฟกต์ภาษาไทย
  ชี้เมาส์ที่การ์ดเพื่อดูการ์ดฉบับแปลไทย ใส่รูปถ่ายการ์ดของตัวเอง
- **โน้ตของฉัน** รวมโน้ตทุกใบ สำรองและนำเข้าข้อมูลเป็นไฟล์
- **เด็ค** แท็บเด็คทุกคนที่สมาชิกช่วยกันแก้ และแท็บเด็คส่วนตัว จัดเด็ค 50 ใบ ตรวจสี จำนวน และรายการแบน ดูสถิติ และแชร์เป็นลิงก์
  รูป หรือรายการข้อความ
- **ฝึกปิดเกม** จัดสถานการณ์แล้วลองตีให้ชนะในเทิร์นเดียว ระบบเล่นฝั่งตั้งรับให้
- **รีเพลย์** นำเข้าเกมจาก oplaytcg.com มาดูทีละจังหวะ จดโน้ตแต่ละเทิร์น ดูสถิติ
  และคัดลอกทั้งเกมไปถาม AI
- **บทความ** ไกด์เด็คภาษาไทย แบ่งเป็นบท เจ้าของเว็บเขียน แก้ และนำเข้าจากไฟล์ Markdown ในเว็บได้
- **วิดีโอ** คลิป YouTube ที่สมาชิกช่วยกันเก็บ พร้อมภาพปก โน้ต และแท็ก

## Run locally

```bash
pnpm install
pnpm run dev
```

## How it works

- The site, except shared articles, needs a sign-in with email and password, and only addresses in
  `cards.members` get in. See [Setup](#setup).
- Cards and picture links come from the `cards.catalog` table in Supabase. Each
  browser keeps a copy for a day, so a change can take that long to show. Effect
  text is in `src/features/cards/data/effects.json`. After a new set comes out, run
  `node scripts/update-effects.mjs` to refresh it from
  [optcgapi.com](https://optcgapi.com).
- Notes and decks are in `localStorage` and synced with Supabase. The newest edit
  of each item wins. The deck page changes a deck only when it is saved with the
  button. These are the private decks. Photos are in IndexedDB and stay on the device.
- Decks that all members edit are in `cards.shared_decks`, not in `localStorage` or
  the backup file. A save names the version it started from, so that nobody
  overwrites another member's edit. Only the member who added a deck, or the owner,
  can delete it.
- Thai summaries come from the wording rules in
  `src/features/cards/data/effect-thai.ts`, with rare sentences in
  `effect-thai-phrases.ts`. Wording without a rule stays in English.
- Thai card names and types are in `src/features/cards/data/thai`. A name that is
  not there shows in English only.
- The lethal page (`src/features/lethal`) runs the core battle rules and plays the
  defender. Card effects other than keywords and simple power counters are carried
  out by the player with buttons.
- Replays (`src/features/replays`) are read in the browser from a HAR file that the
  member saves in Chrome while the replay plays on oplaytcg.com. The site never calls
  oplaytcg.com for them. Only the game goes to `cards.replays`: both decks, the
  actions, the board of each step, both names and the match number. The sign-in data
  in the file is dropped. Other members open a shared replay through the function
  `cards.shared_replay`.
- Articles (`src/features/articles`) are Markdown in `cards.articles` and
  `cards.article_chapters`, not in the repository. A picture whose address is a card
  number, such as `![4](OP09-093)`, shows that card.
- The owner can share an article at `/share/<token>`, whole or only its first
  chapter, and visitors read it without an account through two database functions.
  `api/share.ts` runs on Vercel and puts the title and cover card in that page, for
  the previews in LINE and Facebook. On another host the link works without them.
- Videos (`src/features/videos`) are links in `cards.videos` that all members share.
  The browser asks YouTube's oEmbed address for the name and channel, with no key.
- The banned list is `BAN_LIST` in `src/features/decks/data/rules.ts`. Update it
  when the official list changes.
- Pictures are in the public `card-pictures` bucket in Supabase Storage, one
  `<card number>.webp` (600 px wide) per card, copied from optcgapi.com, and a copy
  360 px wide in `small/`. The pages show the small one to save bandwidth, and the
  saved deck and combo images use the large one. Upload both with a long
  `cache-control`; a card without a small one shows the large one. `DON.webp` is the
  DON!! card and `BACK.webp` the back of a card, shown wherever one is drawn. A few
  cards that are not there still link to oplaytcg.com, which refuses requests from the deployed site.
  A user's own photo is shown instead when there is one, and a text card when there
  is no picture. This is an unofficial fan project and is not affiliated with
  Bandai or the ONE PIECE rights holders.

## Setup

Nobody can sign in until these are set, in `.env.local` or at the host:

```bash
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

1. Run the SQL in `supabase/migrations`. It creates the `cards` schema, where
   members read the catalog and each user reaches only their own notes and decks.
   It creates the `catalog` table without rows. Card data is imported separately.
2. In the Supabase dashboard, add `cards` to the exposed schemas of the Data API.
3. Deploy the Edge Function that creates accounts for members:
   `supabase functions deploy cards-members`.
4. Add yourself as the owner, with your address in lower case. First create the
   user with a password in the dashboard under Authentication, then run:

   ```sql
   insert into cards.members (email, is_owner) values ('name@example.com', true);
   update auth.users
     set raw_app_meta_data = raw_app_meta_data || '{"cards_member": true}'
     where email = 'name@example.com';
   ```

   The owner adds and removes everyone else on the สมาชิก page of the site. A new
   account starts with the password 1234567, and the same page resets a forgotten
   one to it. Members can change theirs in the menu at the bottom of the sidebar.

## Template

Built on [shadcn-admin](https://github.com/satnaing/shadcn-admin) by
[@satnaing](https://github.com/satnaing). Its demo pages are still in the
repository but are not linked from the menu.

Licensed under the [MIT License](https://choosealicense.com/licenses/mit/)
