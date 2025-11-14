const { SVParametersPrismaService } = require('./dist/services/sv-parameters-prisma.service');

const paramService = new SVParametersPrismaService();

async function testService() {
  try {
    console.log('Testing SVParametersPrismaService.getCylinderTypeHierarchy...');

    // Test with companyCode = 1, branchCode = 1
    const result = await paramService.getCylinderTypeHierarchy(1, 1);

    console.log('✅ Success! Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  }

  try {
    console.log('\n\nTesting SVParametersPrismaService.initializeDefaultParameters...');

    await paramService.initializeDefaultParameters('1', 'test-user');

    console.log('✅ Parameters initialized successfully!');
  } catch (error) {
    console.error('❌ Error initializing:', error.message);
    console.error('Stack:', error.stack);
  }

  process.exit(0);
}

testService();
