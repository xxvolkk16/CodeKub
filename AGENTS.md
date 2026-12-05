# AGENTS.md — กฎการทำงานและบริบทถาวรของโปรเจกต์ CodeQuest

> ไฟล์นี้เป็นบริบทถาวรสำหรับ AI Coding Agent และนักพัฒนาทุกคนในโปรเจกต์ **CodeQuest**
> เอกสารต้นฉบับทั้งหมดอยู่ในโฟลเดอร์ `docs/` และถือเป็น **Source of Truth**
> โดย **`docs/DECISIONS.md` มีผลเหนือเอกสารอื่นเสมอเมื่อพบข้อขัดแย้ง**

---

## 1. ภาพรวมโปรเจกต์และเอกสารอ้างอิง

**CodeQuest ("ผจญภัยในโลกโค้ด")** คือเว็บแอปสอนเขียนโค้ดทั้ง Frontend และ Backend ในรูปแบบเกม สำหรับผู้เริ่มต้นที่ไม่มีพื้นฐานสายเทคนิค เป้าหมายปลายทางคือผู้เรียนสามารถสร้าง **"เว็บร้านค้าของตัวเอง"** ที่มีหน้าเว็บ (FE), API (BE), ฐานข้อมูล, ระบบล็อกอิน และเปิดใช้งานออนไลน์ได้จริง

### Source of Truth (`docs/`)
- ★ `docs/DECISIONS.md` — **บันทึกการตัดสินใจที่ยืนยันแล้ว (มีผลเหนือเอกสารอื่นเมื่อขัดแย้ง)**
- `docs/01-PRD.md` — ความต้องการผลิตภัณฑ์, Personas, MoSCoW, KPI, ขอบเขต MVP
- `docs/02-GAME-DESIGN.md` — เรื่องเล่า (เมืองพิกเซล / น้องบิต), Core Loop, XP/Level/Coins/Streak/Boss, Hint 3 ระดับ, Error Translation
- `docs/03-CURRICULUM.md` — หลักสูตร 8 โลก (0–8), Analogy Dictionary, Lesson Content Schema (YAML)
- `docs/04-TECH-ARCHITECTURE.md` — Tech Stack, สถาปัตยกรรม Sandbox, โครงสร้างโฟลเดอร์, Data Model, API, Security
- `docs/05-UX-UI.md` — หลัก UX มือใหม่, หน้าจอหลัก, Lesson Player Layout, Design Tokens, Microcopy, Accessibility
- `docs/06-ROADMAP.md` — แผนพัฒนา Phase 0–7, Definition of Done, Launch Checklist
- `docs/07-ENHANCEMENTS.md` — ข้อเสนอเพิ่มเติม (`FX-xx` / `NX-xx`) โดยต้องทำรายการ 🔴 ให้ครบตาม Phase ที่กำหนด
- `docs/PROMPTS.md` — รายละเอียดเป้าหมายและเงื่อนไข Done ของแต่ละ Phase

> หากพบข้อขัดแย้งใหม่ที่ยังไม่มีใน `docs/DECISIONS.md` **ให้ถามผู้ใช้ก่อน ห้ามเดา**

---

## 2. การตัดสินใจที่ยืนยันแล้ว (`docs/DECISIONS.md`)

