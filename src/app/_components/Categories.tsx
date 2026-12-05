import Link from 'next/link';

const CATEGORIES = [
  { name: 'Electronics', icon: '💻', slug: 'electronics' },
  { name: 'Clothing', icon: '👕', slug: 'clothing' },
  { name: 'Home & Garden', icon: '🏡', slug: 'home-garden' },
  { name: 'Books', icon: '📚', slug: 'books' },
] as const;

export function Categories() {
  return (
    <section aria-labelledby="categories-heading" className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="categories-heading" className="mb-12 text-center text-3xl font-bold text-gray-900">
          Shop by Category
        </h2>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              href={`/products?category=${category.slug}`}
              className="card p-6 text-center transition-shadow hover:shadow-lg"
            >
              <div aria-hidden="true" className="mb-4 text-4xl">
                {category.icon}
              </div>
              <h3 className="text-lg font-semibold text-gray-800">{category.name}</h3>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
