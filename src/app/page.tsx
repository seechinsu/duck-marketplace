import type { Metadata } from 'next';
import { Categories } from '@/app/_components/Categories';
import { Features } from '@/app/_components/Features';
import { Hero } from '@/app/_components/Hero';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';

export const metadata: Metadata = {
  title: { absolute: 'Duck Marketplace' },
  description:
    'Your trusted ecommerce marketplace for quality products. Browse, buy, and sell with confidence.',
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-linear-to-br from-primary-50 to-primary-100">
      <SiteHeader showSearch />
      <main className="flex-1">
        <Hero />
        <Categories />
        <Features />
      </main>
      <SiteFooter />
    </div>
  );
}