- **D-01 (Flow ครั้งแรก / FX-01):** หน้า Landing → ปุ่ม "เริ่มผจญภัยเลย" → **เข้าด่าน 0.1 "แก้ป้ายร้านแรกของคุณ" ทันที** (ไม่ต้องสมัคร ไม่ต้องตอบคำถาม) → Reward → Onboarding 3 คำถาม + เลือกตัวละคร (กดข้ามได้) → World Map → ด่าน 0.2 (ลำดับโลก 0: 0.1 แก้ป้ายร้านแรก, 0.2–0.5 ด่านแนวคิด)
- **D-02 (ขอบเขต MVP):** ยึด `06-ROADMAP.md` — โลก 0–3 ครบ (P4) + โลก 5 ฉบับ MVP 10 ด่าน + โลก 6 ฉบับ MVP 8 ด่าน (P5) รวมประมาณ 67 ด่าน + 5 Boss (โลก 1, 2, 3, 5, 6) ก่อนเปิดตัว (P6); โลก 4, 7, 8 และด่านที่เหลือของโลก 5–6 อยู่หลังเปิดตัว (P7)
- **D-03 (Hint ระดับ 3 & Schema):** ใน YAML เก็บ `hints` **2 ระดับพอดี** (`[0]` Nudge ฟรี, `[1]` Pointer 5 เหรียญ); ระดับ 3 (15 เหรียญ) แสดง `solution` แบบ **diff** (FX-08) เทียบโค้ดผู้เรียน + ฟิลด์ `solutionExplanation: [{ line, text }]`
- **D-04 (Challenge Types & `widget`):** คง Challenge Types ไว้ **7 แบบเท่านั้น** (`quiz | blocks | fill | code | bughunt | predict | boss`) ไม่เพิ่ม `interactive`; ใช้ฟิลด์ไม่บังคับ `widget` (`page-inspector | code-stepper | request-journey`) ฝังในด่านประเภทใดก็ได้ (ด่าน 0.5 = `quiz` + `widget: page-inspector`)
- **D-05 (เครื่องมือ Phase 0):** ใช้ **`next-intl`** สำหรับ i18n, **Tailwind CSS v4**, และยึด **WCAG 2.2 AA** เป็นเกณฑ์ Accessibility เดียวทั้งระบบ
- **D-06 (Hint ระดับ 3 ของด่านที่ไม่ใช่โค้ด):** ด่าน `quiz / predict / blocks / fill` ระดับ 3 แสดงคำตอบที่ถูกต้อง (ไฮไลต์ตัวเลือก / ลำดับ / คำในช่อง) + `solutionExplanation` (ไม่ใช้ diff; `line` เป็นฟิลด์ไม่บังคับ)
- **D-07 (Content Validator):** รัน tests ของด่านใน **Chromium จริงผ่าน Playwright** (ใช้ `iframeRunner` + `harness` ตัวเดียวกับของจริง) ไม่ใช้ jsdom
- **D-08 (กฎภาษาในเนื้อหา):** ห้ามมีคำว่า "ผิด" (รวมคำประสมเช่น "ผิดปกติ", "ผิดพลาด") ในข้อความที่ผู้เรียนเห็น → **error**; ประโยคยาวเกิน 25 คำ (นับด้วย `Intl.Segmenter`) → **warning** ก่อน แล้วเปลี่ยนเป็น error ใน Phase 4
- **D-09 (UI Design Reference):** ยึดภาพชุด `docs/mockups/` (`01`–`04`) เป็น **Design Reference หลักของทุกหน้าจอ** (พื้นหลัง `#FFF9F0`, การ์ดขาวโค้ง `16px`, ปุ่ม 3D `#6C5CE7`, Code Editor ธีมเข้ม `#1E1B2E` คู่ Preview กรอบเบราว์เซอร์, มาสคอตหุ่นยนต์พิกเซลสีม่วง "น้องบิต", แผนที่เส้นทางผจญภัย + แถบข้าง Badges/League, แถบ Boss HP + Checklist ด้านบน, แผนภาพ Request Journey 4 ขั้นใน Phase 5 และหน้า Portfolio ร้านค้า `LIVE ONLINE` ใน Phase 7)

---

## 3. Tech Stack (ห้ามเปลี่ยนโดยไม่ได้รับอนุญาตจากผู้ใช้)

