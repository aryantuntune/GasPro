const { Client } = require('pg');

async function testConnection() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://tally_user:tally_password@localhost:5432/tally_clone_db'
  });
  
  try {
    await client.connect();
    console.log('✅ PostgreSQL connection successful!');
    
    // Test basic query
    const result = await client.query('SELECT version()');
    console.log('📊 PostgreSQL version:', result.rows[0].version);
    
    await client.end();
  } catch (error) {
    console.error('❌ PostgreSQL connection failed:', error.message);
    console.log('💡 Make sure PostgreSQL is running and DATABASE_URL is set correctly');
  }
}

testConnection();



