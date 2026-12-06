export interface GlossaryEntry {
  id: string;
  term: string;
  aliases: string[];
  analogyTh: string;
  meaningTh: string;
  taughtInLessonId: string;
}

/**
 * Glossary strictly synchronized with the Analogy Dictionary in docs/03-CURRICULUM.md (FX-12).
 */
export const GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
  {
    id: 'frontend',
    term: 'Frontend',
    aliases: ['Frontend'],
    analogyTh: 'หน้าร้านที่ลูกค้ามองเห็น',
    meaningTh: 'ส่วนหน้าตาของเว็บไซต์ ทั้งข้อความ สี ปุ่ม และรูปภาพที่ผู้ใช้มองเห็นบนเบราว์เซอร์',
    taughtInLessonId: 'w0-l2',
  },
  {
    id: 'backend',
    term: 'Backend',
    aliases: ['Backend'],
    analogyTh: 'ครัวหลังร้าน',
    meaningTh: 'ระบบเบื้องหลังที่คอยรับออเดอร์ คำนวณ และเก็บข้อมูลโดยที่ลูกค้ามองไม่เห็น',
    taughtInLessonId: 'w0-l2',
  },
  {
    id: 'server',
    term: 'Server',
    aliases: ['Server', 'เซิร์ฟเวอร์'],
    analogyTh: 'เชฟและครัวที่เปิดให้บริการตลอดเวลา',
    meaningTh: 'คอมพิวเตอร์ที่คอยรับคำขอจากเบราว์เซอร์แล้วส่งหน้าเว็บหรือข้อมูลกลับไปให้',
    taughtInLessonId: 'w0-l3',
  },
  {
    id: 'browser',
    term: 'Browser',
    aliases: ['Browser', 'เบราว์เซอร์'],
    analogyTh: 'หน้าต่างมองเข้าไปในร้านค้า',
    meaningTh: 'โปรแกรมเปิดเว็บอย่าง Chrome หรือ Safari ที่แปลงโค้ดให้เป็นหน้าเว็บสวย ๆ',
    taughtInLessonId: 'w0-l3',
  },
  {
    id: 'url',
    term: 'URL',
    aliases: ['URL', 'Domain'],
    analogyTh: 'ที่อยู่บ้านเลขที่ของร้านค้าบนอินเทอร์เน็ต',
    meaningTh: 'ข้อความที่พิมพ์ในช่องค้นหาด้านบนเพื่อบอกเบราว์เซอร์ว่าจะไปเปิดร้านไหน',
    taughtInLessonId: 'w0-l4',
  },
  {
    id: 'request-response',
    term: 'Request / Response',
    aliases: ['Request', 'Response'],
    analogyTh: 'ใบสั่งอาหาร / จานอาหารที่ได้',
    meaningTh: 'Request คือคำขอที่ส่งไปหา Server ส่วน Response คือผลลัพธ์ที่ Server ส่งกลับมา',
    taughtInLessonId: 'w0-l3',
  },
  {
    id: 'html',
    term: 'HTML',
    aliases: ['HTML'],
    analogyTh: 'โครงสร้าง ผนัง และป้ายของร้าน',
    meaningTh: 'ภาษาที่ใช้กำหนดโครงสร้างหน้าเว็บ เช่น หัวข้อ ย่อหน้า รูปภาพ และปุ่มกด',
    taughtInLessonId: 'w0-l5',
  },
  {
    id: 'css',
    term: 'CSS',
    aliases: ['CSS'],
    analogyTh: 'การตกแต่ง สีสัน และเสื้อผ้าของร้าน',
    meaningTh: 'ภาษาที่ใช้ปรับสี ฟอนต์ ระยะห่าง และจัดวางหน้าเว็บให้สวยงามทุกขนาดจอ',
    taughtInLessonId: 'w2-l1',
  },
  {
    id: 'flexbox',
    term: 'Flexbox',
    aliases: ['Flexbox'],
    analogyTh: 'ชั้นวางของอัจฉริยะที่เรียงสินค้าให้ตรงแนว',
    meaningTh: 'ระบบจัดวางใน CSS ที่ช่วยให้เรียงกล่องเป็นแถว คอลัมน์ หรือจัดกึ่งกลางได้ง่าย',
    taughtInLessonId: 'w2-l9',
  },
  {
    id: 'javascript',
    term: 'JavaScript',
    aliases: ['JavaScript'],
    analogyTh: 'ไฟฟ้าและกลไกที่ทำให้ร้านขยับได้',
    meaningTh: 'ภาษาโปรแกรมที่ทำให้หน้าเว็บโต้ตอบกับผู้ใช้ คำนวณ และเปลี่ยนข้อมูลได้ทันที',
    taughtInLessonId: 'w3-l1',
  },
  {
    id: 'variable',
    term: 'Variable',
    aliases: ['Variable', 'ตัวแปร'],
    analogyTh: 'กล่องติดป้ายชื่อสำหรับเก็บข้อมูล',
    meaningTh: 'พื้นที่เก็บค่าในโค้ด เช่น ราคาขนมหรือชื่อลูกค้า เพื่อให้หยิบมาใช้ซ้ำได้',
    taughtInLessonId: 'w3-l2',
  },
  {
    id: 'function',
    term: 'Function',
    aliases: ['Function', 'ฟังก์ชัน'],
    analogyTh: 'สูตรอาหาร (ใส่วัตถุดิบ → ได้อาหาร)',
    meaningTh: 'ชุดคำสั่งที่รวมไว้เป็นชื่อเดียว เรียกใช้ซ้ำเมื่อไหร่ก็ได้โดยไม่ต้องเขียนใหม่',
    taughtInLessonId: 'w3-l9',
  },
  {
    id: 'array',
    term: 'Array',
    aliases: ['Array'],
    analogyTh: 'ชั้นวางของเรียงช่องตามลำดับเลข',
    meaningTh: 'รายการข้อมูลหลายชิ้นที่เก็บเรียงกันเป็นลำดับ เริ่มนับช่องแรกที่เลข 0',
    taughtInLessonId: 'w3-l11',
  },
  {
    id: 'loop',
    term: 'Loop',
    aliases: ['Loop'],
    analogyTh: 'สายพานในโรงงานที่ทำงานซ้ำทีละชิ้น',
    meaningTh: 'คำสั่งให้คอมพิวเตอร์ทำขั้นตอนเดิมซ้ำอัตโนมัติจนครบตามเงื่อนไข',
    taughtInLessonId: 'w3-l13',
  },
  {
    id: 'object',
    term: 'Object',
    aliases: ['Object'],
    analogyTh: 'บัตรประจำตัวที่มีหลายช่องข้อมูล',
    meaningTh: 'ข้อมูลหนึ่งชิ้นที่เก็บรายละเอียดหลายอย่างคู่กัน เช่น ชื่อสินค้าและราคา',
    taughtInLessonId: 'w3-l14',
  },
  {
    id: 'dom',
    term: 'DOM',
    aliases: ['DOM'],
    analogyTh: 'แผนผังต้นไม้ของทุกชิ้นส่วนบนหน้าร้าน',
    meaningTh: 'โครงสร้างหน้าเว็บที่ JavaScript เข้าไปอ่านหรือเปลี่ยนข้อความและสีได้แบบสด ๆ',
    taughtInLessonId: 'w3-l15',
  },
  {
    id: 'database',
    term: 'Database',
    aliases: ['Database'],
    analogyTh: 'ตู้เก็บของและสมุดบัญชีหลังร้าน',
    meaningTh: 'ที่เก็บข้อมูลอย่างเป็นระเบียบ เช่น รายการเมนูและออเดอร์ลูกค้า เพื่อไม่ให้หาย',
    taughtInLessonId: 'w0-l2',
  },
  {
    id: 'api',
    term: 'API',
    aliases: ['API'],
    analogyTh: 'พนักงานเสิร์ฟที่รับออเดอร์ไปส่งครัว',
    meaningTh: 'ช่องทางสื่อสารระหว่างหน้าร้าน (Frontend) กับครัวหลังร้าน (Backend)',
    taughtInLessonId: 'w0-l2',
  },
  {
    id: 'bug',
    term: 'Bug',
    aliases: ['Bug', 'บั๊ก'],
    analogyTh: 'มอนสเตอร์ตัวเล็กที่แอบทำให้โค้ดสะดุด',
    meaningTh: 'จุดเล็ก ๆ ในโค้ดที่ทำให้ผลลัพธ์ไม่ตรงกับที่ตั้งใจไว้ แก้ได้ด้วยการตรวจทีละขั้น',
    taughtInLessonId: 'w1-l5',
  },
];

export function findGlossaryEntryByToken(token: string): GlossaryEntry | undefined {
  const lower = token.toLowerCase();
  return GLOSSARY_ENTRIES.find((entry) =>
    entry.aliases.some((alias) => alias.toLowerCase() === lower),
  );
}