| Layer | เทคโนโลยีที่กำหนด |
|---|---|
| Package Manager | `pnpm` |
| Framework | **Next.js 15 (App Router) + TypeScript (strict)** |
| Styling & UI | **Tailwind CSS v4** + **shadcn/ui** + **Framer Motion** |
| i18n | **`next-intl`** (`th` เป็นค่าเริ่มต้น, รองรับ `en` ในอนาคต) |
| Game Feel | Lottie / Rive, `canvas-confetti`, Howler.js |
| Code Editor & Blocks | **CodeMirror 6**, **dnd-kit** |
| Client Runtimes | HTML/CSS/JS: `<iframe sandbox="allow-scripts">` + `srcdoc`; React: esbuild-wasm/Sucrase; Backend: Web Worker (`node-sim`); SQL: `sql.js` |
| State Management | **Zustand** + **TanStack Query** |
| Validation & Content | **Zod** + ไฟล์ YAML/MDX ใน `/content` (pre-build เป็น static JSON) |
| Database & ORM | **PostgreSQL** (Supabase/Neon) + **Prisma** |
| Auth | **Auth.js (NextAuth)** — Email Magic Link + Google |
| Rate Limit / Cache | Upstash Redis |
| Testing | **Vitest**, Testing Library, **Playwright** (+ `@axe-core/playwright` สำหรับ WCAG 2.2 AA) |
| Observability | PostHog (Analytics), Sentry (Error tracking) |

---

## 4. กฎการทำงานและ Workflow

1. **ขอบเขตพื้นที่ทำงาน:** ทำงานในโฟลเดอร์ root ของโปรเจกต์เท่านั้น โค้ดแอปอยู่ที่ root (ห้ามย้ายหรือลบ `docs/`)
2. **ทำทีละ Phase:** ยึดลำดับตาม `docs/06-ROADMAP.md` พร้อมรวมรายการระดับ 🔴 ของ Phase นั้นจาก `docs/07-ENHANCEMENTS.md` และยึด `docs/DECISIONS.md` เป็นหลัก
3. **เสนอแผนก่อนเขียนโค้ด:** ก่อนเริ่มแต่ละ Phase ให้สรุปแผน (ไฟล์ที่จะสร้าง/แก้, dependencies, เหตุผล) และรอผู้ใช้ยืนยันก่อนลงมือ
4. **จบแต่ละ Phase ต้องรายงานครบ 4 อย่าง:**
   - ผลรัน `lint`, `typecheck`, และ `test`
   - สรุปสิ่งที่ทำเสร็จแล้ว
   - วิธีทดสอบด้วยตัวเอง (step-by-step)
   - สิ่งที่ยังค้างหรือความเสี่ยงที่พบ
5. **Git & Commits:** ใช้ Git และ commit แยกตามหน่วยงานที่มีความหมายด้วยรูปแบบ **Conventional Commits** เช่น:
   - `chore(setup): initialize Next.js 15 with TypeScript and pnpm`
   - `feat(landing): add beginner-friendly hero section with 3D CTA button`
   - `test(game): add unit tests for XP and streak calculation`
6. **ไม่แน่ใจให้ถาม:** ห้ามเปลี่ยน Tech Stack, ลบความสามารถเดิม, หรือตัดสินใจแทนผู้ใช้ในจุดที่มีความขัดแย้ง

---

## 5. Coding Conventions & Architecture Rules

### โครงสร้างโฟลเดอร์หลัก (ตาม `docs/04-TECH-ARCHITECTURE.md`)
```text
/
├─ app/                  # Next.js App Router: (marketing), (game), api/
├─ components/           # ui/ (shadcn), marketing/, game/, lesson/, editor/
├─ lib/                  # i18n/, runtime/, testing/, errors/, game/, content/
├─ messages/             # ไฟล์แปลภาษา next-intl (th.json เป็นค่าเริ่มต้น)
├─ content/worlds/       # เนื้อหาด่านทั้งหมดในรูปแบบ YAML (ห้าม hardcode ใน component)
├─ prisma/               # schema.prisma และ migrations
├─ tests/                # unit/ และ e2e/
└─ docs/                 # Source of Truth (ห้ามย้าย)
```

