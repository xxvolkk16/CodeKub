# PROMPTS — สำหรับสั่ง AI Coding Agent

> วิธีใช้: เริ่มด้วย **Master Prompt** 1 ครั้ง (แนบโฟลเดอร์ `docs/` ทั้งหมด) จากนั้นส่ง **Phase Prompt** ทีละอัน รอให้เสร็จ/ตรวจ แล้วค่อยส่งอันถัดไป

---

## 🧭 Master Prompt

```text
คุณคือ Senior Full-stack Engineer + Game/Learning Designer ที่มีประสบการณ์สร้างแพลตฟอร์มการศึกษาแบบเกม (เช่น Duolingo, Codecademy, CodeCombat)

## เป้าหมายโปรเจกต์
สร้างเว็บแอป "CodeQuest" — แพลตฟอร์มเรียนเขียนเว็บ (Frontend + Backend) แบบเกมผจญภัย
สำหรับคนที่ไม่มีพื้นฐานและไม่ใช่สาย Tech ให้เรียนได้สนุก เข้าใจ และมีทักษะนำไปใช้จริง
(ปลายทาง: ผู้เรียนสร้างเว็บร้านค้าของตัวเองที่มี FE, API, Database, Login และ deploy ได้)

## เอกสารอ้างอิง (Source of Truth)
อ่านไฟล์ใน docs/ ให้ครบก่อนเริ่มงาน และยึดตามนี้:
- docs/01-PRD.md — ฟีเจอร์, persona, KPI, ขอบเขต MVP
- docs/02-GAME-DESIGN.md — core loop, XP/coins/streak/boss, hint, error translation
- docs/03-CURRICULUM.md — โลก/ด่าน, analogy dictionary, lesson schema (YAML)
- docs/04-TECH-ARCHITECTURE.md — stack, sandbox, data model, API, security
- docs/05-UX-UI.md — layout, design tokens, microcopy, a11y
- docs/06-ROADMAP.md — phase และ Definition of Done
- docs/DECISIONS.md — การตัดสินใจที่ยืนยันแล้ว (มีผลเหนือเอกสารอื่นเมื่อขัดแย้ง)
- docs/07-ENHANCEMENTS.md — ข้อเสนอเพิ่มเติม (FX-xx / NX-xx) ให้ทำรายการ 🔴 ร่วมกับ Phase ที่ระบุ
ถ้าเอกสารขัดแย้งกันหรือไม่ชัดเจน ให้ถามก่อน อย่าเดา

## Tech Stack (ห้ามเปลี่ยนโดยไม่ขออนุญาต)
Next.js 15 App Router + TypeScript (strict), Tailwind CSS v4 + shadcn/ui + Framer Motion, next-intl,
CodeMirror 6, dnd-kit, Prisma + PostgreSQL, Auth.js, Zustand + TanStack Query,
Zod, Vitest + Playwright, pnpm

## หลักการที่ต้องยึดเสมอ
1. ผู้ใช้เป็นมือใหม่: UI ภาษาไทยที่เป็นมิตร ไม่ใช้คำว่า "ผิด" ใช้ analogy ก่อนศัพท์เทคนิค
2. โค้ดของผู้เรียนต้องรันใน sandbox ฝั่ง client เท่านั้น (iframe sandbox ไม่มี allow-same-origin / Web Worker)
3. เนื้อหาด่านแยกเป็นไฟล์ใน /content และ validate ด้วย Zod — ห้าม hardcode เนื้อหาใน component
4. Server เป็นผู้คำนวณ XP/coins เสมอ (ไม่เชื่อค่าจาก client) และต้อง idempotent
5. ข้อความ UI ทั้งหมดผ่านระบบ i18n (th เป็นค่าเริ่มต้น)
6. Mobile-first, accessible (WCAG 2.1 AA), เคารพ prefers-reduced-motion
7. เขียน test สำหรับ logic สำคัญ และทำตาม Definition of Done ใน 06-ROADMAP.md

## วิธีทำงาน
- ทำทีละ Phase ตามที่ผมสั่ง ก่อนเขียนโค้ดให้สรุปแผน (ไฟล์ที่จะสร้าง/แก้ + เหตุผล) สั้น ๆ
- จบแต่ละ Phase ให้: รัน lint/typecheck/test, สรุปสิ่งที่ทำ, วิธีทดสอบด้วยตัวเอง, สิ่งที่ยังค้าง
- commit แยกตามหน่วยงานที่มีความหมาย (Conventional Commits)

ตอนนี้ให้อ่านเอกสารทั้งหมด แล้วตอบกลับด้วย:
(1) สรุปความเข้าใจโปรเจกต์ 5–7 บรรทัด
(2) คำถาม/ความเสี่ยงที่พบ
(3) แผน Phase 0 อย่างละเอียด
ยังไม่ต้องเขียนโค้ดจนกว่าผมจะยืนยัน
```

