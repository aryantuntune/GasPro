const { PrismaClient } = require('./src/generated/prisma');

const prisma = new PrismaClient();

async function checkTables() {
  try {
    console.log('Checking if APP_MAST_SVParameters table exists...');
    const count = await prisma.aPP_MAST_SVParameters.count();
    console.log('✅ Table exists! Count:', count);

    console.log('\nChecking if APP_TRANS_SubscriptionVouchers table exists...');
    const svCount = await prisma.aPP_TRANS_SubscriptionVouchers.count();
    console.log('✅ Table exists! Count:', svCount);

    console.log('\n✅ All SV tables exist in the database!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\nLikely cause: Tables do not exist in the database.');
    console.error('Solution: Run database migration to create the tables.');
  } finally {
    await prisma.$disconnect();
  }
}

checkTables();