### มาตรฐานโค้ด
- **TypeScript Strict:** เปิด `strict: true`, `noUncheckedIndexedAccess: true`; หลีกเลี่ยง `any` (ใช้ `unknown` + Zod validation แทน)
- **ห้าม hardcode ข้อความ UI:** ข้อความภาษาไทยทั้งหมดต้องดึงผ่าน `next-intl` (`messages/th.json`)
- **ห้าม hardcode เนื้อหาด่านใน Component:** เนื้อหาด่านทุกด่านต้องอยู่ใน `content/worlds/` และผ่านการ validate ด้วย Zod schema (รองรับ 7 types, ฟิลด์ `widget` แบบไม่บังคับ, `hints` 2 ระดับ, และ `solutionExplanation`)
- **Client-side Sandbox เท่านั้น:**
  - โค้ดผู้เรียนต้องรันฝั่ง client เสมอ (ห้าม `eval`/รันโค้ดผู้เรียนบน server)
  - `<iframe sandbox="allow-scripts">` **ห้ามใส่ `allow-same-origin` เด็ดขาด**
  - ต้องมี infinite loop protection และ execution timeout (3 วินาที)
  - หน้าผลงานสาธารณะ (Portfolio) ต้องออกแบบให้เสิร์ฟแยก domain (`*.codequest-sites.app`) + CSP เข้มงวด
- **Server Authority & Idempotency (ตั้งแต่ Phase 3):**
  - Server คำนวณ XP / Coins เองเสมอ (ไม่เชื่อค่าจาก client)
  - `XPEvent` ใช้ unique constraint `(userId, source, refId)` เพื่อป้องกันการได้รางวัลซ้ำเมื่อยิงซ้ำ
- **Performance Discipline:**
  - Lazy-load CodeMirror 6 และ runtimes (`esbuild-wasm`, `sql.js`, Web Worker) เฉพาะหน้า lesson ที่ใช้งานจริง
  - คุม JS หน้า Map < 200KB gzip, Preview debounce 250ms (< 300ms หลังหยุดพิมพ์)
  - Optimistic UI สำหรับ XP/Coins/Streak แล้วค่อย sync server พร้อม autosave local + retry queue (ไม่มีวันเสีย progress)

---

## 6. หลักการ UX / UI สำหรับมือใหม่ (Beginner-First Design)

### หลักการหลัก
1. **1 หน้าจอ = 1 สิ่งที่ต้องทำ:** มีปุ่มหลัก (Primary CTA) เด่นชัดเพียงปุ่มเดียว
2. **Progressive Disclosure:** ซ่อน console, ไฟล์เสริม, หรือรายละเอียดเทคนิคจนกว่าด่านจะจำเป็นต้องใช้
3. **Analogy ก่อนศัพท์เทคนิค:** ยึดตาม **Analogy Dictionary** ใน `docs/03-CURRICULUM.md` อย่างสม่ำเสมอทั้งระบบ (เช่น Frontend = หน้าร้าน, Backend = ครัวหลังร้าน, API = พนักงานเสิร์ฟ, Database = ตู้เก็บของ, Variable = กล่องติดป้ายชื่อ)
4. **ไม่ลงโทษเมื่อพลาด:** ไม่มีระบบหัวใจ (Hearts) ในด่านปกติ และไม่ใช้ dark patterns (เช่น กดดันด้วยความกลัว หรือขายเหรียญด้วยเงินจริง)
5. **Microcopy เป็นมิตร (ระดับ ป.6 อ่านเข้าใจ, ประโยค ≤ 25 คำ):**
   - ❌ **ห้ามใช้คำว่า "ผิด"** หรือแสดง Raw Error (เช่น `SyntaxError: ...`) เป็นข้อความหลัก
   - ✅ ใช้ถ้อยคำให้กำลังใจ ชี้ตำแหน่ง และบอกทางไปต่อ เช่น *"เกือบแล้ว! ลองดูบรรทัด 3 อีกที"*, *"น้องบิตเจอบั๊กตัวน้อย 🐛 ..."*, *"ไม่เป็นไร เริ่มใหม่วันนี้ได้เลย 💪"*
   - ใช้คำว่า **"ภารกิจ"** แทน "แบบฝึกหัด"
6. **Feedback Colors:**
   - ผ่าน: พื้นเขียว (`#00B894`)
   - ไม่ผ่าน: พื้นเหลืองอ่อน (`#FDCB6E` tone) — **ไม่ใช้สีแดงดุ** ในข้อความตอบไม่ผ่าน

