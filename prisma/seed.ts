import { PrismaClient } from '@prisma/client';
import { BADGE_DEFINITIONS } from '../lib/game/badges';

const prisma = new PrismaClient();

async function main() {
  for (const badge of BADGE_DEFINITIONS) {
    await prisma.badge.upsert({
      where: { id: badge.id },
      update: {
        name: badge.nameTh,
        description: badge.descriptionTh,
        icon: badge.icon,
        criteria: badge.criteria,
      },
      create: {
        id: badge.id,
        name: badge.nameTh,
        description: badge.descriptionTh,
        icon: badge.icon,
        criteria: badge.criteria,
      },
    });
  }

  console.log(`Seeded ${BADGE_DEFINITIONS.length} CodeKub badges.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('Failed to seed badges:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
