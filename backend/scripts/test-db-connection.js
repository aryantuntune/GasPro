const { Client } = require('pg');

async function testConnection() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'postgres'
  });

  try {
    console.log('🔄 Testing PostgreSQL connection...');
    await client.connect();
    console.log('✅ Connected to PostgreSQL successfully!');
    
    const result = await client.query('SELECT version()');
    console.log('📊 Database version:', result.rows[0].version);
    
    const userResult = await client.query('SELECT current_user, current_database()');
    console.log('👤 Current user:', userResult.rows[0].current_user);
    console.log('🗄️ Current database:', userResult.rows[0].current_database);
    
    console.log('🎉 Database connection test successful!');
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    console.error('💡 Make sure PostgreSQL is running and accessible on localhost:5432');
  } finally {
    await client.end();
  }
}

testConnection();
