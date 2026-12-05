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
  nameTh: string;
  subtitleTh: string;
  npcNameTh: string;
  emoji: string;
}

export const WORLD_METADATA: readonly WorldMeta[] = [
  {
    world: 0,
    slug: 'w0-intro',
    nameTh: 'โลก 0 • ท่าเรือ',
    subtitleTh: 'ก้าวแรกสู่อินเทอร์เน็ตและโค้ดบรรทัดแรก',
    npcNameTh: 'กัปตันเน็ต',
    emoji: '⚓',
  },
  {
    world: 1,
    slug: 'w1-html',
    nameTh: 'โลก 1 • ถนนป้ายร้าน (HTML)',
    subtitleTh: 'สร้างโครงสร้างและป้ายหน้าร้านขนมป้าแดง',
    npcNameTh: 'ป้าขนม',
    emoji: '🧁',
  },
  {
    world: 2,
    slug: 'w2-css',
    nameTh: 'โลก 2 • ย่านแฟชั่น (CSS)',
    subtitleTh: 'ตกแต่งสีสันและจัดวางหน้าร้านให้สวยงาม',
    npcNameTh: 'ดีไซเนอร์มิว',
    emoji: '🎨',
  },
  {
    world: 3,
    slug: 'w3-js',
    nameTh: 'โลก 3 • โรงงานกลไก (JavaScript)',
    subtitleTh: 'ใส่ปุ่มกดและกลไกให้หน้าร้านโต้ตอบได้จริง',
    npcNameTh: 'วิศวกรจ๊อบ',
    emoji: '⚙️',
  },
] as const;

export function getWorldMeta(world: number): WorldMeta {
  return (
    WORLD_METADATA.find((item) => item.world === world) ?? {
      world,
      slug: `w${world}`,
      nameTh: `โลก ${world}`,
      subtitleTh: 'การผจญภัยในเมืองพิกเซล',
      npcNameTh: 'น้องบิต',
      emoji: '🗺️',
    }
  );
}
