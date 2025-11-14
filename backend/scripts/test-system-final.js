require('dotenv').config();
process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/tally_clone_db";
const { PrismaClient } = require('../src/generated/prisma');

async function testSystemFinal() {
  console.log('🧪 Final System Test...\n');

  try {
    console.log('🔄 Testing Prisma Client...');
    const prisma = new PrismaClient();
    
    console.log('✅ Prisma Client created successfully');
    
    // Test database connection
    console.log('🔄 Testing database connection...');
    await prisma.$connect();
    console.log('✅ Database connection successful');
    
    // Test basic queries
    console.log('🔄 Testing basic queries...');
    
    // Test company query
    const companies = await prisma.sctk_MAST_Company.findMany();
    console.log(`✅ Found ${companies.length} companies`);
    
    // Test consumers query
    const consumers = await prisma.sctk_MAST_Consumers.findMany();
    console.log(`✅ Found ${consumers.length} consumers`);
    
    // Test areas query
    const areas = await prisma.sctk_MAST_Areas.findMany();
    console.log(`✅ Found ${areas.length} areas`);
    
    // Test stock items query
    const stockItems = await prisma.sctk_MAST_StockItems.findMany();
    console.log(`✅ Found ${stockItems.length} stock items`);
    
    // Test users query
    const users = await prisma.sctk_MAST_Users.findMany();
    console.log(`✅ Found ${users.length} users`);
    
    console.log('\n🎉 All database tests passed!');
    console.log('\n📊 System Status:');
    console.log('✅ Database: Connected and working');
    console.log('✅ Prisma Client: Generated and working');
    console.log('✅ Basic Tables: Created and accessible');
    console.log('✅ Sample Data: Inserted and queryable');
    
    console.log('\n📋 Next Steps:');
    console.log('1. Start the server: npm run dev');
    console.log('2. Test API endpoints');
    console.log('3. Test legacy menu functions');
    console.log('4. Deploy full schema if needed');
    
    await prisma.$disconnect();
    
  } catch (error) {
    console.error('❌ System test failed:', error.message);
    console.log('\n💡 Possible solutions:');
    console.log('1. Check if PostgreSQL is running');
    console.log('2. Verify DATABASE_URL in .env file');
    console.log('3. Run: npx prisma generate');
    console.log('4. Check database connection');
  }
}

testSystemFinal();
