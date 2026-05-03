
Expensio: AI-Driven Real-Time Personal Finance & Group Expense Management System
Expensio is a unified financial ecosystem developed for the B.Tech 8th Semester Project. It bridges the gap between individual budgeting and collaborative group settlements. By leveraging Gemini Vision AI for automated data entry and Convex for sub-200ms real-time synchronization, Expensio eliminates the manual friction found in traditional expense trackers.

 Key Features
1. Unified Financial Dashboard
Personal Tracking: Manage individual income, savings, and expenditures with category-wise breakdowns.

Group Settlements: Create groups for trips, flatmates, or events with automated debt-simplification logic.

2. Intelligent Automation (AI-Powered)
AI Receipt Scanning: Powered by Google Gemini Vision, the system extracts merchant name, date, amount, and category from images to auto-fill transaction forms.

Financial Insights: AI-driven proactive alerts and spending pattern analysis.

3. Real-Time Reactivity
Instant Sync: Built on a Convex reactive backend, ensuring all group members see updated balances instantly without manual page refreshes.

Sub-200ms Latency: Optimized data flow for a seamless user experience.

4. Advanced Security & Payments
Secure Auth: Managed via Clerk (Social & Email login).

Payment Simulation: Integrated Stripe (Test Mode) for simulated UPI and card settlements.

Layer,Technology Used
Frontend,"Next.js 14+ (App Router), React, Tailwind CSS"
Backend/DB,Convex (Real-time Database & Serverless Functions)
AI Layer,Google Gemini Vision API
Authentication,Clerk
Payments,Stripe API (Simulation)
UI Components,"Shadcn/UI, Lucide React, Recharts (Analytics)"
Validation,Zod (TypeScript-First Schema Validation)

2 Tech Stack

| Layer        | Technology Used |

| **Frontend** | Next.js 14+ (App Router), React, Tailwind CSS |
| **Backend/DB** | Convex (Real-time Database & Serverless Functions) |
| **AI Layer** | Google Gemini Vision API |
| **Authentication** | Clerk |
| **Payments** | Stripe API (Simulation) |
| **UI Components** | Shadcn/UI, Lucide React, Recharts (Analytics) |


---

 📂 Project Structure
├── app/                  # Next.js App Router (UI Pages & Layouts)
├── components/           # Reusable UI components (Shadcn/UI)
├── convex/               # Backend Schema, Mutations, and Queries (Real-time)
├── hooks/                # Custom React hooks for state and data
├── lib/                  # Utility functions and API clients
├── public/               # Static assets (Images, Icons)
└── middleware.ts         # Authentication & Routing protection

# Installation & Setup Instructions
To run this project locally for evaluation, follow these steps:

1. Clone the Repository
Bash
git clone [https://github.com/gouravsingh77-CS/expensio-ai-finance-system.git](https://github.com/gouravsingh77-CS/expensio-ai-finance-system.git)
cd expensio-ai-finance-system

2. Install Dependencies
Bash
npm install
3. Environment Setup
Create a .env.local file in the root directory and add your keys:

Code snippet
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_key
CLERK_SECRET_KEY=your_clerk_secret
NEXT_PUBLIC_CONVEX_URL=your_convex_url
GOOGLE_GEMINI_API_KEY=your_gemini_key
STRIPE_SECRET_KEY=your_stripe_key

4. Start the Backend (Convex)
Run the Convex development server in a separate terminal:
Bash
npx convex dev

5. Start the Frontend
Bash
npm run dev
Open http://localhost:3000 to view the application.

# System Architecture
The system follows a Reactive Loop Architecture:

1. User interacts with the Next.js Frontend.

2. Convex handles logic and data storage with built-in reactivity.

3. Gemini AI processes unstructured receipt data.

4. Real-Time Engine pushes updates back to the UI instantly via WebSockets.

🎓 Academic Justification
This project addresses the "Research Gap" of fragmented financial data. Most existing apps like Splitwise (Group only) or Walnut (Personal only) do not communicate. Expensio provides a Unified Platform using modern serverless architecture, proving the feasibility of high-speed, AI-automated consumer fintech tools.

# Developed By
 Gourav Singh (23EEACS202)
 Deepender Singh (23EEACS200)
 Neeraj singh (23EEACS205)
 kuldeep singh (23EEACS203)

 # GROUP NUMBER :- 28

B.Tech (Computer Science & Engineering) - 8th Semester 

Engineering College, Ajmer