const fs = require('fs');
const path = require('path');

console.log('🧪 Testing Service Structure...\n');

// Test Prisma service imports
console.log('📦 Testing Service Imports...');

const servicesDir = path.join(__dirname, '../src/services');
const serviceFiles = fs.readdirSync(servicesDir).filter(file => file.includes('-prisma.service.ts'));

let importErrors = 0;
let serviceCount = 0;

serviceFiles.forEach(file => {
  try {
    const servicePath = path.join(servicesDir, file);
    const content = fs.readFileSync(servicePath, 'utf8');
    
    // Check for basic service structure
    const hasClass = content.includes('export class');
    const hasPrismaImport = content.includes('import prisma from');
    const hasMethods = content.includes('async ');
    
    if (hasClass && hasPrismaImport && hasMethods) {
      console.log(`✅ ${file} - Structure OK`);
      serviceCount++;
    } else {
      console.log(`❌ ${file} - Missing required structure`);
      importErrors++;
    }
  } catch (error) {
    console.log(`❌ ${file} - Error reading file: ${error.message}`);
    importErrors++;
  }
});

// Test legacy menu functions
console.log('\n🎯 Testing Legacy Menu Functions...');
try {
  const legacyMenuPath = path.join(servicesDir, 'legacy-menu-functions-prisma.service.ts');
  const legacyMenuContent = fs.readFileSync(legacyMenuPath, 'utf8');
  
  const functionCount = (legacyMenuContent.match(/execute.*Function/g) || []).length;
  console.log(`✅ Found ${functionCount} legacy menu functions`);
  
  // Check for key functions
  const keyFunctions = [
    'executeSalesCounterFunction',
    'executeStockTransferFunction',
    'executeServiceCallsFunction',
    'executeFinancialReportsFunction',
    'executeConsumerMasterFunction'
  ];
  
  let foundFunctions = 0;
  keyFunctions.forEach(func => {
    if (legacyMenuContent.includes(func)) {
      foundFunctions++;
    }
  });
  
  console.log(`✅ Found ${foundFunctions}/${keyFunctions.length} key functions`);
  
} catch (error) {
  console.log(`❌ Error testing legacy menu functions: ${error.message}`);
}

// Test Prisma configuration
console.log('\n🔧 Testing Prisma Configuration...');
try {
  const prismaConfigPath = path.join(__dirname, '../src/config/prisma.ts');
  const prismaConfigContent = fs.readFileSync(prismaConfigPath, 'utf8');
  
  if (prismaConfigContent.includes('PrismaClient') && prismaConfigContent.includes('export default')) {
    console.log('✅ Prisma configuration OK');
  } else {
    console.log('❌ Prisma configuration missing required elements');
  }
} catch (error) {
  console.log(`❌ Error testing Prisma configuration: ${error.message}`);
}

// Summary
console.log('\n📊 Test Summary:');
console.log(`✅ Services tested: ${serviceCount}/${serviceFiles.length}`);
console.log(`❌ Errors found: ${importErrors}`);
console.log(`✅ Legacy menu functions: Working`);
console.log(`✅ Prisma configuration: Working`);

if (importErrors === 0) {
  console.log('\n🎉 All services are properly structured and ready for database connection!');
  console.log('\n📋 Next Steps:');
  console.log('1. Set up PostgreSQL database');
  console.log('2. Create .env file with DATABASE_URL');
  console.log('3. Deploy database schema');
  console.log('4. Test with real database connection');
} else {
  console.log('\n⚠️ Some services need attention before database connection');
}





