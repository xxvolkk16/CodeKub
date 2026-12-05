# 03 — Curriculum (หลักสูตร)

> เป้าหมายปลายทาง: ผู้เรียนสร้าง **"เว็บร้านค้าของตัวเอง"** ที่มีหน้าร้าน (FE), ระบบรับออเดอร์ (BE API), ฐานข้อมูล, ล็อกอิน และ deploy ออนไลน์แล้ว
> เวลาโดยประมาณ: 10–15 นาที/วัน ≈ 3–4 เดือน

## ภาพรวมเส้นทาง

```mermaid
flowchart LR
  W0["0 อินเทอร์เน็ต"] --> W1["1 HTML"] --> W2["2 CSS"] --> W3["3 JavaScript"] --> W4["4 Frontend App"]
  W3 --> W5["5 Backend & API"] --> W6["6 Database"] --> W7["7 Auth & Security"]
  W4 --> W8["8 Deploy & Capstone"]
  W7 --> W8
```

## Analogy Dictionary (ใช้ให้สม่ำเสมอทั้งระบบ)
| ศัพท์ | เปรียบเทียบ |
|---|---|
| Website | ร้านค้า |
| Frontend | หน้าร้าน (สิ่งที่ลูกค้าเห็น) |
| Backend | ครัวหลังร้าน |
| Server | เชฟ/ครัวที่เปิดตลอดเวลา |
| API | พนักงานเสิร์ฟรับออเดอร์ |
| Request / Response | ใบสั่งอาหาร / จานอาหารที่ได้ |
| Database | ตู้เก็บของ / สมุดบัญชี |
| HTML | โครงสร้าง/ผนัง/ป้าย |
| CSS | การตกแต่ง/สี/เสื้อผ้า |
| JavaScript | ไฟฟ้า/กลไกที่ทำให้ขยับได้ |
| Variable | กล่องติดป้ายชื่อ |
| Function | สูตรอาหาร (ใส่วัตถุดิบ → ได้อาหาร) |
| If/else | ทางแยก |
| Loop | สายพานในโรงงาน |
| Array | ชั้นวางของเรียงช่อง |
| Object | บัตรประจำตัว (มีหลายช่องข้อมูล) |
| Bug | มอนสเตอร์ตัวเล็กที่ทำให้พัง |
| Deploy | เปิดร้านให้คนทั้งโลกเข้ามา |
| Auth | ยามหน้าประตู + บัตรผ่าน |

---

## โลก 0 — ท่าเรือ: อินเทอร์เน็ตคืออะไร (5 ด่าน)
> ด่าน 0.1 เป็นด่านที่ผู้เล่นเข้าทันทีจากหน้า Landing (D-01) จึงต้องง่ายมาก มีโค้ดตั้งต้นเกือบครบ แก้แค่ข้อความ

| # | ด่าน | Type | Widget | Learning Outcome |
|---|---|---|---|---|
| 0.1 | แก้ป้ายร้านแรกของคุณ | code | — | **เขียนโค้ดบรรทัดแรก** 🏁 (แก้ข้อความใน `<h1>` ที่มีอยู่แล้ว) |
| 0.2 | เว็บไซต์ก็คือร้านค้า | quiz | — | แยกหน้าร้าน/หลังร้านได้ |
| 0.3 | ส่งจดหมายข้ามโลก (Browser ↔ Server) | blocks | — | เรียงลำดับการขอหน้าเว็บ |
| 0.4 | ที่อยู่ของร้าน (URL / Domain) | quiz | — | อ่านส่วนประกอบ URL |
| 0.5 | เปิด "ตาวิเศษ" (ดูโค้ดเบื้องหลังเว็บ) | quiz | `page-inspector` | เห็นว่าเว็บคือ HTML (กดดูโค้ดเบื้องหลังหน้าเว็บจำลอง แล้วตอบคำถาม) |

