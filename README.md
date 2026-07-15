<div align="center">
  <h1>Aegis Compliance</h1>
  <p><em>Aegis Compliance is a platform for managing regulatory risk. It parses compliance documents and validates them against standard rules to ensure products meet legal requirements before sale.</em></p>
</div>

---

## Features

- **Data Parsing**: Extracts data from certificates and PDFs using AWS Textract.
- **Rule Validation**: Evaluates extracted data against regulatory criteria.
- **Evidence Storage**: Secures compliance documentation linked to products.
- **Visibility Dashboard**: Centralized UI for compliance health tracking.
- **Role-Based Access**: Distinct workflows for Administrators and Vendors.

---

## Tech Stack

- **Frontend**: Next.js 14, React 18, Tailwind CSS, Shadcn UI
- **Backend**: Node.js, Express.js, TypeScript
- **Database**: MySQL 8.0
- **Cloud**: AWS S3, AWS Textract, Docker Compose

---

## Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/your-username/aegis-compliance.git
cd aegis-compliance
```

### 2. Backend Initialization
```bash
cd backend
npm install
npm run db:init
npm run dev
```

### 3. Frontend Initialization
```bash
cd ../frontend
npm install
npm run dev
```

---

## Deployment

The application is containerized for easy deployment via Docker Compose.

1. Clone the repository on your server.
2. Copy `.env.example` to `.env` and fill in your database and AWS credentials.
3. Run Docker Compose:
   ```bash
   docker compose up -d --build
   ```

*Note: The database schema and performance indexes are generated automatically on first startup.*

### AWS Requirements

Ensure your IAM user has the following permissions:
- **S3**: `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`
- **Textract**: `textract:AnalyzeDocument`, `textract:DetectDocumentText`

Set your S3 Bucket CORS policy to allow `GET` and `PUT` methods from your domain.
