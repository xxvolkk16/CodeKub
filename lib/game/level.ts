export interface RankInfo {
  id: 'apprentice' | 'craftsman' | 'master-builder' | 'architect' | 'web-grandmaster';
  titleTh: string;
  minLevel: number;
}

export const RANKS: readonly RankInfo[] = [
  { id: 'apprentice', titleTh: 'ฝึกหัด', minLevel: 1 },
  { id: 'craftsman', titleTh: 'ช่างฝีมือ', minLevel: 3 },
  { id: 'master-builder', titleTh: 'ช่างใหญ่', minLevel: 5 },
  { id: 'architect', titleTh: 'สถาปนิก', minLevel: 8 },
  { id: 'web-grandmaster', titleTh: 'ปรมาจารย์เว็บ', minLevel: 11 },
] as const;

export function getRankForLevel(level: number): RankInfo {
  const safeLevel = Math.max(1, Math.floor(level));
  let matched: RankInfo = RANKS[0]!;
  for (const rank of RANKS) {
    if (safeLevel >= rank.minLevel) {
      matched = rank;
    }
  }
  return matched;
}

export interface AvatarOption {
  id: string;
  emoji: string;
  labelTh: string;
}

export const AVATAR_OPTIONS: readonly AvatarOption[] = [
  { id: 'builder-cat', emoji: '🐱', labelTh: 'น้องแมวช่างเว็บ' },
  { id: 'pixel-bot', emoji: '🤖', labelTh: 'หุ่นน้อยพิกเซล' },
  { id: 'chef-bear', emoji: '🐻', labelTh: 'หมีเชฟหลังร้าน' },
  { id: 'astro-fox', emoji: '🦊', labelTh: 'จิ้งจอกนักสำรวจ' },
  { id: 'owl-coder', emoji: '🦉', labelTh: 'นกฮูกนักออกแบบ' },
] as const;

export function getAvatarById(avatarId: string): AvatarOption {
  return AVATAR_OPTIONS.find((item) => item.id === avatarId) ?? AVATAR_OPTIONS[0]!;
}

export interface WorldMeta {
  world: number;
  slug: string;
  shortTitleTh: string;
  nameTh: string;
  subtitleTh: string;
  npcNameTh: string;
  emoji: string;
  phaseLabelTh: string;
}

export const WORLD_METADATA: readonly WorldMeta[] = [
  {
    world: 0,
    slug: 'w0-intro',
    shortTitleTh: 'ปฐมนิเทศ',
    nameTh: 'โลก 0: ปฐมนิเทศ',
    subtitleTh: 'ก้าวแรกสู่อินเทอร์เน็ตและโค้ดบรรทัดแรก',
    npcNameTh: 'กัปตันเน็ต',
    emoji: '⚓',
    phaseLabelTh: 'พร้อมเล่น',
  },
  {
    world: 1,
    slug: 'w1-html',
    shortTitleTh: 'HTML',
    nameTh: 'โลก 1: ถนนป้ายร้าน (HTML)',
    subtitleTh: 'สร้างโครงสร้างและป้ายหน้าร้านขนมป้าแดง',
    npcNameTh: 'ป้าขนม',
    emoji: '🧁',
    phaseLabelTh: 'พร้อมเล่น',
  },
  {
    world: 2,
    slug: 'w2-css',
    shortTitleTh: 'CSS',
    nameTh: 'โลก 2: ย่านแฟชั่น (CSS)',
    subtitleTh: 'ตกแต่งสีสันและจัดวางหน้าร้านให้สวยงาม',
    npcNameTh: 'ดีไซเนอร์มิว',
    emoji: '🎨',
    phaseLabelTh: 'Phase 4',
  },
  {
    world: 3,
    slug: 'w3-js',
    shortTitleTh: 'JavaScript',
    nameTh: 'โลก 3: โรงงานกลไก (JS)',
    subtitleTh: 'ใส่ปุ่มกดและกลไกให้หน้าร้านโต้ตอบได้จริง',
    npcNameTh: 'วิศวกรจ๊อบ',
    emoji: '⚙️',
    phaseLabelTh: 'Phase 4',
  },
  {
    world: 4,
    slug: 'w4-react',
    shortTitleTh: 'React',
    nameTh: 'โลก 4: สตูดิโอคอมโพเนนต์ (React)',
    subtitleTh: 'ประกอบชิ้นส่วนหน้าร้านให้จัดการง่ายและเร็วขึ้น',
    npcNameTh: 'พี่พลอย',
    emoji: '⚛️',
    phaseLabelTh: 'Phase 7',
  },
  {
    world: 5,
    slug: 'w5-backend',
    shortTitleTh: 'Backend API',
    nameTh: 'โลก 5: ครัวหลังร้าน (API)',
    subtitleTh: 'สร้างเส้นทางรับออเดอร์และตอบกลับ JSON',
    npcNameTh: 'เชฟโนด',
    emoji: '🍳',
    phaseLabelTh: 'Phase 5',
  },
  {
    world: 6,
    slug: 'w6-sql',
    shortTitleTh: 'SQL Database',
    nameTh: 'โลก 6: ตู้เก็บข้อมูล (SQL)',
    subtitleTh: 'ฝึกเขียน SELECT, INSERT และเชื่อมตารางข้อมูลจริง',
    npcNameTh: 'บรรณารักษ์คิว',
    emoji: '🗄️',
    phaseLabelTh: 'Phase 5',
  },
  {
    world: 7,
    slug: 'w7-auth',
    shortTitleTh: 'Auth & Security',
    nameTh: 'โลก 7: ป้อมความปลอดภัย',
    subtitleTh: 'สร้างระบบล็อกอินและปกป้องข้อมูลลูกค้า',
    npcNameTh: 'สารวัตรชิลด์',
    emoji: '🛡️',
    phaseLabelTh: 'Phase 7',
  },
  {
    world: 8,
    slug: 'w8-deploy',
    shortTitleTh: 'Deploy ร้านจริง',
    nameTh: 'โลก 8: เปิดร้านออนไลน์จริง',
    subtitleTh: 'ปล่อยจรวดนำเว็บร้านค้าของคุณขึ้นออนไลน์ให้เพื่อนเข้าดูได้',
    npcNameTh: 'กัปตันเน็ต',
    emoji: '🚀',
    phaseLabelTh: 'Phase 7',
  },
] as const;

export function getWorldMeta(world: number): WorldMeta {
  return (
    WORLD_METADATA.find((item) => item.world === world) ?? {
      world,
      slug: `w${world}`,
      shortTitleTh: `โลก ${world}`,
      nameTh: `โลก ${world}`,
      subtitleTh: 'การผจญภัยในเมืองพิกเซล',
      npcNameTh: 'น้องบิต',
      emoji: '🗺️',
      phaseLabelTh: 'เร็ว ๆ นี้',
    }
  );
}
