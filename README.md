# CodeQuest — ผจญภัยในโลกโค้ด

เว็บแอปสอนเขียนโค้ดทั้ง **Frontend** และ **Backend** ในรูปแบบเกมภาษาไทยสำหรับผู้เริ่มต้นที่ไม่มีพื้นฐานสายเทคนิค เป้าหมายปลายทางคือให้ผู้เรียนสร้าง **"เว็บร้านค้าของตัวเอง"** ที่มีหน้าร้าน, API, ฐานข้อมูล และเปิดใช้งานจริงได้

## วัตถุประสงค์ (Objective)

โปรเจกต์นี้สร้างขึ้นโดยมีเป้าหมายหลักเพื่อให้ผู้พัฒนาได้ **ทบทวนและลงมือปฏิบัติเนื้อหาการพัฒนาเว็บไซต์แบบครบวงจร (Full-Stack Web Development)** ตั้งแต่พื้นฐาน Frontend (HTML, CSS, JavaScript, UX/UI, Accessibility) ไปจนถึง Backend (API, Database, Authentication, Testing, CI/CD และ Deployment) โดยถ่ายทอดออกมาในรูปแบบเกมสอนเขียนโค้ดที่อ่านง่าย เป็นมิตร และลองรันโค้ดได้จริงในเบราว์เซอร์

## แผนการพัฒนาทั้งหมด (Roadmap: Phase 0 – Phase 7)

| Phase            | ชื่อ&nbsp;Phase                 | สถานะ           | ขอบเขตและผลลัพธ์หลัก                                                                                                                                                                                                                                                          |
| ---------------- | ----------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Phase&nbsp;0** | Setup&nbsp;&amp;&nbsp;Landing | ✅&nbsp;Done    | โครงสร้าง Next.js 15 + TypeScript strict, Tailwind CSS v4, `next-intl` (ภาษาไทย), Design Tokens, หน้า Landing, WCAG 2.2 AA และ GitHub Actions CI                                                                                                                             |
| **Phase&nbsp;1** | Lesson&nbsp;Engine            | ✅&nbsp;Done    | ระบบเนื้อหา YAML + Zod schema, Sandbox `<iframe sandbox="allow-scripts">` + Loop Guard, CodeMirror 6, ตัวแปล error ภาษาไทย, Hint 3 ระดับ (Nudge / Pointer / Diff), Content CI ใน Chromium และภารกิจครบ 7 รูปแบบ (`code`, `quiz`, `blocks`, `fill`, `bughunt`, `predict`, `boss`) |
| **Phase&nbsp;2** | Game&nbsp;Systems             | ✅&nbsp;Done    | ระบบ XP / Level / เหรียญ / Streak + Freeze / เหรียญตรา / Boss Battle / Spaced Repetition / World Map (โหมด Guest ผ่าน `localStorage`)                                                                                                                                         |
| **Phase&nbsp;3** | Accounts&nbsp;&amp;&nbsp;DB   | 🔜&nbsp;Next    | ระบบสมัคร/ล็อกอิน (Auth.js — Magic Link + Google), ฐานข้อมูล PostgreSQL + Prisma, โอนความคืบหน้าจาก Guest เข้าบัญชีผู้ใช้ และ API บันทึก progress แบบ Server Authority                                                                                                                    |
| **Phase&nbsp;4** | Content&nbsp;MVP              | ⏳&nbsp;Planned | เนื้อหาหลักสูตร Frontend ครบ **โลก 0–3** (ปฐมนิเทศ, HTML, CSS, JavaScript + DOM) พร้อม Boss ประจำโลก                                                                                                                                                                             |
| **Phase&nbsp;5** | Backend&nbsp;Worlds           | ⏳&nbsp;Planned | จำลองรัน Backend ฝั่ง Client (`node-sim` Web Worker + API Tester), รัน SQL ด้วย `sql.js` และเนื้อหา **โลก 5–6** (API & Backend ฉบับ MVP 10 ด่าน, Database ฉบับ MVP 8 ด่าน) พร้อม Boss                                                                                                  |
| **Phase&nbsp;6** | Polish&nbsp;&amp;&nbsp;Launch | ⏳&nbsp;Planned | ขัดเกลา UX/Onboarding, เสียงและอนิเมชัน, Accessibility ครบระบบ, Analytics (PostHog), Error Tracking (Sentry), SEO/OG Card, PDPA และทดสอบ Beta                                                                                                                                  |
| **Phase&nbsp;7** | Post&#8209;MVP                | ⏳&nbsp;Later   | เนื้อหาเพิ่มเติม (โลก 4 React, โลก 7 Auth & Security, โลก 8 Deploy ผลงานจริง), AI Mentor, ระบบ League และโหมดห้องเรียน (Classroom)                                                                                                                                                 |

## ภาพตัวอย่างเมื่อระบบพัฒนาครบ 100% (Design Reference / Vision Mockups)

