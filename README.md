# 🦆 Duck Marketplace

A modern ecommerce marketplace built with Next.js, TypeScript, PostgreSQL, and Prisma ORM.

## 🚀 Features

Implemented:

- **Modern Tech Stack**: Next.js 16 and React 19 with App Router, TypeScript, and Tailwind CSS 4
- **Database**: PostgreSQL with Prisma ORM for type-safe database operations
- **Authentication**: Clerk sign-in, sign-up, and user profile pages, plus a protected `/dashboard` route
- **Product Catalog**: Server-rendered product listing at `/products` and a read-only product API (`GET /api/products`)
- **UI Components**: Shadcn UI primitives (button, card, input) for consistent design
- **GraphQL API**: GraphQL Yoga endpoint at `/api/graphql`, currently exposing a single `hello` query
- **Responsive Design**: Mobile-first design with Tailwind CSS 4
- **Docker Support**: Docker Compose setup for the app and PostgreSQL
- **Integration Helpers**: SendGrid email and AWS S3 helpers in `src/lib` (no callers yet)

Planned, not built yet:

- **Product Management**: No create, update, or delete for products. `POST /api/products` is a placeholder that does not authenticate the seller and fails on a hard-coded seller ID.
- **Shopping Cart and Checkout**: No cart, payment, or order flow exists.
- **Reviews & Ratings**: The `Review` model exists, but there is no review API or review UI.
- **Role Permissions**: `USER`, `SELLER`, and `ADMIN` are stored on the user row, but nothing enforces them.

## 🛠️ Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Lucide React
- **Backend**: Next.js API Routes, Prisma ORM, GraphQL Yoga
- **Database**: PostgreSQL 15
- **Authentication**: Clerk with social login and multi-factor authentication
- **Deployment**: Docker image; the production target is AWS ECS (see `docs/modernization-audit.md`)
- **Validation**: Zod 4 (environment variables in `src/env.ts`); React Hook Form is installed but unused
- **Package Manager and Next.js Runtime**: Bun
- **UI Library**: Shadcn UI with Radix UI primitives
- **Email**: SendGrid for transactional emails
- **File Storage**: AWS S3 for image uploads
- **Code Quality**: ESLint 10 (eslint-config-next + typescript + Prettier compat), Prettier

## 📋 Prerequisites

