const { Client } = require('pg');
const bcrypt = require('bcrypt');

async function createAdmin() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    database: 'tally_clone_db',
    user: 'postgres',
    password: 'postgres',
  });

  try {
    await client.connect();
    console.log('✅ Connected to PostgreSQL\n');

    // Hash password
    const hashedPassword = await bcrypt.hash('adminadmin', 10);
    console.log('🔐 Password hashed\n');

    // Create company
    console.log('🏢 Creating company...');
    try {
      await client.query(`
        INSERT INTO "Account_MAST_Companies" (
          "CompanyCode", "CompanyName", "Address1", "ActiveFlag", "createdid", "createddate"
        ) VALUES (
          1, 'GasPro Ltd.', 'Head Office', 'Y', 'SYSTEM', NOW()
        )
        ON CONFLICT ("CompanyCode") DO NOTHING
      `);
      console.log('   ✅ Company created or already exists\n');
    } catch (err) {
      console.log('   ℹ️  Company already exists\n');
    }

    // Create branch
    console.log('🏢 Creating branch...');
    try {
      await client.query(`
        INSERT INTO "Account_MAST_Branches" (
          "CompanyCode", "BranchCode", "BranchName", "Address1", "ActiveFlag", "createdid", "createddate"
        ) VALUES (
          1, 1, 'Main Branch', 'Main Office', 'Y', 'SYSTEM', NOW()
        )
        ON CONFLICT ("CompanyCode", "BranchCode") DO NOTHING
      `);
      console.log('   ✅ Branch created or already exists\n');
    } catch (err) {
      console.log('   ℹ️  Branch already exists\n');
    }

    // Create admin user
    console.log('👤 Creating admin user...');
    const result = await client.query(`
      INSERT INTO "SCTK_MAST_Users" (
        "CompanyCode", "BranchCode", "UserID", "GroupID", "UserName", "ShortName",
        "Password", "ParamAccessLevel", "LoginFlag", "ActiveFlag", "KeyboardType",
        "createdid", "createddatetime"
      ) VALUES (
        1, 1, 'ADMIN001', 'ADMIN', 'Administrator', 'Admin',
        $1, 'FULL', 'Y', 'Y', 1,
        'SYSTEM', NOW()
      )
      ON CONFLICT ("CompanyCode", "BranchCode", "UserID")
      DO UPDATE SET "Password" = $1
      RETURNING *
    `, [hashedPassword]);

    console.log('   ✅ Admin user created successfully!\n');

    console.log('═'.repeat(60));
    console.log('📋 LOGIN CREDENTIALS');
    console.log('═'.repeat(60));
    console.log('Email/Username: admin@gaspro.com');
    console.log('User ID:        ADMIN001');
    console.log('Password:       adminadmin');
    console.log('Company Code:   1');
    console.log('Branch Code:    1');
    console.log('═'.repeat(60));
    console.log('\n✨ You can now login to the application!\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

createAdmin()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
