import Link from 'next/link';

export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8"
    >
      <h1
        id="hero-heading"
        className="text-4xl font-extrabold text-gray-900 sm:text-5xl md:text-6xl"
      >
        Welcome to <span className="text-primary-600">Duck Marketplace</span>
      </h1>
      <p className="mx-auto mt-3 max-w-md text-base text-gray-600 sm:text-lg md:mt-5 md:max-w-3xl md:text-xl">
        Your trusted ecommerce marketplace for quality products. Browse, buy, and sell with
        confidence.
      </p>
      <div className="mx-auto mt-6 flex justify-center md:mt-8">
        <Link
          href="/products"
          className="rounded-md bg-primary-600 px-8 py-3 text-base font-medium text-white shadow-sm hover:bg-primary-700 md:px-10 md:py-4 md:text-lg"
        >
          Browse Products
        </Link>
      </div>
    </section>
  );
}
