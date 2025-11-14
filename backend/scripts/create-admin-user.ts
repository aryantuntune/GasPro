import { PrismaClient } from '../src/generated/prisma';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function createAdminUser() {
  try {
    console.log('🔧 Creating admin user...\n');

    // Hash the password
    const hashedPassword = await bcrypt.hash('adminadmin', 10);

    // Create admin user in SCTK_MAST_Users (legacy structure)
    const adminUser = await prisma.sCTK_MAST_Users.create({
      data: {
        CompanyCode: 1,
        BranchCode: 1,
        UserID: 'ADMIN001',
        GroupID: 'ADMIN',
        UserName: 'Administrator',
        ShortName: 'Admin',
        Password: hashedPassword,
        ParamAccessLevel: 'FULL',
        LoginFlag: 'Y',
        ActiveFlag: 'Y',
        KeyboardType: 1,
        createdid: 'SYSTEM',
        createddatetime: new Date(),
      },
    });

    console.log('✅ Admin user created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('   Email/Username: admin@gaspro.com');
    console.log('   User ID: ADMIN001');
    console.log('   Password: adminadmin');
    console.log('\n🏢 Company/Branch:');
    console.log('   CompanyCode: 1');
    console.log('   BranchCode: 1');
    console.log('\n🔐 User Details:', adminUser);

    // Also create company and branch records if they don't exist
    console.log('\n🏢 Creating default company and branch...');

    try {
      const company = await prisma.account_MAST_Companies.create({
        data: {
          CompanyCode: 1,
          CompanyName: 'GasPro Ltd.',
          Address1: 'Head Office',
          ActiveFlag: 'Y',
          createdid: 'SYSTEM',
          createddate: new Date(),
        },
      });
      console.log('✅ Company created:', company.CompanyName);
    } catch (error: any) {
      if (error.code === 'P2002') {
        console.log('ℹ️  Company already exists');
      } else {
        throw error;
      }
    }

    try {
      const branch = await prisma.account_MAST_Branches.create({
        data: {
          CompanyCode: 1,
          BranchCode: 1,
          BranchName: 'Main Branch',
          Address1: 'Main Office',
          ActiveFlag: 'Y',
          createdid: 'SYSTEM',
          createddate: new Date(),
        },
      });
      console.log('✅ Branch created:', branch.BranchName);
    } catch (error: any) {
      if (error.code === 'P2002') {
        console.log('ℹ️  Branch already exists');
      } else {
        throw error;
      }
    }

    console.log('\n✨ Setup complete! You can now login to the application.');

  } catch (error: any) {
    if (error.code === 'P2002') {
      console.error('❌ Admin user already exists!');
      console.log('\n📋 Existing Login Credentials:');
      console.log('   Email/Username: admin@gaspro.com');
      console.log('   User ID: ADMIN001');
      console.log('   Password: adminadmin');
    } else {
      console.error('❌ Error creating admin user:', error);
      throw error;
    }
  } finally {
    await prisma.$disconnect();
  }
}

createAdminUser()
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
