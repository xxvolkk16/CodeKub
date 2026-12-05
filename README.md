# CodeQuest — ผจญภัยในโลกโค้ด

เว็บแอปสอนเขียนโค้ดทั้ง **Frontend** และ **Backend** ในรูปแบบเกมภาษาไทยสำหรับผู้เริ่มต้นที่ไม่มีพื้นฐานสายเทคนิค เป้าหมายปลายทางคือให้ผู้เรียนสร้าง **"เว็บร้านค้าของตัวเอง"** ที่มีหน้าร้าน, API, ฐานข้อมูล และเปิดใช้งานจริงได้

## สถานะการพัฒนาปัจจุบัน

- **Phase 0 (Setup & Landing):** Next.js 15 App Router, TypeScript strict, Tailwind CSS v4, `next-intl` (ภาษาไทยเริ่มต้น), WCAG 2.2 AA, GitHub Actions CI
- **Phase 1 (Lesson Engine):** ระบบเนื้อหา YAML + Zod schema, Sandbox `<iframe sandbox="allow-scripts">` + Loop Guard, CodeMirror 6, ตัวแปล error ภาษาไทยที่เป็นมิตร, Hint 3 ระดับ (Nudge / Pointer / Diff), และโหมดภารกิจ 7 รูปแบบ (`code`, `quiz`, `blocks`, `fill`, `bughunt`, `predict`, `boss`)
- **Phase 2 (Game Systems):** ระบบ XP / Level / เหรียญ / Streak + Freeze / เหรียญตรา / Boss Battle / Spaced Repetition / World Map (บันทึกแบบ Guest ใน `localStorage`)
- **ถัดไป (Phase 3+):** ระบบบัญชีผู้ใช้ + PostgreSQL/Prisma, เนื้อหาหลักสูตร MVP ครบทุกโลก (โลก 0–3, 5, 6) และระบบ Deploy ผลงาน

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

| คำสั่ง                    | หน้าที่                                                       |
| ----------------------- | ---------------------------------------------------------- |
| `pnpm dev`              | รันแอปโหมดพัฒนา (Next.js Turbopack)                          |
| `pnpm build`            | build เนื้อหาบทเรียน + Next.js production bundle              |
| `pnpm start`            | รันเซิร์ฟเวอร์ production หลัง build                            |
| `pnpm content:build`    | แปลงไฟล์บทเรียน YAML ใน `content/worlds/` เป็น static JSON    |
| `pnpm content:validate` | ตรวจ schema, กฎภาษาไทย และรัน tests ของทุกด่านใน Chromium จริง |
| `pnpm lint`             | ตรวจ ESLint                                                |
| `pnpm format:check`     | ตรวจการจัดรูปแบบโค้ดด้วย Prettier                              |
| `pnpm typecheck`        | ตรวจ TypeScript strict (`tsc --noEmit`)                    |
| `pnpm test`             | รัน Unit Tests ด้วย Vitest                                   |
| `pnpm test:e2e`         | รัน E2E & WCAG 2.2 AA Tests ด้วย Playwright (ต้อง build ก่อน)  |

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
