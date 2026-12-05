# 🎮 CodeQuest — ชุดเอกสารพัฒนา

> แพลตฟอร์มเรียน Coding (Frontend + Backend) แบบเกม สำหรับคนที่ไม่เคยเขียนโค้ดและไม่ได้อยู่สาย Tech
> เป้าหมาย: **สนุก → เข้าใจ → ทำเป็นจริง** (จบแล้วมีเว็บของตัวเองที่ deploy แล้ว 1 ชิ้น)

## ไฟล์ในชุดนี้

| # | ไฟล์ | ใช้ทำอะไร |
|---|------|-----------|
| ▶ | [KICKOFF-PROMPT.md](./KICKOFF-PROMPT.md) | **Prompt แรกสำหรับเริ่มสั่ง AI CLI** |
| ★ | [DECISIONS.md](./DECISIONS.md) | บันทึกการตัดสินใจที่ยืนยันแล้ว (มีผลเหนือเอกสารอื่นเมื่อขัดแย้ง) |
| 0 | [PROMPTS.md](./PROMPTS.md) | **Master Prompt** + Prompt แยกตาม Phase สำหรับส่งให้ AI coding agent |
| 1 | [01-PRD.md](./01-PRD.md) | ความต้องการผลิตภัณฑ์: ปัญหา, กลุ่มเป้าหมาย, ฟีเจอร์, KPI, ขอบเขต MVP |
| 2 | [02-GAME-DESIGN.md](./02-GAME-DESIGN.md) | ระบบเกม: XP, เลเวล, Streak, Boss, เรื่องเล่า, Loop การเรียน |
| 3 | [03-CURRICULUM.md](./03-CURRICULUM.md) | หลักสูตร 8 โลก (FE → BE → Fullstack) พร้อมตัวอย่างด่าน |
| 4 | [04-TECH-ARCHITECTURE.md](./04-TECH-ARCHITECTURE.md) | Tech stack, สถาปัตยกรรม, Data model, API, Code sandbox |
| 5 | [05-UX-UI.md](./05-UX-UI.md) | หลัก UX สำหรับมือใหม่, หน้าจอหลัก, Design system, Accessibility |
| 6 | [06-ROADMAP.md](./06-ROADMAP.md) | แผนพัฒนาเป็น Phase + Definition of Done + Checklist |
| 7 | [07-ENHANCEMENTS.md](./07-ENHANCEMENTS.md) | ข้อเสนอเพิ่มเติม Functional / Non-functional เพื่อ UX ที่ดีที่สุด + ลำดับความสำคัญ |

## วิธีใช้

1. อ่าน `01-PRD.md` → `02-GAME-DESIGN.md` เพื่อเข้าใจภาพรวม
2. ปรับแก้ค่าที่ต้องการ (ชื่อแบรนด์, stack, หลักสูตร)
3. เปิด `PROMPTS.md` คัดลอก **Master Prompt** ส่งให้ AI agent พร้อมแนบไฟล์ docs ทั้งโฟลเดอร์
4. สั่งงานทีละ Phase ตาม Prompt ของแต่ละ Phase ใน `06-ROADMAP.md`
