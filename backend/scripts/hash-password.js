const bcrypt = require('bcrypt');

async function hashPassword() {
  const password = 'adminadmin';
  const hash = await bcrypt.hash(password, 10);
  console.log('Password:', password);
  console.log('Bcrypt Hash:', hash);
  console.log('\nSQL INSERT:');
  console.log(`
INSERT INTO "SCTK_MAST_Users" (
  "CompanyCode", "BranchCode", "UserID", "GroupID", "UserName", "ShortName",
  "Password", "ParamAccessLevel", "LoginFlag", "ActiveFlag", "KeyboardType",
  "createdid", "createddatetime"
) VALUES (
  1, 1, 'ADMIN001', 'ADMIN', 'Administrator', 'Admin',
  '${hash}', 'FULL', 'Y', 'Y', 1,
  'SYSTEM', NOW()
)
ON CONFLICT ("CompanyCode", "BranchCode", "UserID")
DO UPDATE SET "Password" = '${hash}';
  `);
}

hashPassword();
