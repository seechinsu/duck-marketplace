import Link from 'next/link';

const SECTIONS = {
  'Quick Links': [
    ['/products', 'Products'],
    ['/about', 'About Us'],
    ['/contact', 'Contact'],
  ],
  'Customer Service': [
    ['/help', 'Help Center'],
    ['/shipping', 'Shipping Info'],
    ['/returns', 'Returns'],
  ],
} as const;

export function SiteFooter() {
  return (
    <footer className="bg-gray-800 py-12 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <p className="mb-4 text-lg font-semibold">
              <span aria-hidden="true">🦆</span> Duck Marketplace
            </p>
            <p className="text-gray-300">
              Your trusted ecommerce marketplace for quality products.
            </p>
          </div>
          {Object.entries(SECTIONS).map(([title, links]) => (
            <div key={title}>
              <h2 className="mb-4 text-base font-semibold">{title}</h2>
              <ul className="space-y-2">
                {links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-gray-300 hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-8 border-t border-gray-700 pt-8 text-center text-gray-300">
          © 2026 Duck Marketplace. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
