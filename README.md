# Note to Pro Card

เว็บจดโน้ตการ์ด ONE PIECE CARD GAME อ่านเอฟเฟกต์เป็นภาษาไทย และจัดเด็ค

- **คลังการ์ด** ค้นหาและกรองการ์ด ดูสรุปเอฟเฟกต์ภาษาไทย ใส่รูปถ่ายการ์ดของตัวเอง
- **โน้ตของฉัน** รวมโน้ตทุกใบ สำรองและนำเข้าข้อมูลเป็นไฟล์
- **เด็คของฉัน** จัดเด็ค 50 ใบ ตรวจสี จำนวน และรายการแบน ดูสถิติ และแชร์เป็นลิงก์
  รูป หรือรายการข้อความ

## Run locally

```bash
pnpm install
pnpm run dev
```

## How it works

- Card data comes from [optcgapi.com](https://optcgapi.com). Each set is cached in
  the browser for 7 days.
- Notes and decks are in `localStorage`; photos are in IndexedDB.
- Signing in also syncs notes, decks and custom cards with Supabase. The newest
  edit of each item wins. Photos stay on the device. See [Sync](#sync).
- Thai summaries come from the wording rules in
  `src/features/cards/data/effect-thai.ts`. Wording without a rule stays in
  English.
- The banned list is `BAN_LIST` in `src/features/decks/data/rules.ts`. Update it
  when the official list changes.
- Card pictures are not included, because no source found gives clear permission to
  show them. Each card links to the official card list, and users can add their own
  photos, several at once. This is an unofficial fan project and is not
  affiliated with Bandai or the ONE PIECE rights holders.

## Sync

Sync is off until these are set, in `.env.local` or at the host:

```bash
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

1. Run the SQL in `supabase/migrations`. It creates the `cards` schema, where each
   user can only reach their own rows.
2. In the Supabase dashboard, add `cards` to the exposed schemas of the Data API.
3. Sign in with an account that exists in that project. The app has no sign-up page.

## Template

Built on [shadcn-admin](https://github.com/satnaing/shadcn-admin) by
[@satnaing](https://github.com/satnaing). Its demo pages are still in the
repository but are not linked from the menu.

Licensed under the [MIT License](https://choosealicense.com/licenses/mit/)
