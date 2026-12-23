# Note to Pro Card

เว็บจดโน้ตการ์ด ONE PIECE CARD GAME อ่านเอฟเฟกต์เป็นภาษาไทย และจัดเด็ค

- **คลังการ์ด** ค้นหาและกรองการ์ด ดูสรุปเอฟเฟกต์ภาษาไทย
  ชี้เมาส์ที่การ์ดเพื่อดูการ์ดฉบับแปลไทย ใส่รูปถ่ายการ์ดของตัวเอง
- **โน้ตของฉัน** รวมโน้ตทุกใบ สำรองและนำเข้าข้อมูลเป็นไฟล์
- **เด็คของฉัน** จัดเด็ค 50 ใบ ตรวจสี จำนวน และรายการแบน ดูสถิติ และแชร์เป็นลิงก์
  รูป หรือรายการข้อความ
- **ฝึกปิดเกม** จัดสถานการณ์แล้วลองตีให้ชนะในเทิร์นเดียว ระบบเล่นฝั่งตั้งรับให้

## Run locally

```bash
pnpm install
pnpm run dev
```

## How it works

- The whole site needs a Google sign-in, and only addresses in `cards.members` get
  in. See [Setup](#setup).
- Cards and picture links come from the `cards.catalog` table in Supabase. Effect
  text is in `src/features/cards/data/effects.json`. After a new set comes out, run
  `node scripts/update-effects.mjs` to refresh it from
  [optcgapi.com](https://optcgapi.com).
- Notes and decks are in `localStorage` and synced with Supabase. The newest edit
  of each item wins. The deck page changes a deck only when it is saved with the
  button. Photos are in IndexedDB and stay on the device.
- Thai summaries come from the wording rules in
  `src/features/cards/data/effect-thai.ts`, with rare sentences in
  `effect-thai-phrases.ts`. Wording without a rule stays in English.
- Thai card names and types are in `src/features/cards/data/thai`. A name that is
  not there shows in English only.
- The lethal page (`src/features/lethal`) runs the core battle rules and plays the
  defender. Card effects other than keywords and simple power counters are carried
  out by the player with buttons.
- The banned list is `BAN_LIST` in `src/features/decks/data/rules.ts`. Update it
  when the official list changes.
- Pictures load from oplaytcg.com and are not copied. A user's own photo is shown
  instead when there is one, and a text card when there is no picture. This is an
  unofficial fan project and is not affiliated with Bandai or the ONE PIECE rights
  holders.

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
3. Turn on the Google provider, and add `https://<site>/**` to the redirect URLs.
   Add `http://localhost:5173/**` as well for local work.
4. Add yourself as the owner, with your Google address in lower case:

   ```sql
   insert into cards.members (email, is_owner) values ('name@example.com', true);
   ```

   The owner adds and removes everyone else on the สมาชิก page of the site.

## Template

Built on [shadcn-admin](https://github.com/satnaing/shadcn-admin) by
[@satnaing](https://github.com/satnaing). Its demo pages are still in the
repository but are not linked from the menu.

Licensed under the [MIT License](https://choosealicense.com/licenses/mit/)
