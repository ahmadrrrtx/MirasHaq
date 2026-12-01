// SSG guide page — server shell (params, metadata) + bilingual client body.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GuideBody from '@/components/guide-body';
import { GUIDE_SLUGS, getGuide } from '@/lib/guides';

export function generateStaticParams() {
  return GUIDE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  return { title: g ? `${g.title} — MirasHaq` : 'Guide — MirasHaq' };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();
  return <GuideBody guide={guide} />;
}
