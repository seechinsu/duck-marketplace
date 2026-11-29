import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5_000,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting database seed...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@duck.com' },
    update: {},
    create: {
      email: 'admin@duck.com',
      name: 'Admin User',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  // Create seller user
  const sellerPassword = await bcrypt.hash('seller123', 12);
  const seller = await prisma.user.upsert({
    where: { email: 'seller@duck.com' },
    update: {},
    create: {
      email: 'seller@duck.com',
      name: 'Sample Seller',
      password: sellerPassword,
      role: 'SELLER',
    },
  });

  // Create regular user
  const userPassword = await bcrypt.hash('user123', 12);
  const user = await prisma.user.upsert({
    where: { email: 'user@duck.com' },
    update: {},
    create: {
      email: 'user@duck.com',
      name: 'Sample User',
      password: userPassword,
      role: 'USER',
    },
  });

  // Create categories
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: 'electronics' },
      update: {},
      create: {
        name: 'Electronics',
        description: 'Latest electronic gadgets and devices',
        slug: 'electronics',
        image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400',
      },
    }),
    prisma.category.upsert({
      where: { slug: 'clothing' },
      update: {},
      create: {
        name: 'Clothing',
        description: 'Fashion and apparel for all ages',
        slug: 'clothing',
        image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400',
      },
    }),
    prisma.category.upsert({
      where: { slug: 'home-garden' },
      update: {},
      create: {
        name: 'Home & Garden',
        description: 'Everything for your home and garden',
        slug: 'home-garden',
        image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400',
      },
    }),
    prisma.category.upsert({
      where: { slug: 'books' },
      update: {},
      create: {
        name: 'Books',
        description: 'Books for all interests and ages',
        slug: 'books',
        image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400',
      },
    }),
  ]);

  // Create sample products
  const products = await Promise.all([
    prisma.product.upsert({
      where: { sku: 'LAPTOP-001' },
      update: {},
      create: {
        name: 'Premium Laptop',
        description: 'High-performance laptop with latest specifications',
        price: 1299.99,
        stock: 10,
        sku: 'LAPTOP-001',
        slug: 'premium-laptop',
        images: [
          'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400',
          'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400',
        ],
        sellerId: seller.id,
        categoryId: categories[0].id, // Electronics
      },
    }),
    prisma.product.upsert({
      where: { sku: 'TSHIRT-001' },
      update: {},
      create: {
        name: 'Cotton T-Shirt',
        description: 'Comfortable cotton t-shirt in various colors',
        price: 24.99,
        stock: 50,
        sku: 'TSHIRT-001',
        slug: 'cotton-tshirt',
        images: [
          'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400',
          'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=400',
        ],
        sellerId: seller.id,
        categoryId: categories[1].id, // Clothing
      },
    }),
    prisma.product.upsert({
      where: { sku: 'PLANT-001' },
      update: {},
      create: {
        name: 'Indoor Plant',
        description: 'Beautiful indoor plant perfect for home decoration',
        price: 39.99,
        stock: 25,
        sku: 'PLANT-001',
        slug: 'indoor-plant',
        images: [
          'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=400',
          'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=400',
        ],
        sellerId: seller.id,
        categoryId: categories[2].id, // Home & Garden
      },
    }),
    prisma.product.upsert({
      where: { sku: 'BOOK-001' },
      update: {},
      create: {
        name: 'Best Seller Novel',
        description: 'Award-winning novel that will keep you engaged',
        price: 19.99,
        stock: 100,
        sku: 'BOOK-001',
        slug: 'best-seller-novel',
        images: [
          'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400',
          'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400',
        ],
        sellerId: seller.id,
        categoryId: categories[3].id, // Books
      },
    }),
  ]);

  // Create sample addresses
  await prisma.address.upsert({
    where: { id: 'sample-address-1' },
    update: {},
    create: {
      id: 'sample-address-1',
      street: '123 Main Street',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'USA',
      isDefault: true,
      userId: user.id,
    },
  });

  console.log('✅ Database seeded successfully!');
  console.log(`👤 Created users: ${admin.name}, ${seller.name}, ${user.name}`);
  console.log(`📂 Created ${categories.length} categories`);
  console.log(`🛍️ Created ${products.length} products`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