> ภาพด้านล่างเป็น **Design Reference (Concept Mockup)** เป้าหมายเมื่อพัฒนาครบทุก Phase 0–7 (ปัจจุบันพัฒนาเสร็จถึง Phase 2 และกำลังพัฒนาต่อตามแผนด้านบน)

|                        แผนที่ผจญภัยครบ 8 โลก (World 0–8)                         |                           หน้าด่าน Frontend & Boss Battle                            |
| :---------------------------------------------------------------------------: | :--------------------------------------------------------------------------------: |
|  ![CodeQuest 8-World Adventure Map](docs/mockups/01-world-map-complete.jpg)   | ![CodeQuest Frontend Boss Battle Lesson](docs/mockups/02-frontend-boss-lesson.jpg) |
|                    **ห้องแล็บ Backend API & SQL (โลก 5–6)**                     |                  **หน้า Portfolio & เว็บร้านค้าที่ Deploy จริง (โลก 8)**                  |
| ![CodeQuest Backend API and SQL Lab](docs/mockups/03-backend-api-sql-lab.jpg) | ![CodeQuest Deployed Shop Portfolio](docs/mockups/04-deployed-shop-portfolio.jpg)  |

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (strict)
- **Styling & UI:** Tailwind CSS v4, shadcn/ui, Framer Motion, Lucide Icons
- **i18n:** `next-intl` (`messages/th.json`)
- **Editor & Learning Engine:** CodeMirror 6, `dnd-kit`, `acorn` (AST loop guard), `diff`, Zod, YAML
- **State:** Zustand (`localStorage` persistence สำหรับโหมด Guest)
- **Testing & Quality:** Vitest, Testing Library, Playwright + `@axe-core/playwright` (WCAG 2.2 AA), ESLint, Prettier

## เริ่มต้นใช้งาน (Quick Start)

ต้องติดตั้ง **Node.js `>= 20.15.0`** และ **`pnpm` (`9.15.9`)**

```bash
# 1. ติดตั้ง dependencies
pnpm install

# 2. รันเซิร์ฟเวอร์พัฒนา (จะ build ไฟล์บทเรียนอัตโนมัติก่อนเริ่ม)
pnpm dev
```

เปิดเบราว์เซอร์ไปที่ `http://localhost:3000`

## คำสั่งที่ใช้บ่อย

| คำสั่ง                                    | หน้าที่                                                       |
| --------------------------------------- | ---------------------------------------------------------- |
| <code>pnpm&nbsp;dev</code>              | รันแอปโหมดพัฒนา (Next.js Turbopack)                          |
| <code>pnpm&nbsp;build</code>            | build เนื้อหาบทเรียน + Next.js production bundle              |
| <code>pnpm&nbsp;start</code>            | รันเซิร์ฟเวอร์ production หลัง build                            |
| <code>pnpm&nbsp;content:build</code>    | แปลงไฟล์บทเรียน YAML ใน `content/worlds/` เป็น static JSON    |
| <code>pnpm&nbsp;content:validate</code> | ตรวจ schema, กฎภาษาไทย และรัน tests ของทุกด่านใน Chromium จริง |
| <code>pnpm&nbsp;lint</code>             | ตรวจ ESLint                                                |
| <code>pnpm&nbsp;format:check</code>     | ตรวจการจัดรูปแบบโค้ดด้วย Prettier                              |
| <code>pnpm&nbsp;typecheck</code>        | ตรวจ TypeScript strict (`tsc --noEmit`)                    |
| <code>pnpm&nbsp;test</code>             | รัน Unit Tests ด้วย Vitest                                   |
| <code>pnpm&nbsp;test:e2e</code>         | รัน E2E & WCAG 2.2 AA Tests ด้วย Playwright (ต้อง build ก่อน)  |

## โครงสร้างโฟลเดอร์

```text
/
├─ app/                  # Next.js App Router: (marketing), (game)
├─ components/           # ui/, marketing/, game/, lesson/, editor/
├─ content/worlds/       # เนื้อหาบทเรียนทั้งหมดในรูปแบบ YAML
├─ lib/                  # content/, runtime/, testing/, errors/, game/, store/, i18n/
├─ messages/             # ไฟล์แปลภาษา next-intl (th.json)
├─ scripts/              # build-content.ts และ validate-content.ts (Content CI)
├─ tests/                # unit/ (Vitest) และ e2e/ (Playwright + axe-core)
└─ docs/                 # เอกสารออกแบบ PRD, Game Design, Curriculum, Architecture, Roadmap
```

## เอกสารอ้างอิง

เอกสารต้นฉบับทั้งหมดอยู่ในโฟลเดอร์ `docs/` (โดย `docs/DECISIONS.md` เป็นข้อสรุปหลักเมื่อมีข้อขัดแย้ง)
