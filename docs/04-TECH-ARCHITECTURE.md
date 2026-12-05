# 04 — Technical Architecture

## 1. Tech Stack (แนะนำ)
| Layer | เลือกใช้ | เหตุผล |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript** | FE+BE ใน repo เดียว, SSR/SEO ดี |
| UI | Tailwind CSS **v4** + shadcn/ui + Framer Motion | สร้างเร็ว, อนิเมชันเกม (D-05) |
| i18n | **next-intl** (th เป็นค่าเริ่มต้น) | รองรับ App Router + Server Components, type-safe keys (D-05) |
| Accessibility | เกณฑ์ **WCAG 2.2 AA** | เกณฑ์เดียวทั้งระบบ (D-05) |
| Game feel | Lottie / Rive (ตัวละคร), canvas-confetti, Howler.js (เสียง) | ความสนุก |
| Code Editor | **CodeMirror 6** (เบากว่า Monaco, รองรับมือถือดีกว่า) | |
| Blocks | dnd-kit (ลากวาง) | |
| Runtime HTML/CSS/JS | sandboxed `<iframe sandbox="allow-scripts">` + `srcdoc` | ปลอดภัย, ทันที |
| Runtime React | esbuild-wasm หรือ Sucrase แปลง JSX ใน Worker → iframe | ไม่ต้องมี server |
| Runtime Backend (Node-sim) | **Web Worker** + mini Express-like router ที่เราเขียนเอง (`app.get/post`, `req`, `res.json`) + API Tester UI | สอน BE ได้โดยไม่ต้องติดตั้ง/ไม่มีค่า server |
| Runtime SQL | **sql.js** (SQLite WASM) | |
| (ภายหลัง) Node จริง | WebContainers (StackBlitz) หรือ remote sandbox (Firecracker/e2b) สำหรับโลก 8 | |
| Database | PostgreSQL (Supabase หรือ Neon) | |
| ORM | Prisma หรือ Drizzle | |
| Auth | Auth.js (NextAuth) — Email magic link + Google | |
| Content | MDX/YAML ใน repo (`/content`) + Zod validate ตอน build | แก้ง่าย, version control |
| State (client) | Zustand + TanStack Query | |
| AI Mentor | LLM API ผ่าน server route + system prompt จำกัดการเฉลย + rate limit | |
| Analytics | PostHog | funnel, retention |
| Error tracking | Sentry | |
| Hosting | Vercel (app) + Supabase/Neon (DB) + Upstash Redis (rate limit/leaderboard) | |
| Testing | Vitest, Playwright, Testing Library | |

## 2. สถาปัตยกรรมภาพรวม

```mermaid
flowchart TB
  subgraph Browser["Browser (ผู้เรียน)"]
    UI["Next.js UI - Map / Lesson Player / Profile"]
    ED["CodeMirror Editor"]
    subgraph Sandbox["Sandboxed Runtimes"]
      IF["iframe preview - HTML/CSS/JS/React"]
      WK["Web Worker - Node-sim server"]
      SQL["sql.js - SQLite WASM"]
    end
    TR["Test Runner + Error Translator"]
  end
  subgraph Server["Next.js Server (Vercel)"]
    API["Route Handlers / Server Actions"]
    AI["AI Mentor proxy"]
  end
  DB[("PostgreSQL")]
  RD[("Redis - leaderboard, rate limit")]
  CT["/content - lessons YAML/MDX"]

  UI --> ED --> Sandbox
  Sandbox --> TR --> UI
  UI --> API --> DB
  API --> RD
  UI --> AI
  CT --> UI
```

**หลักสำคัญ:** โค้ดของผู้เรียน**รันฝั่ง client ทั้งหมด**ใน sandbox → ไม่มีค่า compute ฝั่ง server, ตอบสนองเร็ว, ปลอดภัย
ฝั่ง server แค่เก็บ progress/รางวัล และ **ตรวจสอบซ้ำ (re-validate) แบบเบา** เพื่อกันโกง XP

