import type { Metadata } from 'next';
import { InfoPageLayout } from '@/components/site/InfoPageLayout';

export const metadata: Metadata = {
  title: 'Help Center',
  description: 'Answers to common questions about using Duck Marketplace.',
};

export default function HelpPage() {
  return (
    <InfoPageLayout
      title="Help Center"
      lead="Quick answers about what works in this preview of Duck Marketplace."
      body="You can browse listings and create an account today. Checkout, shipping fulfillment, and returns are still in development and are not yet active."
      links={[
        { href: '/products', label: 'Browse Products' },
        { href: '/shipping', label: 'Shipping Info' },
        { href: '/returns', label: 'Returns' },
      ]}
    />
  );
}
