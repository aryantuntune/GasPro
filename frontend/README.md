# Tally Clone Frontend

A modern, responsive React frontend for the Tally Web Clone application built with TypeScript, Tailwind CSS, and Shadcn/UI.

## 🚀 Features

### Core Functionality
- **Multi-Company Support**: Switch between different companies seamlessly
- **Role-Based Access**: Different UI based on user permissions
- **Real-time Updates**: Live data synchronization with Firebase
- **Keyboard Navigation**: Tally-like keyboard shortcuts and navigation

### User Interface
- **Modern Design**: Clean, professional interface with Tailwind CSS
- **Responsive Layout**: Works on desktop, tablet, and mobile
- **Component Library**: Built with Shadcn/UI for consistency
- **Dark/Light Mode**: Theme switching support

### Key Pages
- **Company Selection**: Choose or create companies
- **Dashboard**: Overview of financial metrics and quick actions
- **Voucher Entry**: Dynamic form for different voucher types
- **Masters Management**: Ledgers, groups, and stock items
- **Reports**: Financial statements and analysis

## 🛠️ Technology Stack

- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Shadcn/UI** for component library
- **Zustand** for state management
- **React Router** for navigation
- **React Hook Form** for form handling
- **Firebase** for authentication
- **Axios** for API communication

## 📋 Prerequisites

- Node.js 18+
- npm or yarn
- Backend API running on port 3001

## 🚀 Getting Started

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
   VITE_API_URL=http://localhost:3000/api/v1
   ```
   
   **Note**: The backend server now runs on port 3000 (changed from 3001)

3. **Start development server**:
   ```bash
   npm run dev
   ```

4. **Build for production**:
   ```bash
   npm run build
   ```

## 🏗️ Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # Shadcn/UI components
│   ├── Layout.tsx      # Main layout wrapper
│   ├── Sidebar.tsx     # Navigation sidebar
│   └── Header.tsx      # Top header bar
├── contexts/           # React contexts
│   ├── AuthContext.tsx # Authentication context
│   └── CompanyContext.tsx # Company management context
├── hooks/              # Custom React hooks
├── lib/                # Utility functions and API client
├── pages/              # Page components
│   ├── LoginPage.tsx
│   ├── CompanySelectionPage.tsx
│   ├── DashboardPage.tsx
│   ├── VoucherEntryPage.tsx
│   ├── MastersPage.tsx
│   └── ReportsPage.tsx
├── stores/             # Zustand state stores
│   ├── authStore.ts    # Authentication state
│   └── companyStore.ts # Company state
└── App.tsx             # Main app component
```

## 🎨 UI Components

### Shadcn/UI Components Used
- **Button**: Various button styles and sizes
- **Card**: Content containers with headers and footers
- **Input**: Form input fields
- **Toast**: Notification system
- **Table**: Data display tables

### Custom Components
- **Layout**: Main application layout with sidebar and header
- **ProtectedRoute**: Authentication guard for routes
- **VoucherEntry**: Dynamic voucher creation form

## 🔐 Authentication Flow

1. User logs in with Firebase Authentication
2. Frontend receives Firebase ID token
3. Backend verifies token and returns API JWT
4. API JWT used for subsequent requests
5. Company context maintained in global state

## 📱 Responsive Design

The application is fully responsive with:
- **Mobile**: Single column layout, collapsible sidebar
- **Tablet**: Two column layout with sidebar
- **Desktop**: Full three column layout

## 🎯 Key Features

### Voucher Entry
- Dynamic form based on voucher type
- Real-time debit/credit validation
- Support for all Tally voucher types
- Inventory item management

### Masters Management
- Hierarchical group structure
- Ledger creation and management
- Stock item tracking
- Search and filter functionality

### Reports
- Trial Balance
- Balance Sheet
- Profit & Loss
- Day Book
- Export functionality

## 🚀 Deployment

The frontend can be deployed to:
- **Vercel**: Zero-config deployment
- **Netlify**: Static site hosting
- **Firebase Hosting**: Integrated with Firebase
- **Any static hosting**: Build output in `dist/` folder

## 📄 License

MIT License - see LICENSE file for details.
