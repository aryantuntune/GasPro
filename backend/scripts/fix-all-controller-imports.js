const fs = require('fs');
const path = require('path');

const controllersDir = path.join(__dirname, '../src/controllers');
const controllerFiles = fs.readdirSync(controllersDir).filter(f => f.endsWith('.controller.ts'));

const fixes = {
  "import { VehiclesService } from '../services/vehicles-prisma.service'": "import { VehiclesPrismaService } from '../services/vehicles-prisma.service'",
  "import { TransactionsService } from '../services/transactions-prisma.service'": "import { TransactionsPrismaService } from '../services/transactions-prisma.service'",
  "import { StockItemsService } from '../services/stockItems-prisma.service'": "import { StockItemsPrismaService } from '../services/stockItems-prisma.service'",
  "import { ReportsService } from '../services/reports-prisma.service'": "import { ReportsPrismaService } from '../services/reports-prisma.service'",
  "import { ParametersService } from '../services/parameters-prisma.service'": "import { ParametersPrismaService } from '../services/parameters-prisma.service'",
  "import { DailyProcessService } from '../services/dailyProcess-prisma.service'": "import { DailyProcessPrismaService } from '../services/dailyProcess-prisma.service'",
  "import { MechanicsService } from '../services/mechanics-prisma.service'": "import { MechanicsPrismaService } from '../services/mechanics-prisma.service'",
  "import { ManufacturersService } from '../services/manufacturers-prisma.service'": "import { ManufacturersPrismaService } from '../services/manufacturers-prisma.service'",
  "import { LedgersService } from '../services/ledgers-prisma.service'": "import { LedgersPrismaService } from '../services/ledgers-prisma.service'",
  "import { EmployeesService } from '../services/employees-prisma.service'": "import { EmployeesPrismaService } from '../services/employees-prisma.service'",
  "import { DeliveryMenService } from '../services/deliveryMen-prisma.service'": "import { DeliveryMenPrismaService } from '../services/deliveryMen-prisma.service'",
  "import { DeliveriesService } from '../services/deliveries-prisma.service'": "import { DeliveriesPrismaService } from '../services/deliveries-prisma.service'",
  "import { ConsumersService } from '../services/consumers-prisma.service'": "import { ConsumersPrismaService } from '../services/consumers-prisma.service'",
  "import { AreasService } from '../services/areas-prisma.service'": "import { AreasPrismaService } from '../services/areas-prisma.service'",
  "import { AgentsService } from '../services/agents-prisma.service'": "import { AgentsPrismaService } from '../services/agents-prisma.service'"
};

const instanceFixes = {
  "new VehiclesService()": "new VehiclesPrismaService()",
  "new TransactionsService()": "new TransactionsPrismaService()",
  "new StockItemsService()": "new StockItemsPrismaService()",
  "new ReportsService()": "new ReportsPrismaService()",
  "new ParametersService()": "new ParametersPrismaService()",
  "new DailyProcessService()": "new DailyProcessPrismaService()",
  "new MechanicsService()": "new MechanicsPrismaService()",
  "new ManufacturersService()": "new ManufacturersPrismaService()",
  "new LedgersService()": "new LedgersPrismaService()",
  "new EmployeesService()": "new EmployeesPrismaService()",
  "new DeliveryMenService()": "new DeliveryMenPrismaService()",
  "new DeliveriesService()": "new DeliveriesPrismaService()",
  "new ConsumersService()": "new ConsumersPrismaService()",
  "new AreasService()": "new AreasPrismaService()",
  "new AgentsService()": "new AgentsPrismaService()"
};

console.log('Fixing controller imports...\n');

for (const file of controllerFiles) {
  const filePath = path.join(controllersDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  // Fix imports
  for (const [oldImport, newImport] of Object.entries(fixes)) {
    if (content.includes(oldImport)) {
      content = content.replace(oldImport, newImport);
      console.log(`✓ Fixed import in ${file}: ${oldImport.match(/{ (\w+) }/)[1]} -> ${newImport.match(/{ (\w+) }/)[1]}`);
      changed = true;
    }
  }

  // Fix instantiations
  for (const [oldInstance, newInstance] of Object.entries(instanceFixes)) {
    if (content.includes(oldInstance)) {
      content = content.replaceAll(oldInstance, newInstance);
      console.log(`✓ Fixed instantiation in ${file}: ${oldInstance} -> ${newInstance}`);
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
  }
}

console.log('\n✅ All controller imports fixed!');





