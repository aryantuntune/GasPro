const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🐘 Setting up local PostgreSQL database...');

// Check if PostgreSQL is installed
try {
  const version = execSync('psql --version', { encoding: 'utf8' });
  console.log('✅ PostgreSQL found:', version.trim());
} catch (error) {
  console.log('❌ PostgreSQL not found. Please install PostgreSQL first.');
  console.log('📋 Installation options:');
  console.log('1. Download from: https://www.postgresql.org/download/');
  console.log('2. Use Chocolatey: choco install postgresql');
  console.log('3. Use Docker: docker run --name tally-postgres -e POSTGRES_DB=tally_clone_db -e POSTGRES_USER=tally_user -e POSTGRES_PASSWORD=tally_password -p 5432:5432 -d postgres:15');
  process.exit(1);
}

// Create database and user
try {
  console.log('🔄 Creating database and user...');
  
  // Create database
  execSync('createdb tally_clone_db', { stdio: 'inherit' });
  console.log('✅ Database "tally_clone_db" created');
  
  // Create user (if not exists)
  try {
    execSync('psql -d tally_clone_db -c "CREATE USER tally_user WITH PASSWORD \'tally_password\';"', { stdio: 'inherit' });
    console.log('✅ User "tally_user" created');
  } catch (error) {
    console.log('ℹ️  User "tally_user" may already exist');
  }
  
  // Grant privileges
  execSync('psql -d tally_clone_db -c "GRANT ALL PRIVILEGES ON DATABASE tally_clone_db TO tally_user;"', { stdio: 'inherit' });
  console.log('✅ Privileges granted');
  
  // Create .env file with database URL
  const envContent = `# Database Configuration
DATABASE_URL="postgresql://tally_user:tally_password@localhost:5432/tally_clone_db"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN="7d"

# Server Configuration
PORT=3000
NODE_ENV=development
`;

  const envPath = path.join(__dirname, '..', '.env');
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env file created with database configuration');
  
  console.log('🎉 Local PostgreSQL setup completed!');
  console.log('📋 Next steps:');
  console.log('1. Deploy schema: node scripts/deploy-database.js');
  console.log('2. Generate Prisma client: npx prisma generate');
  console.log('3. Test connection: npx prisma db pull');
  
} catch (error) {
  console.error('❌ Setup failed:', error.message);
  process.exit(1);
}



