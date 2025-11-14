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

    // Read the basic schema file
    const schemaPath = path.join(__dirname, 'create-basic-schema-utf8.sql');
    console.log(`📖 Reading schema from: ${schemaPath}`);
    
    if (!fs.existsSync(schemaPath)) {
      console.error('❌ Schema file not found!');
      process.exit(1);
    }

    const schema = fs.readFileSync(schemaPath, 'utf8');
    console.log(`✅ Schema file loaded (${(schema.length / 1024).toFixed(2)} KB)\n`);

    // Split by semicolons and execute each statement
    const statements = schema
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`🚀 Executing ${statements.length} SQL statements...\n`);

    let successCount = 0;
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      try {
        await client.query(statement);
        successCount++;
        if ((i + 1) % 10 === 0) {
          console.log(`  ✓ Executed ${i + 1}/${statements.length} statements`);
        }
      } catch (error) {
        console.warn(`  ⚠️  Warning on statement ${i + 1}: ${error.message.substring(0, 80)}`);
        // Continue with other statements
      }
    }

    console.log(`\n✅ Executed ${successCount}/${statements.length} statements successfully\n`);

    console.log('📊 Checking tables...');
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    console.log(`\n✅ Found ${result.rows.length} tables:`);
    result.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });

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