- Bun 1.4.5 (https://bun.sh)
- Node.js 26 (tooling and fallback runtime)
- Docker and Docker Compose v2 (`docker compose`)
- Git
- Clerk account (for authentication)
- SendGrid account (optional until email sending has callers)
- AWS S3 bucket (optional until file uploads have callers)

## 🚀 Quick Start

### Option 1: Using Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd duck-marketplace
   ```

2. **Set up environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your configuration, including your Clerk keys
   ```

3. **Start the application with Docker**
   ```bash
   docker compose up --build -d
   ```

   `docker compose up` builds the development image (Bun 1.4.5 on `node:26.13.1-slim`, running `bun run dev`), waits until PostgreSQL reports healthy, and then runs the one-off `migrate` service, which applies the committed migrations with `bunx prisma migrate deploy`. The `app` service starts only after that migration run has completed successfully. Prisma client generation happens during the image build, so there is no manual generate step.

   The containers have no source bind mounts: the image holds a build-time copy of the source, `prisma/schema.prisma`, `prisma/migrations` and the generated client. After pulling or writing new migrations, editing the schema, or changing any other source on the host, run `docker compose up --build -d` again. It rebuilds the image (regenerating the client), re-runs `migrate` with the new migrations and recreates `app`.

   Follow the startup with `docker compose logs -f app` (and `docker compose logs migrate` for the migration run).

4. **Seed the database (optional)**
   ```bash
   docker compose exec app bun run db:seed
   ```

5. **Access the application**
   - Main app: http://localhost:3000

### Option 2: Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd duck-marketplace
   ```

2. **Install dependencies**
   ```bash
   bun install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env.local
   # Edit .env.local with your configuration
   ```

4. **Start PostgreSQL database**
   ```bash
   docker compose up -d postgres
   ```

5. **Set up the database**
   ```bash
   bun run db:generate
   bun run db:migrate
   bun run db:seed
   ```

   Prisma 7 generates the client into `src/generated/prisma` (gitignored), so run `db:generate` after every install and schema change. The seed is configured in `prisma.config.ts`, and `db:migrate` does not seed or generate automatically.

   `db:migrate` applies the committed baseline migration `0_init`. Databases previously created with `db push` must be baselined once with `bunx --bun prisma migrate resolve --applied 0_init`.

6. **Start the development server on Bun**
   ```bash
   bun run dev
   ```

7. **Access the application**
   - Main app: http://localhost:3000

## 🔐 Clerk Authentication Setup

This project uses Clerk for authentication. To set it up:

1. **Create a Clerk Application**
   - Go to [clerk.com](https://clerk.com) and create an account
   - Create a new application
   - Choose "Next.js" as your framework

2. **Configure Environment Variables**
   ```env
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_your-publishable-key"
   CLERK_SECRET_KEY="sk_test_your-secret-key"
   NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
   NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
   NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL="/"
   NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL="/"
   # Signs user.created / user.updated / user.deleted webhooks (see /api/webhooks/clerk)
   CLERK_WEBHOOK_SIGNING_SECRET="whsec_..."
   ```

3. **Customize Authentication**
   - Configure social providers (Google, GitHub, etc.) in your Clerk dashboard
   - Customize the appearance of sign-in/sign-up pages
   - Set up email templates and verification

For moving a database to Clerk identity (migration, webhook, roles), see [docs/clerk-cutover.md](docs/clerk-cutover.md).

## 🎨 Shadcn UI Components

This project uses Shadcn UI for consistent, accessible components. The following components are already set up:

- **Button**: Various button styles and sizes
- **Card**: Content containers with header, content, and footer
- **Input**: Form input fields with proper styling

### Adding More Components

To add more Shadcn UI components:

```bash
# Add a single component
bunx shadcn@latest add <component-name>

# Add multiple components
bunx shadcn@latest add button card input dialog
```

### Available Components

You can browse all available components at [ui.shadcn.com](https://ui.shadcn.com/components).

### Using Components

```tsx
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export default function MyComponent() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>My Card</CardTitle>
      </CardHeader>
      <CardContent>
        <Input placeholder="Enter text..." />
        <Button>Click me</Button>
      </CardContent>
    </Card>
  )
}
```

## 📊 Database Schema

`prisma/schema.prisma` defines eight models:

- **User**: Application user records with a `Role` (`USER`, `SELLER`, `ADMIN`). Authentication is handled by Clerk, and user rows are not linked to Clerk accounts yet (there is no `clerkId` column), so `User.password` belongs to the earlier auth model.
- **Category**: Product categorization
- **Product**: Product listings with images, stock, and soft delete via `deletedAt`
- **Order** / **OrderItem**: Orders and their line items, which snapshot the product name and price
- **Review**: Product reviews and ratings, one per user per product
- **Address**: User shipping addresses
- **WishlistItem**: User wishlist entries

Only the product catalog is reachable today; orders, reviews, and wishlist items have no application code yet. Tables are mapped to plural names with `@@map`, and deleting a referenced user, product, or category is restricted so order history is not erased.

### Database Models

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  password  String
  role      Role     @default(USER)
  avatar    String?
  deletedAt DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  products    Product[]
  orders      Order[]
  reviews     Review[]
  addresses   Address[]
  wishlist    WishlistItem[]

  @@map("users")
}

model Product {
  id          String   @id @default(cuid())
  name        String
  description String
  price       Decimal  @db.Decimal(10, 2)
  images      String[]
  stock       Int      @default(0)
  sku         String   @unique
  slug        String   @unique
  isActive    Boolean  @default(true)
  deletedAt   DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  sellerId   String
  seller     User       @relation(fields: [sellerId], references: [id], onDelete: Restrict)
  categoryId String
  category   Category   @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  orderItems OrderItem[]
  reviews    Review[]
  wishlist   WishlistItem[]

  @@index([categoryId])
  @@index([sellerId])
  @@index([isActive, createdAt])
  @@map("products")
}
```

## 👥 User Roles

The schema defines three roles:

