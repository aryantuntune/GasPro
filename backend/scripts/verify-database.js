const { PrismaClient } = require('../src/generated/prisma');

const prisma = new PrismaClient();

async function verifyDatabase() {
  try {
    console.log('🔍 Verifying Database Setup...\n');

    // Test connection
    await prisma.$connect();
    console.log('✅ Database connection successful\n');

    // Count users
    const userCount = await prisma.sctk_MAST_Users.count();
    console.log(`📊 Users: ${userCount}`);

    // Count consumers
    const consumerCount = await prisma.app_MAST_Consumers.count();
    console.log(`📊 Consumers: ${consumerCount}`);

    // Count areas
    const areaCount = await prisma.app_MAST_Areas.count();
    console.log(`📊 Areas: ${areaCount}`);

    // Count vehicles
    const vehicleCount = await prisma.app_MAST_Vehicles.count();
    console.log(`📊 Vehicles: ${vehicleCount}`);

    // List tables
    const tables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `;
    
    console.log(`\n📋 Total tables in database: ${tables.length}`);
    console.log('\nTables:');
    tables.forEach(t => console.log(`  - ${t.table_name}`));

    console.log('\n🎉 Database is working perfectly!');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

verifyDatabase();




