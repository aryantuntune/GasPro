# Gas Pro

A comprehensive ERP system for gas distribution businesses, built with modern technologies.

## Features

- **Account Management**: Manage customer accounts, suppliers, and staff
- **Stock Management**: Track gas cylinder inventory and movements
- **Sales & Vouchers**: Handle sales transactions, receipts, and payments
- **Delivery Management**: Manage deliveries with staff assignments
- **Reporting**: Comprehensive reports for accounts, stock, and sales
- **Multi-Company Support**: Handle multiple company branches

## Tech Stack

### Frontend
- React with TypeScript
- Vite for build tooling
- Material-UI (MUI) for UI components
- React Router for navigation
- Axios for API calls
- Recharts for data visualization

### Backend
- Node.js with Express
- TypeScript
- Prisma ORM
- PostgreSQL database
- JWT authentication
- RESTful API architecture

## Project Structure

```
Gas Pro/
├── frontend/           # React frontend application
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── pages/      # Page components
│   │   ├── services/   # API service layer
│   │   └── types/      # TypeScript type definitions
│   └── package.json
│
└── backend/            # Node.js backend application
    ├── src/
    │   ├── controllers/# Request handlers
    │   ├── routes/     # API routes
    │   ├── middleware/ # Custom middleware
    │   └── prisma/     # Database schema and migrations
    └── package.json
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/aryantuntune/GasPro.git
cd GasPro
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Install frontend dependencies:
```bash
cd frontend
npm install
```

4. Set up environment variables:

Create a `.env` file in the backend directory:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/gaspro"
JWT_SECRET="your-secret-key"
PORT=3001
```

5. Run database migrations:
```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

### Running the Application

1. Start the backend server:
```bash
cd backend
npm run dev
```

2. Start the frontend development server:
```bash
cd frontend
npm run dev
```

The frontend will be available at `http://localhost:5173` and the backend API at `http://localhost:3001`.

## API Documentation

The backend provides RESTful APIs for:

- `/api/auth` - Authentication endpoints
- `/api/accounts` - Account management
- `/api/stock` - Stock management
- `/api/vouchers` - Sales and payment vouchers
- `/api/deliveries` - Delivery management
- `/api/reports` - Reporting endpoints

## Database Schema

The application uses Prisma ORM with PostgreSQL. Key models include:

- Company
- AccountMaster
- StockMaster
- ProductMaster
- VoucherMaster
- DeliveryMaster
- StaffMaster
- ParameterMaster

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is private and proprietary.

## Contact

For questions or support, please contact the development team.