## 3. Code Sandbox & Test Runner
### HTML/CSS/JS
- สร้าง `srcdoc` จากไฟล์ของผู้เรียน + inject `test-harness.js`
- `iframe sandbox="allow-scripts"` (ห้าม `allow-same-origin`) → เข้าถึง cookie/localStorage ของแพลตฟอร์มไม่ได้
- สื่อสารผ่าน `postMessage` (console log, error, test result)
- Infinite loop guard: แปลงโค้ด (loop protection ผ่าน Babel/Sucrase transform) + timeout 3 วิ แล้ว reload iframe
- Test helper API ใน harness: `dom.count(sel)`, `dom.text(sel)`, `dom.style(sel, prop)`, `console.logs()`, `run(fnName, ...args)`

### Node-sim (Backend)
```ts
// โค้ดผู้เรียน (รันใน Worker)
app.get('/menu', (req, res) => {
  res.json([{ id: 1, name: 'ขนมชั้น', price: 20 }])
})
app.post('/orders', (req, res) => {
  const { itemId, qty } = req.body
  if (!itemId) return res.status(400).json({ error: 'ต้องระบุ itemId' })
  res.status(201).json({ id: 99, itemId, qty })
})
```
- Worker เตรียม global `app`, `db` (เชื่อม sql.js ในโลก 6)
- **API Tester** (UI คล้าย Postman แบบง่าย) ส่ง request จำลองเข้า Worker แสดง status + JSON + "อนิเมชันพนักงานเสิร์ฟเดินไปครัว"
- Test: `await request('GET', '/menu')` → assert status/body

### Error Translator
1. จับ error (name, message, line)
2. จับคู่กับ `errorPatterns.ts` (regex → ข้อความไทย + ตำแหน่ง)
3. ไม่ match → ส่งให้ AI Mentor (ถ้าเปิดใช้) พร้อม context ด่าน
4. Log pattern ที่ไม่ match ไปยัง analytics เพื่อเพิ่ม mapping

## 4. โครงสร้างโปรเจกต์
```
codequest/
├─ app/
│  ├─ (marketing)/page.tsx            # Landing
│  ├─ (game)/map/page.tsx             # World map
│  ├─ (game)/lesson/[id]/page.tsx     # Lesson player
│  ├─ (game)/profile/[username]/      # Profile + portfolio
│  ├─ api/progress/route.ts
│  ├─ api/mentor/route.ts
│  └─ api/leaderboard/route.ts
├─ components/
│  ├─ game/ (XPBar, StreakFlame, CoinCounter, BadgeToast, BossHP, NPCDialog)
│  ├─ lesson/ (QuizChallenge, BlocksChallenge, FillChallenge, CodeChallenge, BugHunt, Predict)
│  └─ editor/ (CodeEditor, Preview, Console, ApiTester)
├─ lib/
│  ├─ runtime/ (iframeRunner.ts, nodeSimWorker.ts, sqlRunner.ts, loopGuard.ts)
│  ├─ testing/ (harness.ts, assertions.ts)
│  ├─ errors/ (errorPatterns.ts, translate.ts)
│  ├─ game/ (xp.ts, level.ts, streak.ts, rewards.ts)
│  └─ content/ (loader.ts, schema.ts)
├─ content/worlds/w1-html/l03-big-sign.yaml
├─ prisma/schema.prisma
└─ tests/ (unit, e2e)
```

## 5. Data Model

```mermaid
erDiagram
  User ||--o{ LessonProgress : has
  User ||--o{ UserBadge : earns
  User ||--o{ Project : builds
  User ||--o{ XPEvent : logs
  User ||--|| Streak : keeps
  Badge ||--o{ UserBadge : awarded
  User {
    string id
    string email
    string username
    string displayName
    string avatar
    int xp
    int level
    int coins
    string goal
    int dailyMinutes
    string timezone
    datetime createdAt
  }
  LessonProgress {
    string id
    string userId
    string lessonId
    string status
    int attempts
    int hintsUsed
    json lastCode
    datetime completedAt
  }
  XPEvent {
    string id
    string userId
    string source
    string refId
    int xp
    int coins
    datetime createdAt
  }
  Streak {
    string userId
    int current
    int longest
    date lastActiveDate
    int freezes
  }
  Badge {
    string id
    string name
    string description
    string icon
    json criteria
  }
  UserBadge {
    string userId
    string badgeId
    datetime earnedAt
  }
  Project {
    string id
    string userId
    string worldId
    string title
    json files
    string slug
    boolean isPublic
    datetime updatedAt
  }
```
- `lessonId` อ้างอิงไฟล์ content (ไม่เก็บเนื้อหาใน DB)
- `XPEvent` เป็น ledger → ป้องกันได้ XP ซ้ำด้วย unique `(userId, source, refId)`

