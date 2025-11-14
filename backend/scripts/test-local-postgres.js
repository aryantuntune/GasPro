const { Client } = require('pg');

async function testLocalPostgres() {
  console.log('🔍 Testing Local PostgreSQL Connection...\n');

  try {
    // Try connecting to default postgres database first
    console.log('🔄 Testing connection to postgres database...');
    const client = new Client({
      host: 'localhost',
      port: 5432,
      database: 'postgres',
      user: 'postgres',
      password: 'postgres'
    });

    await client.connect();
    console.log('✅ Connected to PostgreSQL successfully!');
    
    // Check if our database exists
    const dbCheck = await client.query("SELECT 1 FROM pg_database WHERE datname = 'tally_clone_db'");
    
    if (dbCheck.rows.length === 0) {
      console.log('🔄 Creating tally_clone_db database...');
      await client.query('CREATE DATABASE tally_clone_db');
      console.log('✅ Database created successfully');
    } else {
      console.log('✅ Database already exists');
    }

    await client.end();

    // Now test connection to our database
    console.log('\n🔄 Testing connection to tally_clone_db...');
    const dbClient = new Client({
      host: 'localhost',
      port: 5432,
      database: 'tally_clone_db',
      user: 'postgres',
      password: 'postgres'
    });

    await dbClient.connect();
    console.log('✅ Connected to tally_clone_db successfully!');
    
    // Test a simple query
    const result = await dbClient.query('SELECT version()');
    console.log(`📊 PostgreSQL version: ${result.rows[0].version.split(' ')[0]}`);
    
    await dbClient.end();

    console.log('\n🎉 Local PostgreSQL is working!');
    console.log('\n📋 Next steps:');
    console.log('1. Run: node scripts/deploy-schema-to-local.js');
    console.log('2. Run: npm run dev');
    console.log('3. Test: curl http://localhost:3000/health');
    
    return true;

  } catch (error) {
    console.error('❌ Local PostgreSQL connection failed:', error.message);
    
    if (error.message.includes('password authentication failed')) {
      console.log('\n💡 Authentication Issue:');
      console.log('The PostgreSQL password is not "postgres"');
      console.log('\n🔧 Quick fixes:');
      console.log('1. Check if you set a password during installation');
      console.log('2. Try using pgAdmin to check connection settings');
      console.log('3. Use cloud database instead (5 minutes)');
    }
    
    return false;
  }
}

testLocalPostgres();