---

## Phase 0 — Project Setup
```text
เริ่ม Phase 0 ตาม docs/06-ROADMAP.md
- สร้าง Next.js 15 + TS strict + Tailwind + shadcn/ui + ESLint/Prettier + pnpm
- ตั้งโครงสร้างโฟลเดอร์ตาม docs/04-TECH-ARCHITECTURE.md หัวข้อ 4
- ตั้ง design tokens (สี, ฟอนต์ Noto Sans Thai / JetBrains Mono, radius, ปุ่ม 3D) ตาม 05-UX-UI.md
- ระบบ i18n ด้วย next-intl (th default) + ไฟล์ข้อความเริ่มต้น
- Vitest + Playwright + GitHub Actions (lint, typecheck, test)
- หน้า Landing แบบเบื้องต้นตาม 05-UX-UI.md (Hero + ปุ่ม "เริ่มผจญภัยเลย")
Done เมื่อ: `pnpm dev` เปิดหน้า Landing ได้, CI ผ่าน
```

## Phase 1 — Lesson Engine (หัวใจของระบบ)
```text
เริ่ม Phase 1: Lesson Engine
1. Content: สร้าง Zod schema ตาม Lesson Content Schema ใน 03-CURRICULUM.md, loader อ่าน /content/**/*.yaml → static JSON ตอน build, และสคริปต์ CI ตรวจว่า solution ผ่าน tests และ starterCode ไม่ผ่าน
2. Runtime: lib/runtime/iframeRunner.ts — รวมไฟล์ HTML/CSS/JS เป็น srcdoc, iframe sandbox="allow-scripts", postMessage สำหรับ console/error/test result, loop guard + timeout 3 วินาที
3. Test runner: harness ใน iframe พร้อม helper dom.count, dom.text, dom.style, console.logs, run(fn,...args)
4. Error translator: lib/errors/errorPatterns.ts (เริ่ม 15 patterns ที่พบบ่อยใน HTML/CSS/JS) แปลเป็นข้อความไทยตามแนวทางใน 02-GAME-DESIGN.md หัวข้อ 7
5. UI Lesson Player ตาม layout ใน 05-UX-UI.md หัวข้อ 3 (desktop 3 คอลัมน์ / mobile แท็บ + แถบสัญลักษณ์)
6. Challenge components: quiz, blocks (dnd-kit + ทางเลือกคีย์บอร์ด), fill, code, bughunt, predict
7. Hint 3 ระดับ (ยังไม่หักเหรียญจริง ใช้ mock)
8. สร้างด่านตัวอย่าง 5 ด่าน (โลก 0.1, 1.1–1.4) เพื่อทดสอบทุก challenge type
9. Hint ระดับ 3 = แสดง solution แบบ diff + solutionExplanation (D-03); รองรับฟิลด์ widget แบบไม่บังคับ (D-04)
Done เมื่อ: เล่นด่านตัวอย่างได้ครบ ตรวจผ่าน/ไม่ผ่าน ได้ feedback ภาษาไทย, unit test runner + translator ผ่าน
```