- **Admin**: intended to manage users, categories, and orders
- **Seller**: intended to create and manage products and orders
- **User**: intended to browse and buy products, leave reviews, and manage addresses

The intended permissions are listed here for planning only. No code enforces a role yet: there is no admin area, no seller dashboard, and no role check in the API. Role enforcement, including mapping Clerk users to database users, is planned in steps S9 and S11 of `docs/modernization-audit.md`.

## 🔐 Authentication Features

Clerk handles identity. Sign-in, sign-up, and `/user-profile` are Clerk pages, and `/dashboard` redirects unauthenticated visitors to `/sign-in`. With Clerk, you get:

- **Social Login**: Google, GitHub, Facebook, and more
- **Email/Password**: Traditional email and password authentication
- **Multi-Factor Authentication**: Enhanced security with 2FA
- **User Management**: Built-in user profiles and management
- **Session Management**: Secure session handling
- **Password Reset**: Automated password reset flows
- **Email Verification**: Email verification for new accounts

## 🛍️ Sample Data

`bun run db:seed` creates development sample data:
- 3 users (one per role: admin, seller, user)
- 4 product categories (Electronics, Clothing, Home & Garden, Books)
- 4 sample products with images
- 1 sample address

The seeded user rows are not connected to Clerk accounts, and the seed passwords are placeholders for the pre-Clerk auth model.

## 📁 Project Structure

```
duck-marketplace/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── api/            # API routes
│   │   │   ├── graphql/    # GraphQL API (hello query)
│   │   │   ├── products/   # Product listing API (GET; POST is a placeholder)
│   │   │   └── protected/  # Clerk-gated example route
│   │   ├── dashboard/      # Protected dashboard
│   │   ├── products/       # Product listing page
│   │   ├── sign-in/        # Clerk sign-in page
│   │   ├── sign-up/        # Clerk sign-up page
│   │   ├── user-profile/   # Clerk user profile page
│   │   ├── globals.css     # Global styles
│   │   ├── layout.tsx      # Root layout with Clerk provider
│   │   └── page.tsx        # Homepage
│   ├── components/         # Reusable components
│   │   ├── ui/            # Shadcn UI components
│   │   ├── AuthStatus.tsx # Authentication status
│   │   └── ProductCard.tsx # Product card (currently unused)
│   ├── graphql/           # GraphQL schema (hello query only)
│   ├── lib/               # Utility functions
│   │   ├── db.ts          # Prisma client singleton
│   │   ├── s3.ts          # AWS S3 utilities
│   │   ├── sendgrid.ts    # SendGrid email utilities
│   │   ├── slugify.ts     # Slug helper
│   │   └── utils.ts       # General utilities
│   ├── env.ts             # Zod-validated environment variables
│   ├── proxy.ts           # Next.js proxy (Clerk middleware)
│   └── types/             # Hand-written TypeScript types
├── prisma/
│   ├── schema.prisma      # Database schema
│   ├── migrations/        # Committed migrations (baseline 0_init)
│   └── seed.ts           # Database seed script
├── prisma.config.ts      # Prisma CLI config (schema, migrations, seed, DATABASE_URL)
├── docker-compose.yml    # Docker services
├── Dockerfile           # Development application image
├── Dockerfile.prod      # ECS images (Bun, Node fallback, one-off migrations)
├── eslint.config.mjs    # ESLint flat configuration
├── prettier.config.mjs  # Prettier configuration
├── vitest.config.mts    # Vitest configuration
├── vitest.setup.ts      # Shared test setup
├── components.json      # Shadcn UI configuration
└── package.json         # Dependencies and scripts
```

## 🚀 Available Scripts

