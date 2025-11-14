const { PrismaClient } = require('../src/generated/prisma');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createTestUser() {
  try {
    console.log('🔄 Creating test user...');

    // Check if user exists
    const existing = await prisma.sctk_MAST_Users.findFirst({
      where: { Email: 'admin@example.com' }
    });

    if (existing) {
      console.log('✅ Test user already exists!');
      console.log(`   Email: ${existing.Email}`);
      console.log(`   UserID: ${existing.UserID}`);
      return;
    }

    // Create test user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const user = await prisma.sctk_MAST_Users.create({
      data: {
        CompanyCode: 1,
        UserName: 'Admin User',
        Email: 'admin@example.com',
        Password: hashedPassword,
        IsActive: true
      }
    });

    console.log('✅ Test user created successfully!');
    console.log(`   Email: ${user.Email}`);
    console.log(`   Password: admin123`);
    console.log(`   UserID: ${user.UserID}`);

  } catch (error) {
    console.error('❌ Error creating test user:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();





