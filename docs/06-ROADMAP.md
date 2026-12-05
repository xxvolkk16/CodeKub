# 06 — Roadmap & Definition of Done

## Phase Overview
| Phase | ระยะเวลา (โดยประมาณ) | ผลลัพธ์ |
|---|---|---|
| P0 Setup | 3 วัน | Repo, CI, design tokens, layout พื้นฐาน |
| P1 Lesson Engine | 2 สัปดาห์ | Lesson player + runtime HTML/CSS/JS + test runner + content loader |
| P2 Game Systems | 1.5 สัปดาห์ | XP/Level/Coins/Streak/Badges + World map + Reward screen |
| P3 Accounts & Persistence | 1 สัปดาห์ | Auth, guest mode + merge, DB, API progress |
| P4 Content MVP | 2 สัปดาห์ (คู่ขนาน) | โลก 0–3 ครบ + Boss |
| P5 Backend Worlds | 2 สัปดาห์ | Node-sim worker + API Tester + sql.js + โลก 5–6 |
| P6 Polish & Launch | 1 สัปดาห์ | Onboarding, sound, a11y, analytics, SEO, beta test |
| P7 Post-MVP | ต่อเนื่อง | AI Mentor, League, React world, Auth world, Deploy, Classroom |

## Definition of Done (ทุก feature)
- [ ] TypeScript strict ไม่มี error, ESLint ผ่าน
- [ ] Unit test สำหรับ logic (xp, streak, test runner, error translator)
- [ ] E2E (Playwright) สำหรับ flow หลัก: guest → ด่านแรก → ผ่าน → reward
- [ ] Responsive (375px, 768px, 1280px)
- [ ] ข้อความ UI เป็นภาษาไทยผ่านไฟล์ i18n (ไม่ hardcode)
- [ ] a11y: keyboard + axe ไม่มี critical issue
- [ ] Lighthouse Performance ≥ 85 หน้า Landing/Map

## Definition of Done (ทุกด่าน/Content)
- [ ] Validate ผ่าน Zod schema
- [ ] `solution` ผ่าน tests ทั้งหมด (CI รันอัตโนมัติ)
- [ ] `starterCode` **ไม่**ผ่าน tests
- [ ] มี hint ครบ 2–3 ระดับ, failMessage ทุก test
- [ ] มี analogy + recap + realWorld
- [ ] ทดสอบกับคนที่ไม่ใช่สาย tech อย่างน้อย 1 คน (โลกละ 3 คน)

## Launch Checklist
- [ ] PostHog funnel: landing → lesson1 start → lesson1 pass → signup → day2 return
- [ ] Sentry + uptime monitoring
- [ ] PDPA consent, Privacy policy, Terms
- [ ] OG image / share card
- [ ] Beta 30–50 คน, เก็บ feedback และปรับด่านที่ hint rate สูง
