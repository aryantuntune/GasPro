const { exec } = require('child_process');
const fs = require('fs');

/**
 * PostgreSQL Cloud Setup Script
 * Sets up a free cloud PostgreSQL database for development
 */

async function setupCloudPostgreSQL() {
  console.log('🌐 Setting up cloud PostgreSQL database...');
  
  try {
    // For development, we'll use a free cloud service
    // Options: Neon, Supabase, Railway, or local PostgreSQL
    
    console.log('📋 Available options:');
    console.log('1. Neon (Free tier): https://neon.tech');
    console.log('2. Supabase (Free tier): https://supabase.com');
    console.log('3. Railway (Free tier): https://railway.app');
    console.log('4. Local PostgreSQL installation');
    
    // For now, let's create a local setup script
    const setupScript = `
# PostgreSQL Setup for Tally Clone Development

## Option 1: Local PostgreSQL Installation (Windows)

### Using Chocolatey (Recommended)
1. Install Chocolatey: https://chocolatey.org/install
2. Run: choco install postgresql
3. Start PostgreSQL service
4. Create database: createdb tally_clone_db

### Using Installer
1. Download from: https://www.postgresql.org/download/windows/
2. Install with default settings
3. Set password for postgres user
4. Create database: createdb tally_clone_db

## Option 2: Docker PostgreSQL (If Docker Desktop is running)
docker run --name tally-postgres \\
  -e POSTGRES_DB=tally_clone_db \\
  -e POSTGRES_USER=tally_user \\
  -e POSTGRES_PASSWORD=tally_password \\
  -p 5432:5432 \\
  -d postgres:15

## Option 3: Cloud PostgreSQL (Free Tiers)

### Neon (Recommended)
1. Go to https://neon.tech
2. Sign up for free account
3. Create new project
4. Copy connection string
5. Update DATABASE_URL in .env

### Supabase
1. Go to https://supabase.com
2. Create new project
3. Go to Settings > Database
4. Copy connection string
5. Update DATABASE_URL in .env

## Database Connection
Once PostgreSQL is set up, update the .env file:
DATABASE_URL="postgresql://username:password@host:port/database"
`;

    fs.writeFileSync('postgres-setup-guide.md', setupScript);
    console.log('📄 Created postgres-setup-guide.md');
    
    // Create a simple connection test
    const connectionTest = `
const { Client } = require('pg');

async function testConnection() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });
  
  try {
    await client.connect();
    console.log('✅ PostgreSQL connection successful!');
    await client.end();
  } catch (error) {
    console.error('❌ PostgreSQL connection failed:', error.message);
  }
}

testConnection();
`;

    fs.writeFileSync('backend/scripts/test-connection.js', connectionTest);
    console.log('📄 Created connection test script');
    
    console.log('✅ Setup guide created!');
    console.log('📋 Next steps:');
    console.log('1. Choose a PostgreSQL setup option');
    console.log('2. Set up the database');
    console.log('3. Update DATABASE_URL in .env');
    console.log('4. Run: node backend/scripts/test-connection.js');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
  }
}

// Run the setup
setupCloudPostgreSQL();



