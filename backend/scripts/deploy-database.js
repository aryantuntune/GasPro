const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

/**
 * Database Deployment Script
 * Deploys the converted PostgreSQL schema to the database
 */

async function deployDatabase() {
  console.log('🚀 Starting database deployment...');
  
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://tally_user:tally_password@localhost:5432/tally_clone_db'
  });
  
  try {
    // Connect to database
    await client.connect();
    console.log('✅ Connected to PostgreSQL database');
    
    // Read the converted schema file
    const schemaPath = path.join(__dirname, '..', '..', 'database-script-postgres.sql');
    
    if (!fs.existsSync(schemaPath)) {
      throw new Error('database-script-postgres.sql not found. Run the conversion script first.');
    }
    
    console.log('📖 Reading schema file...');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Split the schema into individual statements
    // Remove comments and empty lines
    const statements = schema
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'))
      .filter(stmt => !stmt.startsWith('USE') && !stmt.startsWith('GO'));
    
    console.log(`📊 Found ${statements.length} SQL statements to execute`);
    
    // Execute statements in batches to avoid memory issues
    const batchSize = 10;
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < statements.length; i += batchSize) {
      const batch = statements.slice(i, i + batchSize);
      
      console.log(`🔄 Executing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(statements.length / batchSize)}...`);
      
      for (const statement of batch) {
        try {
          if (statement.trim()) {
            await client.query(statement);
            successCount++;
          }
        } catch (error) {
          // Log error but continue with other statements
          console.warn(`⚠️  Statement failed: ${error.message}`);
          errorCount++;
        }
      }
    }
    
    console.log('📊 Deployment Summary:');
    console.log(`✅ Successful statements: ${successCount}`);
    console.log(`❌ Failed statements: ${errorCount}`);
    
    // Verify deployment by checking if key tables exist
    console.log('🔍 Verifying deployment...');
    
    const keyTables = [
      'app_mast_consumers',
      'app_mast_areas', 
      'app_mast_products',
      'account_mast_accounts'
    ];
    
    for (const table of keyTables) {
      try {
        const result = await client.query(`
          SELECT table_name 
          FROM information_schema.tables 
          WHERE table_name = $1
        `, [table]);
        
        if (result.rows.length > 0) {
          console.log(`✅ Table ${table} exists`);
        } else {
          console.log(`❌ Table ${table} not found`);
        }
      } catch (error) {
        console.log(`❌ Error checking table ${table}: ${error.message}`);
      }
    }
    
    // Check CompanyCode columns
    console.log('🔍 Verifying multi-tenancy...');
    const companyCodeCheck = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'app_mast_consumers' 
      AND column_name = 'companycode'
    `);
    
    if (companyCodeCheck.rows.length > 0) {
      console.log('✅ CompanyCode column found - multi-tenancy confirmed');
    } else {
      console.log('❌ CompanyCode column not found - multi-tenancy issue');
    }
    
    console.log('🎉 Database deployment completed!');
    
  } catch (error) {
    console.error('❌ Deployment failed:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

// Run the deployment
deployDatabase();



