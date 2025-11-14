const fs = require('fs');
const path = require('path');

console.log('🔧 Fixing Controllers to use Prisma Services...\n');

const controllersDir = path.join(__dirname, '../src/controllers');
const controllers = fs.readdirSync(controllersDir).filter(file => file.endsWith('.controller.ts'));

let fixedCount = 0;

controllers.forEach(controllerFile => {
  const controllerPath = path.join(controllersDir, controllerFile);
  let content = fs.readFileSync(controllerPath, 'utf8');
  
  // Check if it needs fixing
  if (content.includes("from '../services/") && !content.includes('-prisma.service')) {
    console.log(`🔄 Fixing ${controllerFile}...`);
    
    // Replace service imports with Prisma versions
    content = content.replace(
      /from '\.\.\/services\/([^.]+)\.service'/g,
      "from '../services/$1-prisma.service'"
    );
    
    // Replace service class names
    content = content.replace(
      /new (\w+)Service\(\)/g,
      'new $1PrismaService()'
    );
    
    fs.writeFileSync(controllerPath, content);
    console.log(`✅ Fixed ${controllerFile}`);
    fixedCount++;
  } else {
    console.log(`✅ ${controllerFile} - Already using Prisma services`);
  }
});

console.log(`\n🎉 Fixed ${fixedCount} controllers!`);
console.log('\n📋 All controllers now use Prisma services');





