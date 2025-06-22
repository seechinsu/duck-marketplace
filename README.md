# 🦆 Duck Marketplace

A modern ecommerce marketplace built with Next.js, TypeScript, PostgreSQL, and Prisma ORM.

## 🚀 Features

- **Modern Tech Stack**: Next.js 14 with App Router, TypeScript, and Tailwind CSS
- **Database**: PostgreSQL with Prisma ORM for type-safe database operations
- **Authentication**: Clerk authentication system with social login support
- **User Roles**: Admin, Seller, and User roles with different permissions
- **Product Management**: Full CRUD operations for products with categories
- **Shopping Cart**: Add/remove items and manage quantities
- **Reviews & Ratings**: Product review system with star ratings
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **Docker Support**: Complete Docker setup for easy deployment
- **UI Components**: Shadcn UI components for consistent design
- **GraphQL API**: GraphQL Yoga server for flexible data queries
- **Email Integration**: SendGrid for transactional emails
- **File Storage**: AWS S3 integration for product images
- **Testing**: Jest setup for unit and integration testing

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, Heroicons, Lucide React
- **Backend**: Next.js API Routes, Prisma ORM, GraphQL Yoga
- **Database**: PostgreSQL 15
- **Authentication**: Clerk with social login and multi-factor authentication
- **Deployment**: Docker & Docker Compose
- **Form Handling**: React Hook Form with Zod validation
- **Package Manager**: pnpm for fast, disk-efficient dependency management
- **UI Library**: Shadcn UI with Radix UI primitives
- **Email**: SendGrid for transactional emails
- **File Storage**: AWS S3 for image uploads
- **Testing**: Jest with TypeScript support
- **Code Quality**: ESLint (Airbnb config), Prettier

## 📋 Prerequisites

- Node.js 18+ 
- pnpm (install with `npm install -g pnpm`)
- Docker and Docker Compose
- Git
- Clerk account (for authentication)
- SendGrid account (for emails)
- AWS S3 bucket (for file storage)

## 🚀 Quick Start

### Option 1: Using Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd duck-marketplace
   ```

2. **Set up environment variables**
   ```bash
   cp env.example .env.local
   # Edit .env.local with your configuration
   ```

3. **Start the application with Docker**
   ```bash
   docker-compose up --build -d
   ```

4. **Run database migrations and seed data**
   ```bash
   # Generate Prisma client
   docker-compose exec app pnpm prisma generate
   
   # Push database schema
   docker-compose exec app pnpm prisma db push
   
   # Seed the database
   docker-compose exec app pnpm run db:seed
   ```

5. **Access the application**
   - Main app: http://localhost:3000
   - Prisma Studio: http://localhost:5555 (optional)

### Option 2: Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd duck-marketplace
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env.local
   # Edit .env.local with your configuration
   ```

4. **Start PostgreSQL database**
   ```bash
   docker-compose up postgres -d
   ```

5. **Set up the database**
   ```bash
   pnpm run db:generate
   pnpm run db:push
   pnpm run db:seed
   ```

6. **Start the development server**
   ```bash
   pnpm run dev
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
   NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL="/"
   NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL="/"
   ```

3. **Customize Authentication**
   - Configure social providers (Google, GitHub, etc.) in your Clerk dashboard
   - Customize the appearance of sign-in/sign-up pages
   - Set up email templates and verification

## 🎨 Shadcn UI Components

This project uses Shadcn UI for consistent, accessible components. The following components are already set up:

- **Button**: Various button styles and sizes
- **Card**: Content containers with header, content, and footer
- **Input**: Form input fields with proper styling

### Adding More Components

To add more Shadcn UI components:

```bash
# Add a single component
pnpm dlx shadcn@latest add <component-name>

# Add multiple components
pnpm dlx shadcn@latest add button card input dialog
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

The application includes the following main entities:

- **Users**: Authentication and user management (handled by Clerk)
- **Categories**: Product categorization
- **Products**: Product listings with images and details
- **Orders**: Order management and tracking
- **Reviews**: Product reviews and ratings
- **Addresses**: User shipping addresses
- **Wishlist**: User wishlist functionality

### Database Models

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  password  String
  role      Role     @default(USER)
  avatar    String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  products    Product[]
  orders      Order[]
  reviews     Review[]
  addresses   Address[]
  wishlist    WishlistItem[]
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
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  sellerId   String
  seller     User       @relation(fields: [sellerId], references: [id], onDelete: Cascade)
  categoryId String
  category   Category   @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  orderItems OrderItem[]
  reviews    Review[]
  wishlist   WishlistItem[]
}
```

## 👥 User Roles

### Admin
- Full access to all features
- User management
- Category management
- Order oversight

### Seller
- Create and manage products
- View and manage orders
- Access to seller dashboard

### User
- Browse and purchase products
- Leave reviews
- Manage profile and addresses

## 🔐 Authentication Features

With Clerk, you get:

- **Social Login**: Google, GitHub, Facebook, and more
- **Email/Password**: Traditional email and password authentication
- **Multi-Factor Authentication**: Enhanced security with 2FA
- **User Management**: Built-in user profiles and management
- **Session Management**: Secure session handling
- **Password Reset**: Automated password reset flows
- **Email Verification**: Email verification for new accounts

## 🛍️ Sample Data

The seed script creates:
- 4 product categories (Electronics, Clothing, Home & Garden, Books)
- 4 sample products with images
- Sample addresses

## 📁 Project Structure

