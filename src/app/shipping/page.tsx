import type { Metadata } from 'next';
import { InfoPageLayout } from '@/components/site/InfoPageLayout';

export const metadata: Metadata = {
  title: 'Shipping Information',
  description: 'Shipping and delivery policy details for Duck Marketplace.',
};

export default function ShippingPage() {
  return (
    <InfoPageLayout
      title="Shipping Information"
      lead="Shipping and fulfillment details will be published before live ordering opens."
      body="Checkout and physical shipping are not enabled in this preview release. Carrier options, rates, and delivery estimates will be posted here when ordering launches."
      links={[{ href: '/products', label: 'Return to Products' }]}
    />
  );
}
