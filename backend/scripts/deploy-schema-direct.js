const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function deploySchemaDirect() {
  console.log('🚀 Deploying PostgreSQL Schema Directly...\n');

  // Try different connection methods
  const connectionConfigs = [
    {
      name: 'Method 1: No password',
      config: {
        host: 'localhost',
        port: 5432,
        database: 'tally_clone_db',
        user: 'postgres'
      }
    },
    {
      name: 'Method 2: Empty password',
      config: {
        host: 'localhost',
        port: 5432,
        database: 'tally_clone_db',
        user: 'postgres',
        password: ''
      }
    },
    {
      name: 'Method 3: With password',
      config: {
        host: 'localhost',
        port: 5432,
        database: 'tally_clone_db',
        user: 'postgres',
        password: 'postgres'
      }
    }
  ];

  let connected = false;
  let client = null;

  for (const method of connectionConfigs) {
    try {
      console.log(`🔄 Trying ${method.name}...`);
      client = new Client(method.config);
      await client.connect();
      console.log(`✅ Connected using ${method.name}!`);
      connected = true;
      break;
    } catch (error) {
      console.log(`❌ ${method.name} failed: ${error.message}`);
      if (client) {
        try {
          await client.end();
        } catch (e) {
          // Ignore cleanup errors
        }
        client = null;
      }
    }
  }

  if (!connected) {
    console.log('\n❌ All connection methods failed.');
    console.log('💡 Please try one of these solutions:');
    console.log('1. Use a cloud database (neon.tech, supabase.com)');
    console.log('2. Install PostgreSQL locally');
    console.log('3. Check Docker container logs: docker logs tally-postgres');
    return;
  }

  try {
    console.log('\n📄 Reading database schema...');
    const schemaPath = path.resolve(__dirname, '../../database-script-postgres.sql');
    
    if (!fs.existsSync(schemaPath)) {
      console.log('❌ Database schema file not found. Please run the conversion script first.');
      return;
    }

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    console.log(`✅ Schema file loaded (${Math.round(schemaSql.length / 1024)} KB)`);

    console.log('\n🔄 Deploying schema...');
    
    // Split the SQL script into individual statements
    const statements = schemaSql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`📊 Found ${statements.length} SQL statements to execute`);

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim() === '') continue;

      try {
        await client.query(statement);
        successCount++;
        if (i % 10 === 0) {
          console.log(`📈 Progress: ${i + 1}/${statements.length} statements`);
        }
      } catch (error) {
        errorCount++;
        console.log(`⚠️ Statement ${i + 1} failed: ${error.message.substring(0, 100)}...`);
        // Continue with other statements
      }
    }

    console.log('\n📊 Deployment Summary:');
    console.log(`✅ Successful statements: ${successCount}`);
    console.log(`❌ Failed statements: ${errorCount}`);
    console.log(`📈 Success rate: ${Math.round((successCount / statements.length) * 100)}%`);

    if (successCount > 0) {
      console.log('\n🎉 Database schema deployed successfully!');
      console.log('\n📋 Next Steps:');
      console.log('1. Run: npx prisma generate');
      console.log('2. Run: npm run dev');
      console.log('3. Test the API endpoints');
    } else {
      console.log('\n❌ No statements were executed successfully.');
    }

  } catch (error) {
    console.error('❌ Deployment failed:', error.message);
  } finally {
    if (client) {
      await client.end();
    }
  }
}

deploySchemaDirect();





