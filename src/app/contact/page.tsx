import type { Metadata } from 'next';
import { InfoPageLayout } from '@/components/site/InfoPageLayout';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Support and contact availability for Duck Marketplace.',
};

export default function ContactPage() {
  return (
    <InfoPageLayout
      title="Contact Us"
      lead="Direct support channels are coming soon as Duck Marketplace prepares for launch."
      body="Email support and an interactive contact form are not live yet in this early preview release."
      links={[{ href: '/help', label: 'Visit the Help Center' }]}
    />
  );
}
