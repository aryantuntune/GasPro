const fs = require('fs');
const path = require('path');

/**
 * SQL Server to PostgreSQL Converter
 * Converts the legacy database-script.sql from SQL Server syntax to PostgreSQL
 */

function convertSqlServerToPostgres() {
  console.log('🔄 Converting SQL Server script to PostgreSQL...');
  
  try {
    // Read the original SQL Server script
    const scriptPath = path.join(__dirname, '..', '..', 'database-script.sql');
    const originalScript = fs.readFileSync(scriptPath, 'utf8');
    
    console.log('📖 Original script size:', originalScript.length, 'characters');
    
    // Apply conversions
    let convertedScript = originalScript;
    
    // 1. Remove [dbo] schema references
    convertedScript = convertedScript.replace(/\[dbo\]\./g, '');
    
    // 2. Convert data types
    convertedScript = convertedScript.replace(/\[int\]/g, 'INTEGER');
    convertedScript = convertedScript.replace(/\[nvarchar\]\((\d+)\)/g, 'VARCHAR($1)');
    convertedScript = convertedScript.replace(/\[varchar\]\((\d+)\)/g, 'VARCHAR($1)');
    convertedScript = convertedScript.replace(/\[char\]\((\d+)\)/g, 'CHAR($1)');
    convertedScript = convertedScript.replace(/\[datetime\]/g, 'TIMESTAMP');
    convertedScript = convertedScript.replace(/\[numeric\]\((\d+),\s*(\d+)\)/g, 'DECIMAL($1,$2)');
    convertedScript = convertedScript.replace(/\[bit\]/g, 'BOOLEAN');
    
    // 3. Remove SQL Server specific keywords
    convertedScript = convertedScript.replace(/CLUSTERED/g, '');
    convertedScript = convertedScript.replace(/WITH \(PAD_INDEX\s*=\s*OFF[^)]*\)/g, '');
    convertedScript = convertedScript.replace(/ON \[PRIMARY\]/g, '');
    
    // 4. Convert IDENTITY to SERIAL
    convertedScript = convertedScript.replace(/IDENTITY\(1,1\)/g, 'SERIAL');
    
    // 5. Remove square brackets from column names
    convertedScript = convertedScript.replace(/\[([^\]]+)\]/g, '"$1"');
    
    // 6. Convert constraint syntax
    convertedScript = convertedScript.replace(/CONSTRAINT \[([^\]]+)\]/g, 'CONSTRAINT "$1"');
    
    // 7. Add PostgreSQL specific settings
    const postgresHeader = `-- PostgreSQL Database Schema for Tally Clone
-- Converted from SQL Server legacy script
-- Generated: ${new Date().toISOString()}

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Set timezone
SET timezone = 'UTC';

`;
    
    convertedScript = postgresHeader + convertedScript;
    
    // Write the converted script
    const outputPath = path.join(__dirname, '..', '..', 'database-script-postgres.sql');
    fs.writeFileSync(outputPath, convertedScript);
    
    console.log('✅ Conversion completed!');
    console.log('📄 Output file:', outputPath);
    console.log('📊 Converted script size:', convertedScript.length, 'characters');
    
    return outputPath;
    
  } catch (error) {
    console.error('❌ Conversion failed:', error.message);
    throw error;
  }
}

// Run the conversion
if (require.main === module) {
  convertSqlServerToPostgres();
}

module.exports = { convertSqlServerToPostgres };