- `bun run dev` - Start the development server (`bun --bun next dev`)
- `bun run build` - Build for production (`bun --bun next build`)
- `bun run start` - Serve the production build (`bun --bun next start`)
- `bun run check:bun-runtime` - Check that `db:generate`, `build`, `start` and `dev` run on Bun, not Node (Linux; needs the build env)
- `bun run lint` - Run ESLint
- `bun run lint:fix` - Run ESLint with auto-fix
- `bun run typecheck` - Generate Next route types and type-check with tsc
- `bun run test` - Run unit tests once (Vitest on Bun)
- `bun run test:watch` - Run Vitest in watch mode
- `bun run format` - Format code with Prettier
- `bun run format:check` - Check formatting with Prettier
- `bun run db:generate` - Generate Prisma client
- `bun run db:push` - Push schema to database
- `bun run db:migrate` - Run database migrations (dev)
- `bun run db:migrate:deploy` - Apply committed migrations
- `bun run db:studio` - Open Prisma Studio
- `bun run db:seed` - Seed database with sample data (runs via Bun)

The Prisma CLI scripts use `bunx --bun prisma`. See the [Bun pilot](docs/bun-pilot.md) for runtime smoke checks, remaining live checks, and the Node rollback procedure.

## 🧪 Running tests

```bash
bun run test
```

That is the command CI runs in `.github/workflows/pr-checks.yml`. The script is `bun --bun vitest run`, so Vitest runs on the Bun runtime; use `bun run test:watch` for watch mode. Tests live beside the code as `src/**/*.test.{ts,tsx}`, with config in `vitest.config.mts` and shared setup in `vitest.setup.ts`.

## 🐳 Docker Commands

Compose runs the **development** stack. For production images and ECS task settings, see [Deploy to ECS](docs/deploy-ecs.md).

```bash
# Build the image, apply pending migrations, start the dev server on :3000
docker compose up --build -d

# Stop the services, keeping the PostgreSQL volume
docker compose down

# Follow the app logs, or the one-off migration run
docker compose logs -f app
docker compose logs migrate

# After new migrations, a schema edit or any other source change on the host:
# rebuild the image (regenerates the Prisma client), re-run `migrate`, recreate `app`
docker compose up --build -d

# Re-run `migrate deploy` by hand. It uses the migrations baked into the image,
# so rebuild first (as above) to pick up new ones.
docker compose run --rm migrate

# Seed sample data (never automatic)
docker compose exec app bun run db:seed
```

The services have no source bind mounts, so `docker compose exec app bun run db:generate` would only regenerate the client from the schema already baked into the running container. Rebuild and recreate with `docker compose up --build -d` instead.

### Resetting the database

```bash
# Drop the PostgreSQL volume, rebuild, and re-apply every migration from scratch
docker compose down -v
docker compose up --build -d

# Or reset the schema in place, keeping the container and volume
docker compose exec app bunx --bun prisma migrate reset --force

# Either way, seed again if you want sample data
docker compose exec app bun run db:seed
```

Both reset commands destroy all data. `migrate reset` drops the schema and re-applies the migrations baked into the running `app` image, so run `docker compose up --build -d` first if `prisma/migrations` changed on the host. Prisma 7 no longer seeds after `migrate reset`, and `migrate deploy` (which `up` runs) never seeds, so run the seed as a separate step. Neither reset runs automatically: the `migrate` service only ever runs `bunx prisma migrate deploy`, never `migrate reset` or `db push`.

## 🔧 Environment Variables

Copy `env.example` to `.env` for Docker Compose or `.env.local` when running the app directly on your host. The app validates these variables in `src/env.ts`:

```env
# --- Required ---
DATABASE_URL="postgresql://duck_user:duck_password@localhost:5432/duck_marketplace?connect_timeout=300"
CLERK_SECRET_KEY="sk_test_your-clerk-secret-key"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_your-clerk-publishable-key"

# --- Optional ---
# development | test | production (default: development)
NODE_ENV="development"

# Clerk routing
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL="/"
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL="/"

# Clerk webhook (optional): POST /api/webhooks/clerk for user.created, user.updated, user.deleted
CLERK_WEBHOOK_SIGNING_SECRET=""

# SendGrid (sendEmail throws if the key or sender is missing)
SENDGRID_API_KEY="your-sendgrid-api-key"
SENDGRID_FROM_EMAIL="noreply@duck.com"

# AWS S3 (region defaults to us-east-1).
# On ECS leave AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY unset: the task role is used.
AWS_REGION="us-east-1"
AWS_S3_BUCKET="your-s3-bucket-name"
AWS_ACCESS_KEY_ID="your-aws-access-key-id"
AWS_SECRET_ACCESS_KEY="your-aws-secret-access-key"
```