### Design Tokens & Visual Reference (`docs/05-UX-UI.md`, `docs/mockups/` — D-09)
- **Primary:** `#6C5CE7` (ม่วงผจญภัย)
- **Success:** `#00B894`
- **Warning / Hint:** `#FDCB6E`
- **Error (ใช้น้อยมาก):** `#E17055`
- **Background:** Light `#FFF9F0` (ครีมอบอุ่น) / Editor & Dark Surface `#1E1B2E`
- **Typography:** UI ใช้ `Noto Sans Thai` (หรือ `IBM Plex Sans Thai`), โค้ดใช้ `JetBrains Mono`; Base font `16–18px`, `line-height: 1.6`
- **Shape & Feel:** Radius `16px` (การ์ด), `12px` (ปุ่ม); ปุ่มหลักมีเงา 3D กดแล้วยุบสไตล์เกม; Motion `150–300ms` แบบ spring
- **Visual Reference (`docs/mockups/`):** ก่อนออกแบบหรือปรับปรุง UI ของแต่ละหน้า ให้ดูภาพอ้างอิงที่ตรงกันเสมอ — World Map (`01`), Lesson & Boss Player (`02`), Backend/SQL Lab (`03`), Portfolio & Live Shop (`04`)

### Accessibility & Inclusivity (WCAG 2.2 AA — D-05)
- Contrast ≥ 4.5:1 และไม่สื่อความหมายด้วยสีอย่างเดียว (ต้องมีไอคอน/ข้อความร่วมด้วยเสมอ)
- Touch target ขนาด **≥ 44×44px** ทุกปุ่มและจุดโต้ตอบ (`NX-16`)
- ใช้งานด้วยคีย์บอร์ดได้ 100% รวมถึง Drag & Drop (ต้องมีโหมดเลือกด้วยคีย์บอร์ด/คลิกทดแทน)
- เคารพ `prefers-reduced-motion` และมีสวิตช์ปิดเสียง/ลดอนิเมชัน + ปรับขนาดฟอนต์ editor ได้
- มี Screen reader label ภาษาไทย (`aria-label`) ครบถ้วน

---

## 7. Definition of Done (DoD)

### DoD สำหรับทุก Feature / Phase
- [ ] TypeScript strict ไม่มี error (`pnpm typecheck`)
- [ ] ESLint & Prettier ผ่านทั้งหมด (`pnpm lint`)
- [ ] Unit test ผ่านสำหรับ logic สำคัญ (`xp`, `streak`, `test runner`, `error translator`, `content validator`)
- [ ] E2E test (Playwright) ผ่านสำหรับ user flow หลักของ Phase นั้น
- [ ] Responsive ครบ 3 ขนาดหน้าจอ: `375px` (Mobile), `768px` (Tablet), `1280px` (Desktop)
- [ ] ข้อความ UI เป็นภาษาไทยผ่าน `next-intl` ทั้งหมด (ไม่ hardcode และไม่มีคำว่า "ผิด")
- [ ] Accessibility (WCAG 2.2 AA): ใช้งานคีย์บอร์ดได้ + ตรวจด้วย `@axe-core/playwright` ไม่มี critical/serious issue
- [ ] Performance: Lighthouse Performance ≥ 85 (Landing / Map), ไม่กระทบ Core Web Vitals (`LCP < 2.5s`, `INP < 200ms`, `CLS < 0.1`)

### DoD สำหรับทุกด่าน / Content (ตั้งแต่ Phase 1 เป็นต้นไป)
- [ ] ผ่านการ validate ด้วย Zod schema (7 challenge types, optional `widget`)
- [ ] `solution` รันผ่าน tests ทั้งหมดอัตโนมัติใน CI
- [ ] `starterCode` **ต้องไม่**ผ่าน tests ใน CI
- [ ] มี `hints` ครบ 2 ระดับ (`Nudge`, `Pointer`) + `solutionExplanation` สำหรับ Hint ระดับ 3 (diff) + `failMessage` ภาษาไทยที่เป็นมิตรทุก test
- [ ] มี `story`, `analogy` (ตรงกับ Analogy Dictionary), `recap`, และ `realWorld`
- [ ] ภาษาไทยกระชับ อ่านง่าย (ระดับ ป.6, ≤ 25 คำ/ประโยค) ไม่มีศัพท์เทคนิคที่ยังไม่เคยสอน