## โลก 1 — ถนนป้ายร้าน: HTML (12 ด่าน + Boss)
หัวข้อ: tag & element, h1–h6, p, strong/em, a, img, ul/ol/li, div/section, form & input (แนะนำ), semantic เบื้องต้น, attributes
**Boss:** สร้างหน้าเว็บร้านขนมป้าแดง (หัวข้อ, คำโปรย, เมนู list, รูป, ลิงก์ LINE)

**ตัวอย่างด่าน 1.3 "ป้ายใหญ่ที่สุดในถนน"**
- Hook: ป้าขนม "ป้ายร้านป้าตัวเล็กไป ลูกค้ามองไม่เห็นเลย!"
- Analogy: `<h1>` = ป้ายใหญ่หน้าร้าน, `<p>` = ใบปลิว
- Starter: `ร้านขนมป้าแดง`
- Task: ทำให้ข้อความเป็นหัวข้อใหญ่สุด
- Tests: มี `h1` 1 ตัว, ข้อความใน h1 = "ร้านขนมป้าแดง"
- Recap: "ทุกหน้าเว็บควรมี `<h1>` หนึ่งอันบอกว่าหน้านี้คืออะไร — Google ก็ชอบ!"

## โลก 2 — ย่านแฟชั่น: CSS (14 ด่าน + Boss)
หัวข้อ: selector, color, font, size units, box model (กล่องของขวัญ: content/padding/border/margin), class, flexbox (จัดของบนชั้น), responsive/media query, hover, ตัวแปร CSS
**Boss:** แปลงร้านป้าแดงให้สวย + ใช้ได้บนมือถือ
มินิเกมเสริม: "Flexbox Garden" จัดต้นไม้ให้ตรงตำแหน่ง

## โลก 3 — โรงงานกลไก: JavaScript (18 ด่าน + Boss)
หัวข้อ: console, variable (let/const), type (string/number/boolean), operator, if/else, function, array, loop, object, DOM (querySelector, textContent), event (click, input), template string
**Boss:** เครื่องคิดเงินร้านขนม — กดเพิ่มสินค้า, แสดงยอดรวม, ล้างตะกร้า

## โลก 4 — ตลาดนัดแอป: Frontend App (12 ด่าน + Boss)
หัวข้อ: แนวคิด component (ตัวต่อ LEGO), React เบื้องต้น (JSX, props, state, list rendering, event), fetch ข้อมูลจาก API (ใช้ mock API ของเกม), localStorage
**Boss:** หน้าร้านออนไลน์: รายการสินค้า + ตะกร้า + ค้นหา

## โลก 5 — ครัวหลังร้าน: Backend & API (MVP 10 ด่าน / ฉบับเต็ม 14 ด่าน + Boss)
หัวข้อ: client/server, HTTP method (GET = ขอดูเมนู, POST = สั่งอาหาร, PUT/PATCH = แก้ออเดอร์, DELETE = ยกเลิก), status code (200 = ได้แล้ว, 404 = ไม่มีเมนูนี้, 500 = ครัวไฟไหม้), JSON, Node.js + Express-style route, request body/params/query, validation, ทดสอบ API ด้วย "API Tester" ในเกม
**รูปแบบการรัน:** Server จำลองที่รันใน Web Worker (ดู 04-TECH) — ผู้เรียนไม่ต้องติดตั้งอะไร
**Boss:** API รับออเดอร์ร้านขนม (`GET /menu`, `POST /orders`, `GET /orders/:id`)

## โลก 6 — หอเก็บของ: Database (MVP 8 ด่าน / ฉบับเต็ม 10 ด่าน + Boss)
หัวข้อ: ตาราง = ชีต Excel, แถว/คอลัมน์, SQL: SELECT/WHERE/ORDER BY/INSERT/UPDATE/DELETE, JOIN (เชื่อมสมุดลูกค้ากับสมุดออเดอร์), เชื่อม API กับ DB
**การรัน:** SQLite ในเบราว์เซอร์ (sql.js)
**Boss:** เก็บออเดอร์ลงฐานข้อมูลจริง + หน้ารายงานยอดขาย

