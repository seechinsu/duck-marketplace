import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: {
    default: 'Duck Marketplace',
    template: '%s | Duck Marketplace',
  },
  description: 'Your trusted ecommerce marketplace for quality products',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={inter.className}>
        <ClerkProvider afterSignOutUrl="/">
          <div className="min-h-screen bg-gray-50">{children}</div>
        </ClerkProvider>
      </body>
    </html>
  );
}
