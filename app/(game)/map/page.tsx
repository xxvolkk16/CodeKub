import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { WorldMap } from '@/components/game/WorldMap';
import { getAllLessons } from '@/lib/content/loader';

export async function generateMetadata(): Promise<Metadata> {
  const tMap = await getTranslations('game.map');
  const tBrand = await getTranslations('brand');
  return {
    title: `${tMap('title')} | ${tBrand('name')}`,
  };
}

export default function MapPage() {
  const lessons = getAllLessons();
  return <WorldMap lessons={lessons} />;
}
