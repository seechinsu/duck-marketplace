import type { Metadata } from 'next';
import { InfoPageLayout } from '@/components/site/InfoPageLayout';

export const metadata: Metadata = {
  title: 'Returns & Refunds',
  description: 'Return and refund policy information for Duck Marketplace.',
};

export default function ReturnsPage() {
  return (
    <InfoPageLayout
      title="Returns & Refunds"
      lead="Our return and refund policy will take effect when live purchasing launches."
      body="No live orders or returns are processed in this early preview. Return windows, eligibility rules, and refund timelines will be published here before checkout opens."
      links={[{ href: '/help', label: 'Visit the Help Center' }]}
    />
  );
}