## โลก 7 — ป้อมปราการ: Auth & Security (8 ด่าน + Boss)
หัวข้อ: สมัคร/ล็อกอิน แนวคิด, password hashing (บดรหัสให้ละเอียดจนย้อนกลับไม่ได้), session/token (บัตรผ่าน), สิทธิ์ (ลูกค้า vs แอดมิน), ช่องโหว่พื้นฐาน (XSS, SQL injection) แบบเกมป้องกันผู้บุกรุก, env/secret
**Boss:** หน้าแอดมินที่เข้าได้เฉพาะเจ้าของร้าน

## โลก 8 — เปิดร้านจริง: Deploy & Capstone (6 ด่าน + Final Boss)
หัวข้อ: Git แนวคิด (เซฟเกม), GitHub, Deploy frontend (Vercel/Netlify หรือ deploy ภายในแพลตฟอร์ม), Deploy backend, domain, เช็กลิสต์ก่อนเปิดร้าน
**Final Boss:** สร้าง "ร้านของฉัน" ตามธุรกิจที่ผู้เรียนเลือก (template: ร้านอาหาร / พอร์ตโฟลิโอ / ร้านเสื้อผ้า / จองคิว) → deploy → ได้ Certificate + ลิงก์จริง

---

## Lesson Content Schema (สำหรับทีม content)
เก็บเนื้อหาเป็นไฟล์ (MDX/JSON) ใน repo เพื่อให้แก้ไขได้ง่ายโดยไม่ต้องแตะโค้ด

```yaml
id: w1-l3
world: 1
order: 3
title: ป้ายใหญ่ที่สุดในถนน
type: code            # quiz | blocks | fill | code | bughunt | predict | boss (7 แบบเท่านั้น — D-04)
runtime: html         # html | css | js | react | node-sim | sql
widget: null          # (ไม่บังคับ) ส่วนเสริมแบบโต้ตอบที่ฝังในด่านใดก็ได้: page-inspector | code-stepper | request-journey
estimatedMinutes: 4
concepts: [html.heading]
story:
  npc: auntie_kanom
  lines:
    - "ป้ายร้านป้าตัวเล็กไป ลูกค้ามองไม่เห็นเลย!"
analogy: "<h1> เหมือนป้ายใหญ่หน้าร้าน ตัวใหญ่ที่สุดในหน้า"
instructions: "ทำให้คำว่า 'ร้านขนมป้าแดง' เป็นหัวข้อใหญ่สุด"
starterCode:
  index.html: "ร้านขนมป้าแดง"
solution:
  index.html: "<h1>ร้านขนมป้าแดง</h1>"
solutionExplanation:  # Hint ระดับ 3 (15 เหรียญ) = แสดง solution (แบบ diff) + คำอธิบายนี้ — D-03
  - line: 1
    text: "<h1> คือป้ายเปิด บอกว่า 'ตรงนี้เริ่มหัวข้อใหญ่' และ </h1> (มี /) คือป้ายปิด"
tests:
  - name: มีหัวข้อ h1
    assert: "dom.count('h1') === 1"
    failMessage: "ยังไม่เห็นป้าย <h1> เลย ลองครอบข้อความด้วย <h1> กับ </h1>"
  - name: ข้อความถูกต้อง
    assert: "dom.text('h1').trim() === 'ร้านขนมป้าแดง'"
    failMessage: "ป้ายมีแล้ว! แต่ข้อความยังไม่ตรง ลองเช็กตัวสะกดอีกที"
hints:               # 2 ระดับพอดี: [0] Nudge (ฟรี), [1] Pointer (5 เหรียญ)
  - "ข้อความตัวใหญ่ที่สุดใช้แท็กหัวข้อระดับ 1"
  - "พิมพ์ <h1> ไว้หน้าข้อความ และ </h1> ไว้หลังข้อความ"
recap: "ทุกหน้าเว็บควรมี <h1> หนึ่งอัน บอกว่าหน้านี้เกี่ยวกับอะไร"
realWorld: "หัวข้อบทความในเว็บข่าว หรือชื่อสินค้าใน Shopee ก็ใช้หัวข้อแบบนี้"
rewards: { xp: 10, coins: 5 }
```
