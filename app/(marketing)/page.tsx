import { AnalogyPillars } from '@/components/marketing/analogy-pillars';
import { LandingFaq } from '@/components/marketing/landing-faq';
import { LandingHero } from '@/components/marketing/landing-hero';
import { ShowcasePreview } from '@/components/marketing/showcase-preview';

export default function LandingPage() {
  return (
    <>
      <LandingHero />
      <AnalogyPillars />
      <ShowcasePreview />
      <LandingFaq />
    </>
  );
}
