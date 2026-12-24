# Glossary

This glossary defines the catalogue terms used in `prisma/schema.prisma` and `src/app/products/`.

- **Product**: a listed item stored as a `Product` row with a name, slug, description, price, images, stock and sku, which `listProducts` returns to the products page only when `isActive` is true and `deletedAt` is null.
- **Category**: a named group stored as a `Category` row that every product belongs to exactly one of; the products page passes the chosen category's slug to `listProducts` as a filter.
- **Seller**: the `User` recorded in `Product.sellerId` who owns a product, and who needs the `SELLER` or `ADMIN` role to create one (checked by `requireProductSeller`).
- **Price**: the product's price, stored as `Product.price` with `Decimal(10, 2)` precision and shown on product cards as a dollar amount with two decimal places (formatted by `formatDecimalPrice`).
