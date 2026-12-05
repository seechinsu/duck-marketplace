import type { Metadata } from 'next';
import { InfoPageLayout } from '@/components/site/InfoPageLayout';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about Duck Marketplace and its current development status.',
};

export default function AboutPage() {
  return (
    <InfoPageLayout
      title="About Duck Marketplace"
      lead="An early-stage ecommerce marketplace for discovering, buying, and selling quality products."
      body="Duck Marketplace is under active development. You can browse the catalog and create an account today while checkout, seller listings, and order tracking are being built."
      links={[{ href: '/products', label: 'Browse Products' }]}
    />
  );
}
