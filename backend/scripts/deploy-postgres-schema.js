const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function deploySchema() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    console.log('🔄 Connecting to PostgreSQL...');
    await client.connect();
    console.log('✅ Connected successfully!\n');

    // Read the PostgreSQL schema file
    const schemaPath = path.join(__dirname, '../../database-script-postgres.sql');
    console.log(`📖 Reading schema from: ${schemaPath}`);
    
    if (!fs.existsSync(schemaPath)) {
      console.error('❌ Schema file not found!');
      console.log('Looking for: database-script-postgres.sql');
      process.exit(1);
    }

    const schema = fs.readFileSync(schemaPath, 'utf8');
    console.log(`✅ Schema file loaded (${(schema.length / 1024).toFixed(2)} KB)\n`);

    console.log('🚀 Executing schema...');
    console.log('This may take a minute...\n');

    await client.query(schema);

    console.log('✅ Schema deployed successfully!\n');
    console.log('📊 Checking tables...');

    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    console.log(`\n✅ Found ${result.rows.length} tables:`);
    result.rows.slice(0, 10).forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    
    if (result.rows.length > 10) {
      console.log(`  ... and ${result.rows.length - 10} more`);
    }

    console.log('\n🎉 Database schema deployed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Run: npx prisma db pull (to generate Prisma schema)');
    console.log('2. Run: npx prisma generate (to generate Prisma Client)');
    console.log('3. Restart your server: npm run dev');

  } catch (error) {
    console.error('❌ Error deploying schema:', error.message);
    console.error('\nFull error:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

deploySchema();





