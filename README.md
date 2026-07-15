<h1 align="center">Aegis Compliance</h1>

<p align="center">
  <em>A deterministic compliance engine ensuring audit-ready product validation and regulatory adherence.</em>
</p>

Aegis Compliance provides a strict, rules-based environment for managing enterprise regulatory risk. By automatically extracting data from compliance documents via OCR and executing it against predefined heuristic conditions, Aegis ensures that every product in your pipeline meets all necessary legal standards before it ever reaches the market. It prioritizes absolute determinism, transparency, and full auditability—giving compliance officers complete confidence in every automated decision.

## Key Features

- **Automated OCR Parsing**: Integrates directly with AWS Textract to rapidly extract structural data and text from uploaded certificates, PDFs, and images.
- **Heuristic Compliance Validation**: Scans extracted document text against registered product names and required certificate criteria to automatically determine a pass/fail status deterministically.
- **Centralized Evidence System**: All uploaded compliance documents and parsed results are securely stored and linked directly to their specific product profile.
- **Real-Time Pipeline Visibility**: A centralized dashboard provides an immediate overview of the compliance status (Pending, Approved, Rejected) of all registered products across the system.
- **Sales Readiness Verification**: Ensures that only products which have successfully passed all automated compliance checks are marked as ready for the sales pipeline.
- **Role-Based Access**: Segregated workflows and permissions for Administrators and standard Product Vendors.

## Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) + [Shadcn UI](https://ui.shadcn.com/)
- **Database:** [MySQL](https://www.mysql.com/) 
- **Cloud & OCR Integration:** [AWS S3](https://aws.amazon.com/s3/) & [AWS Textract](https://aws.amazon.com/textract/)
- **State & Auth:** React Context + Hooks (Custom Provider)
- **Icons:** [Lucide React](https://lucide.dev/)

## Project Structure

```text
aegis-compliance
├── frontend/           # Next.js frontend application (UI & Client Logic)
│   ├── src/app/        # App Router pages & layouts
│   └── src/components/ # Reusable Shadcn UI & layout components
└── backend/            # Node.js / Express backend server
    ├── src/controllers/# API route controllers
    ├── src/services/   # Core logic (Textract, Compliance evaluation)
    └── src/scripts/    # Database initialization scripts
```

## Quick Start

Follow these steps to set up the project locally.

### Prerequisites

- [Node.js 18+](https://nodejs.org/)
- MySQL Server (Local or hosted)
- AWS Account with S3 and Textract access (IAM API Keys)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/aegis-compliance.git
   cd aegis-compliance
   ```

2. **Backend Setup:**
   ```bash
   cd backend
   npm install
   ```
   - Create a `.env` file in the `backend/` directory. Configure your MySQL credentials, AWS keys, and S3 bucket details.
   - Initialize the database:
   ```bash
   npm run db:init
   npm run dev
   ```

3. **Frontend Setup:**
   ```bash
   cd ../frontend
   npm install
   ```
   - Create a `.env.local` file in the `frontend/` directory (if required).
   ```bash
   npm run dev
   ```

The frontend will be available at `http://localhost:3000` and the backend at `http://localhost:5000`.
