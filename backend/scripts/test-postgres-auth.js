const { Client } = require('pg');

async function testPostgresAuth() {
  console.log('🔍 Testing PostgreSQL Authentication...\n');

  // Common PostgreSQL passwords to try
  const passwords = [
    '', // No password
    'postgres',
    'password', 
    'admin',
    'root',
    '123456',
    'postgresql'
  ];

  for (const password of passwords) {
    try {
      console.log(`🔄 Trying password: "${password || 'empty'}"`);
      
      const client = new Client({
        host: 'localhost',
        port: 5432,
        database: 'postgres',
        user: 'postgres',
        password: password
      });

      await client.connect();
      console.log(`✅ SUCCESS! Password is: "${password || 'empty'}"`);
      
      // Test a simple query
      const result = await client.query('SELECT version()');
      console.log(`📊 PostgreSQL version: ${result.rows[0].version.split(' ')[0]}`);
      
      await client.end();
      
      console.log('\n🎉 Authentication successful!');
      console.log(`\n📝 Update your .env file with:`);
      console.log(`DATABASE_URL="postgresql://postgres:${password}@localhost:5432/postgres"`);
      
      return password;
      
    } catch (error) {
      console.log(`❌ Failed: ${error.message}`);
    }
  }

  console.log('\n❌ Could not authenticate with any common password');
  console.log('\n💡 Please check:');
  console.log('1. PostgreSQL installation documentation');
  console.log('2. Check pg_hba.conf file for authentication method');
  console.log('3. Try resetting PostgreSQL password');
  console.log('4. Use pgAdmin to check connection settings');
}

testPostgresAuth();