```
duck-marketplace/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── api/            # API routes
│   │   │   ├── auth/       # Authentication endpoints
│   │   │   ├── graphql/    # GraphQL API
│   │   │   ├── products/   # Product management
│   │   │   └── protected/  # Protected routes
│   │   ├── dashboard/      # Protected dashboard
│   │   ├── products/       # Product pages
│   │   ├── sign-in/        # Clerk sign-in page
│   │   ├── sign-up/        # Clerk sign-up page
│   │   ├── user-profile/   # User profile management
│   │   ├── globals.css     # Global styles
│   │   ├── layout.tsx      # Root layout with Clerk provider
│   │   └── page.tsx        # Homepage
│   ├── components/         # Reusable components
│   │   ├── ui/            # Shadcn UI components
│   │   ├── AuthStatus.tsx # Authentication status
│   │   ├── ProductCard.tsx # Product display component
│   │   └── StyleTest.tsx  # Styling test component
│   ├── graphql/           # GraphQL schema and resolvers
│   ├── lib/               # Utility functions
│   │   ├── clerk.ts       # Clerk configuration
│   │   ├── db.ts          # Database utilities
│   │   ├── s3.ts          # AWS S3 utilities
│   │   ├── sendgrid.ts    # SendGrid email utilities
│   │   └── utils.ts       # General utilities
│   ├── middleware.ts      # Next.js middleware
│   └── types/             # TypeScript type definitions
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts           # Database seed script
├── docker-compose.yml    # Docker services
├── Dockerfile           # Application container
├── jest.config.js       # Jest configuration
├── eslint.config.js     # ESLint configuration
├── tailwind.config.ts   # Tailwind CSS configuration
├── components.json      # Shadcn UI configuration
└── package.json         # Dependencies and scripts
```

## 🚀 Available Scripts

- `pnpm run dev` - Start development server
- `pnpm run build` - Build for production
- `pnpm run start` - Start production server
- `pnpm run lint` - Run ESLint
- `pnpm run format` - Format code with Prettier
- `pnpm run test` - Run Jest tests
- `pnpm run test:watch` - Run tests in watch mode
- `pnpm run db:generate` - Generate Prisma client
- `pnpm run db:push` - Push schema to database
- `pnpm run db:migrate` - Run database migrations
- `pnpm run db:studio` - Open Prisma Studio
- `pnpm run db:seed` - Seed database with sample data

## 🐳 Docker Commands

- `docker-compose up --build -d` - Build and start all services
- `docker-compose down` - Stop all services
- `docker-compose logs -f app` - View application logs
- `docker-compose exec app pnpm run db:seed` - Seed database
- `docker-compose exec app pnpm prisma generate` - Generate Prisma client
- `docker-compose exec app pnpm prisma db push` - Push database schema

## 🔧 Environment Variables

Create a `.env.local` file with the following variables:

```env
# Database
DATABASE_URL="postgresql://duck_user:duck_password@localhost:5432/duck_marketplace?connect_timeout=300"

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_your-clerk-publishable-key"
CLERK_SECRET_KEY="sk_test_your-clerk-secret-key"
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL="/"
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL="/"

# Next.js
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-nextauth-secret-key"

# Application
NODE_ENV="development"

# SendGrid
SENDGRID_API_KEY="your-sendgrid-api-key"
SENDGRID_FROM_EMAIL="noreply@duck.com"

# AWS S3
AWS_ACCESS_KEY_ID="your-aws-access-key-id"
AWS_SECRET_ACCESS_KEY="your-aws-secret-access-key"
AWS_REGION="us-east-1"
AWS_S3_BUCKET="your-s3-bucket-name"
```

### Docker Environment Variables

**Important:** When using Docker, the `.env.local` file is read by Docker Compose on your host machine, not copied into the container. Docker Compose passes the environment variables to the containers via the `environment:` section in `docker-compose.yml`.

The `.dockerignore` file excludes `.env.local` from being copied into the Docker image for security reasons. All environment variables are injected at runtime by Docker Compose.

## 🚀 Deployment

### Production Deployment

1. **Update environment variables** for production
2. **Set up Clerk production keys** in your Clerk dashboard
3. **Configure SendGrid** for production emails
4. **Set up AWS S3** for file storage
5. **Build and deploy with Docker**:
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

### Vercel Deployment

1. **Connect your repository** to Vercel
2. **Set environment variables** in Vercel dashboard
3. **Configure Clerk** for production
4. **Set up SendGrid and AWS S3** for production
5. **Deploy** - Vercel will automatically build and deploy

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
- Configure your SendGrid API key in `.env.local` as `SENDGRID_API_KEY`

### AWS S3
- File uploads via [@aws-sdk/client-s3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/clients/client-s3/)
- Configure your AWS credentials and bucket in `.env.local`

### ShadCN UI
- Modern, accessible React UI components from [shadcn/ui](https://ui.shadcn.com/)
- Use and customize components in your app

### Jest
- Unit and integration testing with [Jest](https://jestjs.io/)
- Run tests with `pnpm test` or `pnpm run test:watch`

### ESLint (Airbnb Style) & Prettier
- Code linting with [ESLint](https://eslint.org/) using [Airbnb style guide](https://github.com/airbnb/javascript)
- Code formatting with [Prettier](https://prettier.io/)
- Run `pnpm run lint` for linting and `pnpm run format` for formatting

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Run linting and formatting: `pnpm run lint && pnpm run format`
6. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

If you encounter any issues:

1. Check the [Issues](../../issues) page
2. Create a new issue with detailed information
3. Include your environment details and error logs

## 🔮 Roadmap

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