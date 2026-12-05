import { CircleCheck, Package, Zap } from 'lucide-react';

const FEATURES = [
  {
    title: 'Secure Shopping',
    body: 'Shop with confidence using our secure authentication system.',
    Icon: Package,
    bg: 'bg-primary-500',
  },
  {
    title: 'Quality Products',
    body: 'Curated selection of high-quality products from trusted sellers.',
    Icon: CircleCheck,
    bg: 'bg-green-500',
  },
  {
    title: 'Fast Delivery',
    body: 'Quick and reliable shipping to get your products to you fast.',
    Icon: Zap,
    bg: 'bg-purple-500',
  },
] as const;

export function Features() {
  return (
    <section aria-labelledby="features-heading" className="bg-gray-50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="features-heading" className="mb-12 text-center text-3xl font-bold text-gray-900">
          Why Choose Duck?
        </h2>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, body, Icon, bg }) => (
            <div key={title} className="flex items-start rounded-lg bg-white p-6 shadow-sm">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${bg}`}
              >
                <Icon aria-hidden="true" className="h-5 w-5 text-white" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900">{title}</h3>
                <p className="mt-1 text-sm text-gray-600">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
