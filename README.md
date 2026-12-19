# Shipora 🚚
### Smart Courier Rate Comparison Platform

Shipora is an independent courier rate comparison platform designed to help Indian e-commerce sellers, small businesses, and individuals compare shipping options and make more informed delivery decisions.

The goal is to bring courier comparison into one simple platform, helping users understand shipping costs, compare available services, and manage their shipment calculations.

> **Project Status:** Under active development. Email/password authentication and Google OAuth sign-in (currently in Testing mode for approved test users) are live. Courier comparison currently uses demonstration data until live courier API integrations are configured.

---

## 🌟 Key Features

### 1. Shipment Rate Calculator
- Enter pickup and delivery PIN codes.
- Specify package weight and dimensions.
- Calculate volumetric and chargeable weight.
- Select shipping preferences.
- Choose Prepaid or Cash on Delivery (COD).

### 2. Courier Comparison
- Compare courier quote information in one interface.
- View shipping prices and estimated delivery information when available.
- Sort and filter comparison results.
- Identify the most suitable option based on available quote data.

**Note:** Current comparison results use clearly identified demonstration data. Real-time courier rates will become available after authorized provider API integrations are completed.

### 3. User Authentication
- Email and password registration and login.
- Password recovery.
- Google OAuth sign-in / sign-up (Continue with Google) is implemented, and live Google sign-in has been successfully tested.
- Supabase-powered authentication and user profile management.

**Note on Google OAuth:** Google OAuth is currently in **Testing** mode. Only Google accounts added as test users can sign in with Google until the app's publishing and verification requirements are addressed.

### 4. User Dashboard
- Personal dashboard.
- Profile management.
- Shipment calculation history.
- Reopen previous shipment calculations.
- Delete saved calculations.

### 5. Secure Backend Architecture
- Supabase authentication.
- Supabase PostgreSQL database.
- Row Level Security (RLS).
- Supabase Edge Functions for backend comparison requests.
- Server-side shipment input validation.
- Per-user API rate-limiting architecture.
- Provider-neutral courier integration architecture.

---

## 🛠️ Technology Stack

| Category | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Styling | CSS |
| Programming Language | JavaScript |
| Backend | Supabase Edge Functions |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Database Security | Row Level Security (RLS) |
| Testing | Vitest |
| Deployment | Vercel |
| Version Control | Git & GitHub |

---

## 🎨 Design

Shipora follows a modern technology-inspired visual identity.

**Primary colors:**
- Midnight Navy: `#101C2C`
- Navy Card: `#17263B`
- Electric Blue: `#2563EB`
- Teal: `#20C997`
- Orange: `#FF8A24`
- Light Grey: `#F1F5F9`

Typography:
- Manrope
- Inter

---

## ⚙️ Getting Started

Follow these steps to run Shipora locally.

### Prerequisites

Install the following:

- Node.js
- npm
- Git
- A Supabase account

### 1. Clone the Repository

```bash
git clone https://github.com/antrikshjaiswal0713/Logistics_comparator.git
```

### 2. Navigate to the Project

```bash
cd Logistics_comparator
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

Add your Supabase project credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Use your own Supabase project values.

**Security:** Never commit `.env` files, service-role keys, database passwords, or provider secrets to GitHub.

### 5. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

### 6. Run Tests

```bash
npm test
```

### 7. Build the Project

```bash
npm run build
```

---

## 🏗️ Project Architecture

Shipora uses a frontend and backend architecture designed to support future courier integrations.

```text
                    SHIPORA
                       |
              React + Vite Frontend
                       |
          +------------+------------+
          |                         |
     Authentication           Shipment Calculator
          |                         |
       Supabase                Comparison API
          |                         |
          +------------+------------+
                       |
              Supabase Backend
                       |
               Edge Functions
                       |
             Provider Adapter Layer
                       |
          Future Courier Integrations
```

The provider adapter architecture is designed to allow courier services to be integrated independently without tightly coupling the frontend to individual providers.

---

## 🔐 Security

Security is an important part of Shipora's architecture.

Current security measures include:

- Supabase authentication and session management.
- Row Level Security for user-owned data.
- Server-side shipment input validation.
- Backend verification of authenticated requests.
- Restricted frontend exposure of credentials.
- API rate-limiting controls.
- Sanitization of provider error messages.

Courier provider credentials will be stored securely on the backend rather than exposed through frontend environment variables.

---

## 🚀 Development Roadmap

| Feature | Status |
|---|---|
| Modern responsive frontend | Implemented |
| Shipment calculator | Implemented |
| User registration and login | Implemented |
| User dashboard | Implemented |
| Shipment calculation history | Implemented |
| Supabase backend | Implemented |
| Provider-neutral comparison architecture | Implemented |
| Backend rate limiting | Implemented in source |
| Partial provider failure handling | Implemented in source |
| Google OAuth | Implemented & tested live (Testing mode) |
| Live courier API integrations | Planned |
| Real-time courier rate comparison | Planned |
| Production courier integrations | Planned |

---

## 📦 Future Courier Integrations

Shipora is being designed to support authorized courier API integrations.

Potential providers under consideration include:

- Shiprocket
- Delhivery
- iThink Logistics

Actual integrations depend on provider approval, API access, commercial terms, and permission to display and compare their rates.

---

## 🤝 Contributing

Contributions, suggestions, and ideas are welcome.

If you would like to contribute:

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test your implementation.
5. Submit a Pull Request.

---

## ⚠️ Disclaimer

Shipora is an independent project under development. It is not currently an official partner or representative of any courier company.

Courier names and services mentioned are for potential integration purposes only. Demonstration prices must not be treated as actual shipping quotations.

Live courier services will be offered only after the required API access and permissions are obtained.

---

## 👨‍💻 Project

**Project Name:** Shipora  
**Category:** Logistics Technology / SaaS  
**Target Market:** Indian E-commerce Sellers, Small Businesses and Individuals  
**Repository:** https://github.com/antrikshjaiswal0713/Logistics_comparator  
**Deployment:** https://logisticscomparator-bxwq.vercel.app/

---

### Building smarter shipping decisions with Shipora. 🚚
