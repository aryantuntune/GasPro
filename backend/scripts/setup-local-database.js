const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function setupLocalDatabase() {
  console.log('🚀 Setting up Local PostgreSQL Database...\n');

  // Try different connection configurations
  const connectionConfigs = [
    {
      name: 'No password',
      config: {
        host: 'localhost',
        port: 5432,
        database: 'postgres',
        user: 'postgres'
      }
    },
    {
      name: 'Empty password',
      config: {
        host: 'localhost',
        port: 5432,
        database: 'postgres',
        user: 'postgres',
        password: ''
      }
    },
    {
      name: 'Default password',
      config: {
        host: 'localhost',
        port: 5432,
        database: 'postgres',
        user: 'postgres',
        password: 'password'
      }
    },
    {
      name: 'Postgres password',
      config: {
        host: 'localhost',
        port: 5432,
        database: 'postgres',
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
    console.log('\n❌ Could not connect to PostgreSQL');
    console.log('\n💡 Please check:');
    console.log('1. PostgreSQL is running (check Windows Services)');
    console.log('2. PostgreSQL is listening on port 5432');
    console.log('3. Authentication method allows your connection');
    console.log('4. Try restarting PostgreSQL service');
    return;
  }

  try {
    console.log('\n📊 Creating database...');
    
    // Check if database exists
    const dbCheck = await client.query("SELECT 1 FROM pg_database WHERE datname = 'tally_clone_db'");
    
    if (dbCheck.rows.length === 0) {
      await client.query('CREATE DATABASE tally_clone_db');
      console.log('✅ Database created successfully');
    } else {
      console.log('✅ Database already exists');
    }

    // Close connection to default database
    await client.end();

    // Connect to the new database
    console.log('\n🔄 Connecting to tally_clone_db...');
    const dbClient = new Client({
      host: 'localhost',
      port: 5432,
      database: 'tally_clone_db',
      user: 'postgres',
      password: client.password || ''
    });

    await dbClient.connect();
    console.log('✅ Connected to tally_clone_db');

    // Deploy schema
    console.log('\n📄 Deploying schema...');
    const schemaPath = path.resolve(__dirname, '../scripts/create-basic-schema.sql');
    
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      const statements = schemaSql.split(';').filter(stmt => stmt.trim() !== '');

      for (const statement of statements) {
        if (statement.trim() === '') continue;
        try {
          await dbClient.query(statement);
        } catch (error) {
          console.log(`⚠️ Statement failed: ${error.message.substring(0, 100)}...`);
        }
      }
      console.log('✅ Schema deployed');
    } else {
      console.log('❌ Schema file not found');
    }

    // Test queries
    console.log('\n🧪 Testing database...');
    const companies = await dbClient.query('SELECT * FROM "SCTK_MAST_Company"');
    const users = await dbClient.query('SELECT * FROM "SCTK_MAST_Users"');
    
    console.log(`✅ Found ${companies.rows.length} companies`);
    console.log(`✅ Found ${users.rows.length} users`);

    if (users.rows.length > 0) {
      const user = users.rows[0];
      console.log('\n👤 Admin User:');
      console.log(`   Username: ${user.UserName}`);
      console.log(`   Email: ${user.Email}`);
      console.log(`   Role: ${user.Role}`);
    }

    await dbClient.end();

    console.log('\n🎉 Database setup complete!');
    console.log('\n📋 Next steps:');
    console.log('1. Update .env with correct DATABASE_URL');
    console.log('2. Run: npx prisma generate');
    console.log('3. Run: npm run dev');
    console.log('4. Test: curl http://localhost:3000/health');

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
  }
}

setupLocalDatabase();





