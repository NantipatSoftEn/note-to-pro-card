# Note to Pro Card

เว็บจดโน้ตการ์ด ONE PIECE CARD GAME อ่านเอฟเฟกต์เป็นภาษาไทย และจัดเด็ค

- **คลังการ์ด** ค้นหาและกรองการ์ด ดูสรุปเอฟเฟกต์ภาษาไทย ใส่รูปถ่ายการ์ดของตัวเอง
- **โน้ตของฉัน** รวมโน้ตทุกใบ สำรองและนำเข้าข้อมูลเป็นไฟล์
- **เด็คของฉัน** จัดเด็ค 50 ใบ ตรวจสี จำนวน และรายการแบน คัดลอกหรือวางรายการเด็ค

## Run locally

```bash
pnpm install
pnpm run dev
```

## How it works

- Card data comes from [optcgapi.com](https://optcgapi.com) through the
  `/optcg-api` path, which Vite (`vite.config.ts`) and Netlify (`netlify.toml`)
  proxy. On another host, add the same proxy or set `VITE_CARD_API_URL`. Each
  set is cached in the browser for 7 days.
- Notes and decks are in `localStorage`; photos are in IndexedDB. Nothing is
  sent to a server.
- Thai summaries come from the wording rules in
  `src/features/cards/data/effect-thai.ts`. Wording without a rule stays in
  English.
- The banned list is `BAN_LIST` in `src/features/decks/data/rules.ts`. Update it
  when the official list changes.
- Card pictures are not included. This is an unofficial fan project and is not
  affiliated with Bandai or the ONE PIECE rights holders.

## Template

Built on [shadcn-admin](https://github.com/satnaing/shadcn-admin) by
[@satnaing](https://github.com/satnaing). Its demo pages are still in the
repository but are not linked from the menu.

Licensed under the [MIT License](https://choosealicense.com/licenses/mit/)
