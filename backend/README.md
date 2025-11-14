# Tally Clone Backend API

A robust, enterprise-grade backend API for the Tally Web Clone application built with Node.js, Express, TypeScript, and Firebase Firestore.

## 🏗️ Architecture

This backend follows a clean, service-oriented architecture with:

- **Controllers**: Handle HTTP requests and responses
- **Services**: Contain business logic and data operations
- **Middleware**: Handle authentication, authorization, and error handling
- **Types**: TypeScript interfaces for type safety
- **Schemas**: Zod validation schemas for request/response validation

## 🚀 Features

### Core Accounting
- **Double-Entry Bookkeeping**: Enforces debit = credit rule
- **Multi-Company Support**: Complete data isolation per company
- **Role-Based Access Control**: Granular permissions system
- **Real-time Audit Trails**: Immutable change logging

### Voucher Management
- **Payment Vouchers (F5)**: Cash/Bank payments
- **Receipt Vouchers (F6)**: Cash/Bank receipts
- **Contra Vouchers (F4)**: Inter-account transfers
- **Journal Vouchers (F7)**: General adjustments
- **Sales Vouchers (F8)**: Sales with inventory
- **Purchase Vouchers (F9)**: Purchases with inventory

### Security
- **Firebase Authentication**: Secure user management
- **JWT Tokens**: Stateless API authentication
- **Company Scoping**: All operations scoped to company context
- **Permission Checks**: Role-based endpoint protection

## 📋 Prerequisites

- Node.js 18+ 
- Firebase project with Firestore enabled
- Firebase service account credentials

## 🛠️ Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Environment Setup**:
   ```bash
   cp env.example .env
   ```
   
   Configure your `.env` file with:
   ```env
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY\n-----END PRIVATE KEY-----\n"
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
   JWT_SECRET=your-super-secret-jwt-key-here
   JWT_EXPIRES_IN=7d
   PORT=3001
   NODE_ENV=development
   CORS_ORIGIN=http://localhost:3000
   ```

3. **Build the project**:
   ```bash
   npm run build
   ```

## 🚀 Running the Server

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm start
```

## 📚 API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login with Firebase ID token
- `GET /api/v1/auth/profile` - Get current user profile
- `POST /api/v1/auth/refresh` - Refresh API token

### Companies
- `POST /api/v1/companies` - Create new company
- `GET /api/v1/companies` - Get user's companies
- `GET /api/v1/companies/:id` - Get company by ID
- `PUT /api/v1/companies/:id` - Update company
- `POST /api/v1/companies/:id/members` - Add company member

### Vouchers
- `POST /api/v1/vouchers/:companyId/vouchers` - Create voucher
- `GET /api/v1/vouchers/:companyId/vouchers` - Get vouchers (paginated)
- `GET /api/v1/vouchers/:companyId/vouchers/:id` - Get voucher by ID
- `POST /api/v1/vouchers/:companyId/vouchers/:id/cancel` - Cancel voucher

## 🔒 Security Features

### Authentication Flow
1. Client authenticates with Firebase Auth
2. Client sends Firebase ID token to `/api/v1/auth/login`
3. Server verifies token and returns API JWT
4. Client uses API JWT for subsequent requests

### Authorization
- All endpoints require valid API token
- Company-scoped operations require company access
- Sensitive operations require specific permissions

### Data Integrity
- All financial operations use Firestore transactions
- Double-entry rule enforced at voucher creation
- Audit logs for all critical operations

## 🧪 Testing

```bash
npm test
```

## 📝 API Documentation

### Request/Response Format

All API responses follow this format:
```json
{
  "success": true,
  "data": { ... },
  "error": {
    "message": "Error description",
    "statusCode": 400
  }
}
```

### Error Handling

The API returns structured error responses with:
- HTTP status codes
- Descriptive error messages
- Stack traces (development only)

## 🔧 Development

### Project Structure
```
src/
├── config/          # Configuration files
├── controllers/     # HTTP request handlers
├── middleware/      # Express middleware
├── routes/         # API route definitions
├── schemas/        # Zod validation schemas
├── services/       # Business logic
├── types/          # TypeScript type definitions
└── index.ts        # Application entry point
```

### Key Services
- **AuthService**: User authentication and token management
- **CompanyService**: Company management and seeding
- **VoucherService**: Voucher creation and double-entry posting
- **AuditService**: Audit trail logging
- **VoucherNumberingService**: Sequential voucher numbering

## 🚀 Deployment

This backend is designed to be deployed on:
- Firebase Functions (serverless)
- Google Cloud Run (containerized)
- Any Node.js hosting platform

## 📄 License

MIT License - see LICENSE file for details.