## 6. API (หลัก)
| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/me` | ข้อมูลผู้ใช้ + xp/level/coins/streak |
| GET | `/api/progress` | progress ทุกด่าน (สำหรับแผนที่) |
| POST | `/api/progress/:lessonId/attempt` | บันทึกการลอง `{ code, passed, hintsUsed, testResults }` |
| POST | `/api/progress/:lessonId/complete` | ให้รางวัล (server คำนวณ XP เอง, idempotent) |
| POST | `/api/hints/:lessonId/:level` | หักเหรียญ คืน hint |
| POST | `/api/guest/merge` | merge progress จาก localStorage หลังสมัคร |
| GET | `/api/leaderboard?scope=weekly` | ลีกประจำสัปดาห์ |
| POST | `/api/mentor` | ถาม AI Mentor `{ lessonId, code, error, question }` (rate limit 20/วัน) |
| GET/PUT | `/api/projects/:id` | บันทึก/แก้ผลงาน |
| GET | `/p/:username/:slug` | หน้าผลงาน public |

**Anti-cheat (MVP ระดับพอเหมาะ):** server ไม่เชื่อ XP จาก client — คำนวณจาก `lessonId` + `hintsUsed`; สำหรับด่าน `quiz/fill/blocks` ตรวจคำตอบซ้ำฝั่ง server ได้; ด่าน `code` เก็บโค้ดไว้ตรวจย้อนหลัง/สุ่มตรวจ

## 7. AI Mentor "น้องบิต" — System Prompt (ร่าง)
```
คุณคือ "น้องบิต" หุ่นยนต์ผู้ช่วยในเกมสอนเขียนเว็บ CodeQuest
ผู้เรียนเป็นมือใหม่ ไม่มีพื้นฐานเทคนิค
กฎ:
1. ตอบภาษาไทย สั้น (ไม่เกิน 4 ประโยค) อบอุ่น ให้กำลังใจ ใช้ emoji ได้เล็กน้อย
2. ห้ามให้โค้ดเฉลยทั้งหมด ให้ชี้ทิศทาง หรือโค้ดไม่เกิน 1 บรรทัด
3. ใช้ analogy จากพจนานุกรมของเกม (หน้าร้าน/ครัว/พนักงานเสิร์ฟ ฯลฯ)
4. ถ้ามี error ให้บอก: เกิดอะไร → อยู่บรรทัดไหน → ลองทำอะไรต่อ
5. ถ้าคำถามไม่เกี่ยวกับการเรียน ให้ชวนกลับมาที่ภารกิจอย่างสุภาพ
Context: ด่าน={lesson.title}, เป้าหมาย={lesson.instructions}, โค้ดปัจจุบัน={code}, error={error}
```

## 8. Security & Privacy
- iframe sandbox ไม่มี `allow-same-origin`, CSP เข้มงวดบนแอปหลัก
- ผลงาน public เสิร์ฟจาก **domain แยก** (เช่น `*.codequest-sites.app`) ป้องกัน XSS ข้ามมายัง app
- Rate limit: auth, mentor, attempt
- PDPA: consent banner, export/delete data
- Secrets อยู่ใน env เท่านั้น

## 9. Performance
- Lazy-load editor/runtime (dynamic import) เฉพาะหน้า lesson
- sql.js / esbuild-wasm โหลดเมื่อเข้าโลกที่ใช้
- Content pre-built เป็น static JSON ตอน build
- Debounce preview 250ms