## Phase 2 — Game Systems
```text
เริ่ม Phase 2: Game Systems ตาม 02-GAME-DESIGN.md หัวข้อ 5
- lib/game: xp.ts (สูตร XP(n)=50*n*(n-1)), level.ts (ชื่อยศ), rewards.ts (ตาราง XP/coins), streak.ts (timezone-aware + freeze) พร้อม unit test ครบ edge case
- World Map: แผนที่ scroll ได้ ด่านเป็นโหนด (locked/current/completed + ดาว), ปลดล็อกตามลำดับ
- Top bar: Streak 🔥, Coins 🪙, XP bar, avatar
- Reward screen: นับ XP ขึ้น, confetti, badge toast, เสียง (ปิดได้)
- Badge engine: criteria แบบ declarative (JSON) ประเมินหลังทุก event
- Boss Battle UI: HP bar = จำนวน tests, test ผ่าน = Boss โดนโจมตี (อนิเมชัน)
- Flow ครั้งแรก (D-01): Landing → ด่าน 0.1 ทันที → Reward → Onboarding (ข้ามได้) → World Map
- ช่วงนี้เก็บ state ใน Zustand + localStorage (guest mode)
Done เมื่อ: เล่นจาก Map → ด่าน → Reward → กลับ Map ได้ต่อเนื่อง, streak/XP คงอยู่หลัง refresh
```

## Phase 3 — Accounts & Persistence
```text
เริ่ม Phase 3: Accounts & Persistence
- Prisma schema ตาม Data Model ใน 04-TECH-ARCHITECTURE.md หัวข้อ 5 (+ unique (userId, source, refId) ใน XPEvent)
- Auth.js: email magic link + Google
- API ตามหัวข้อ 6: /api/me, /api/progress, attempt, complete (server คำนวณรางวัล, idempotent), hints (หักเหรียญ), guest/merge
- Onboarding 3 คำถาม + เลือก avatar + เป้ารายวัน
- ชวนสมัครหลังจบด่านที่ 3 พร้อม merge progress จาก guest
- Rate limit (Upstash) สำหรับ auth / attempt
Done เมื่อ: guest เล่น → สมัคร → progress ไม่หาย, ยิง complete ซ้ำไม่ได้ XP ซ้ำ (มี test)
```

## Phase 4 — Content MVP
```text
เริ่ม Phase 4: เขียนเนื้อหาโลก 0–3 ตาม 03-CURRICULUM.md
- ใช้ analogy dictionary อย่างสม่ำเสมอ, แต่ละด่าน 3–7 นาที, 1 ด่าน = 1 แนวคิด
- เรียงความยากตาม scaffolding: quiz → blocks → fill → code → bughunt
- ทุกด่านต้องมี: story (NPC ตาม 02-GAME-DESIGN.md), analogy, instructions, starterCode, solution, tests + failMessage ภาษาไทยที่เป็นมิตร, hints 2–3 ระดับ, recap, realWorld
- Boss ท้ายโลก 1–3 ตามที่กำหนด
- ทำทีละโลก ส่งรายการด่าน (ชื่อ/type/concept) ให้ผมอนุมัติก่อนเขียนเต็ม
Done เมื่อ: CI ตรวจ content ผ่านทั้งหมด และเล่นจบโลก 0–3 ได้
```

## Phase 5 — Backend Worlds
```text
เริ่ม Phase 5: Backend Worlds
- lib/runtime/nodeSimWorker.ts: mini Express-like (app.get/post/put/patch/delete, req.params/query/body, res.status().json()), รันโค้ดผู้เรียนใน Web Worker พร้อม timeout
- API Tester component: เลือก method, path, body JSON → แสดง status + response + อนิเมชันพนักงานเสิร์ฟ (Request/Response)
- test helper: await request(method, path, body) สำหรับ assertion
- lib/runtime/sqlRunner.ts ด้วย sql.js + ตารางแสดงผลลัพธ์ + inject `db` เข้า Node-sim (โลก 6)
- เพิ่ม error patterns สำหรับ backend/SQL
- เนื้อหาโลก 5 และ 6 + Boss (ส่งรายการด่านให้อนุมัติก่อน)
Done เมื่อ: ผู้เรียนเขียน API GET /menu, POST /orders ที่เก็บลง SQLite ได้และ test ผ่าน
```

