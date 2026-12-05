import Link from 'next/link';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';

interface InfoPageProps {
  title: string;
  lead: string;
  body: string;
  links?: ReadonlyArray<{ href: string; label: string }>;
}

export function InfoPageLayout({ title, lead, body, links = [] }: InfoPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <article className="rounded-lg border border-gray-200 bg-white p-8 shadow-xs">
          <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
          <p className="mt-3 text-base text-gray-600">{lead}</p>
          <p className="mt-6 text-sm leading-6 text-gray-700">{body}</p>
          {links.length > 0 ? (
            <div className="mt-6 flex flex-wrap gap-4 text-sm">
              {links.map(({ href, label }) => (
                <Link key={href} href={href} className="font-medium text-primary-700 underline">
                  {label}
                </Link>
              ))}
            </div>
          ) : null}
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
