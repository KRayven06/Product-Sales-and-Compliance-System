# Aegis Compliance
AI-Powered Legal Compliance Analysis Platform

Key Features • Tech Stack • Getting Started • Project Structure • Contributing

Next.js TypeScript Tailwind CSS MySQL Express.js

Aegis Compliance connects product managers and legal teams with real-time compliance validation. Our intelligent platform uses AI to analyze product features against global regulations (GDPR, CCPA, DPDP, HIPAA, EU AI Act).

## Key Features
- **Dynamic Compliance Engine**: Validates product data and documents against evolving regulatory rules dynamically.
- **Modern Aesthetic**: Clean, professional interface with robust data visualization and workflow tracking.
- **Collaborative Workspaces**: Dedicated cases for teams to manage compliance audits, chat, and share evidence.
- **Advanced Profiles**:
  - **Customizable**: Upload documents, manage product portfolios.
  - **Skill Verification**: Role-based access for Administrators and General Users.
- **Secure Architecture**: Built with robust validation and enterprise-grade data handling.
- **Fully Responsive**: Optimized for all devices with a mobile-first approach.

## Tech Stack
- **Frontend Framework**: Next.js 15 (App Router)
- **Backend Framework**: Express.js
- **Language**: TypeScript
- **Styling**: Tailwind CSS + Shadcn UI
- **Database**: MySQL (mysql2)
- **State**: React Context + Hooks
- **Icons**: Lucide React

## Getting Started
Follow these steps to set up the project locally.

### Prerequisites
- Node.js 18+
- MySQL Database (Local or Cloud)
- Environment Variables setup

### Installation
Clone the repository

```bash
git clone https://github.com/yourusername/aegis-compliance.git
cd aegis-compliance
```

### Set up Environment Variables 
Create a `.env` file in the `backend` directory and configure the following variables:

```env
# Database Connection
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=aegis_compliance_db

# Server Configuration
PORT=4000

# AWS Configuration (for Documents)
AWS_REGION=ap-south-1
AWS_S3_BUCKET_NAME=aegis-compliance-storage
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
```

### 1. Backend Setup

```bash
cd backend
npm install
npm run db:init    # Drops/Creates MySQL DB + seeds with law data
npm run dev        # Starts Express server on http://localhost:4000
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev        # Starts Next.js on http://localhost:3000
```

### Open the app 
Visit `http://localhost:3000` (or the port provided in your terminal) to see the application in action. The frontend proxies `/api/*` requests to the backend.

## Project Structure
```text
aegis-compliance/
├── frontend/               # Root of the Next.js frontend
│   ├── src/
│   │   ├── app/            # App Router pages (products, risk, admin)
│   │   ├── components/     # Reusable UI components
│   │   ├── lib/            # Utilities and shared types
│   │   └── services/       # API service wrappers
│   └── package.json
├── backend/                # Root of the Express.js API backend
│   ├── src/
│   │   ├── routes/         # API endpoints
│   │   ├── controllers/    # Route handlers
│   │   ├── services/       # Business logic (Agent pipeline, RKMS)
│   │   ├── database/       # MySQL DB connection module
│   │   └── server.ts       # Entry point
│   ├── database/
│   │   ├── schema.sql      # MySQL Database schema
│   │   └── seed.sql        # Initial reference and test data
│   └── package.json
```

## Contributing
Contributions are welcome! Please fork the repository and submit a Pull Request.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request