### Docker Environment Variables

From the repository root, Docker Compose reads `.env` by default to substitute variables in `docker-compose.yml`. It does not auto-load `.env.local`. To use an existing `.env.local` instead, pass it explicitly:

```bash
docker compose --env-file .env.local up --build -d
```

Use `--env-file .env.local` before the subcommand on subsequent Compose commands as well.

Both files are excluded from the Docker build context by `.dockerignore` (`env.example` is not). Compose passes every variable the app validates in `src/env.ts`, under the same names as `env.example`, to the `app` container at runtime and also supplies `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` as a build argument. The list lives in the `environment:` block of the `app` service in `docker-compose.yml`. Empty values are treated as unset, so optional variables such as `CLERK_WEBHOOK_SIGNING_SECRET` can stay blank. The one-off `migrate` service only needs `DATABASE_URL`. That URL points at the `postgres` service rather than `localhost`.

For Compose only, `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD` can be set in the same env file (defaults: `duck_marketplace`, `duck_user`, `duck_password`). Compose uses them to build the container database URL; use URL-safe values. The host port is bound to `127.0.0.1:5432`. Changing these variables does not change credentials or the database in an existing PostgreSQL volume.

## 🚀 Deployment

Use `Dockerfile.prod` to build an AWS ECS image for each environment. The `runner` target runs the Next.js standalone server on Bun; `node-runner` is the Node rollback. Both expose `/api/health` for liveness and `/api/health?ready=1` for DB readiness. See [Deploy to ECS](docs/deploy-ecs.md) for architecture selection, build-time public configuration, runtime secrets, health checks, and the one-off migration task.

## 🧩 Integrations & Tooling

### Clerk Authentication
- Modern authentication system with [Clerk](https://clerk.com/)
- Social login, MFA, and user management
- Customizable sign-in/sign-up pages

### GraphQL Yoga
- GraphQL API server powered by [graphql-yoga](https://the-guild.dev/graphql/yoga-server)
- Add your GraphQL schema and resolvers in `src/graphql`

### SendGrid
- Email sending via [@sendgrid/mail](https://github.com/sendgrid/sendgrid-nodejs)
- Configure `SENDGRID_API_KEY` in the [environment file for your setup](#-environment-variables)

### AWS S3
- File uploads via [@aws-sdk/client-s3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/clients/client-s3/)
- Configure your AWS credentials and bucket in the [environment file for your setup](#-environment-variables)

### ShadCN UI
- Modern, accessible React UI components from [shadcn/ui](https://ui.shadcn.com/)
- Use and customize components in your app

### ESLint & Prettier
- Code linting with [ESLint](https://eslint.org/) 10 (flat config) using `eslint-config-next` (core-web-vitals + typescript) and `eslint-config-prettier`
- Code formatting with [Prettier](https://prettier.io/)
- Run `bun run lint` for linting and `bun run format` for formatting

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Run linting and formatting: `bun run lint && bun run format`
6. Submit a pull request

## 📝 License

This repository has no `LICENSE` file, so no license is granted yet. Add one before distributing or reusing the code.

## 🆘 Support

If you encounter any issues:

1. Check the [Issues](../../issues) page
2. Create a new issue with detailed information
3. Include your environment details and error logs

## 🔮 Roadmap

- [ ] Shopping cart, checkout, and order flow
- [ ] Seller product management (create/update/delete)
- [ ] Review and rating UI
- [ ] Clerk-to-database user sync and role enforcement
- [ ] Payment integration (Stripe/PayPal)
- [ ] Real-time notifications
- [ ] Advanced search and filtering
- [ ] Seller analytics dashboard
- [ ] Mobile app (React Native)
- [ ] Multi-language support
- [ ] Advanced inventory management
- [ ] Shipping integration
- [ ] Email notifications
- [ ] Social media integration
- [ ] Advanced GraphQL queries and mutations
- [ ] Real-time chat support
- [ ] Advanced product variants
- [ ] Bulk import/export functionality

---

Built with ❤️ using Next.js, TypeScript, Prisma, Clerk, and modern web technologies