## Phase 6 — Polish & Launch
```text
เริ่ม Phase 6: Polish & Launch ตาม Launch Checklist ใน 06-ROADMAP.md
- Profile + Portfolio (ผลงานจาก Boss, หน้า public เสิร์ฟจาก domain แยก)
- Sound/animation settings, prefers-reduced-motion
- a11y audit (axe) + keyboard nav ทุกหน้า
- PostHog events และ funnel, Sentry
- SEO + OG share card สำหรับความสำเร็จ
- Performance: lazy-load editor/runtime, Lighthouse ≥ 85
- PDPA consent, หน้า privacy/terms, export/delete account
Done เมื่อ: ผ่าน Launch Checklist ทั้งหมด
```

## Phase 7 — AI Mentor "น้องบิต" (Post-MVP)
```text
เพิ่ม AI Mentor ตาม 04-TECH-ARCHITECTURE.md หัวข้อ 7
- /api/mentor (server proxy, rate limit 20 ครั้ง/วัน/ผู้ใช้), ส่ง context ด่าน + โค้ด + error
- ใช้ system prompt ที่กำหนด ห้ามเฉลยทั้งหมด
- UI แชทแบบ bubble ข้าง lesson player + ปุ่มลัด "อธิบาย error นี้"
- ใช้เป็น fallback ของ error translator เมื่อไม่ match pattern
- เก็บ log คำถามที่พบบ่อยเพื่อนำไปปรับเนื้อหา
```

---

## 🧩 Prompt เสริม: สร้างเนื้อหาด่านด้วย AI
```text
คุณคือ Instructional Designer ที่สอนการเขียนโปรแกรมให้คนไม่มีพื้นฐาน
สร้างด่านสำหรับ CodeQuest ในรูปแบบ YAML ตาม Lesson Content Schema ใน docs/03-CURRICULUM.md

ข้อมูลด่าน:
- โลก: {world} / ลำดับ: {order}
- แนวคิด: {concept}
- ประเภท: {type}
- NPC: {npc}

ข้อกำหนด:
- ภาษาไทย อ่านง่าย เหมือนเพื่อนอธิบาย ประโยคสั้น
- ใช้ analogy จาก Analogy Dictionary เท่านั้น
- ด่านใช้เวลา 3–7 นาที, starterCode ต้องไม่ผ่าน tests, solution ต้องผ่านทุก test
- tests 2–4 ข้อ แต่ละข้อมี failMessage ที่บอก "เกิดอะไร + ทำอะไรต่อ" ไม่ใช้คำว่า "ผิด"
- hints 3 ระดับ (แนวคิด → ชี้โค้ด → เกือบเฉลย)
- recap 1 ประโยค + realWorld ตัวอย่างจากเว็บที่คนไทยรู้จัก
ตอบเป็น YAML อย่างเดียว
```

## 🧪 Prompt เสริม: ตรวจคุณภาพด่าน (Content Review)
```text
ตรวจด่าน YAML ต่อไปนี้ในมุมมองของ "คนอายุ 35 ที่ไม่เคยเขียนโค้ด" ให้คะแนน 1–5 พร้อมเหตุผลในหัวข้อ:
ความชัดเจนของภารกิจ, ศัพท์เทคนิคที่ยังไม่ได้อธิบาย, ความยากเหมาะสม, คุณภาพ failMessage/hint,
ความสนุก/เนื้อเรื่อง, การนำไปใช้จริง
แล้วเสนอเวอร์ชันที่ปรับปรุงแล้ว
{yaml}
```
