# India Address Data API - SaaS Platform

A production-grade Software-as-a-Service platform providing comprehensive REST API for India's complete village-level geographical data. Built for B2B clients who need reliable, standardized address data for drop-down menus and form autocomplete functionality.

## Business Model

### For B2B Clients
- Ready-to-use API eliminating the need to maintain local geographical databases
- Standardized address format: Area Name (Village), Sub-District, District, State, India
- Tiered subscription plans (Free, Premium, Pro, Unlimited)

### Success Criteria
- Successfully import and normalize data for all Indian states, districts, sub-districts, and villages
- Achieve sub-100ms API response time for 95% of requests
- Support 1M+ daily API requests at full scale
- Provide intuitive dashboards for both administrators and B2B clients

## Project Structure

```
Capstone Project/
|-- backend/                 # Node.js API server with authentication
|-- frontend/               # React.js B2B client portal
|-- admin-panel/           # React.js admin dashboard
|-- data-processing/        # Python scripts for data cleaning
|-- database/              # Database schemas and migrations
|-- all-india-villages-master-list-excel/  # Raw dataset
```

## Core Features

### Data Coverage
- All Indian states, districts, sub-districts, villages
- Hierarchical address structure
- Standardized formatting

### API Endpoints
- Search by name with autocomplete
- Filter by hierarchy (State/District/Sub-District/Village)
- Rate limiting per subscription tier
- Usage analytics and monitoring

### B2B Portal Features
- Self-registration and onboarding
- API key generation and management
- Usage monitoring and analytics
- Subscription management

### Admin Panel
- User management and permissions
- API key issuance and revocation
- Comprehensive analytics dashboards
- System monitoring

### Security & Scalability
- JWT authentication
- API key + secret authentication
- Redis caching for performance
- PostgreSQL with optimized indexing
- Rate limiting and usage tracking

## Technology Stack

- **Backend**: Node.js, Express, PostgreSQL, Redis
- **Frontend**: React.js, Tailwind CSS, Chart.js
- **Authentication**: JWT, API Keys
- **Caching**: Redis
- **Database**: PostgreSQL with optimized indexing
- **Deployment**: Docker, Vercel Edge

## Subscription Tiers

| Tier | Requests/Month | Features | Price |
|------|----------------|----------|-------|
| Free | 1,000 | Basic API access | $0 |
| Premium | 10,000 | Advanced search, analytics | $49/mo |
| Pro | 100,000 | Priority support, custom integrations | $199/mo |
| Unlimited | Unlimited | Full API access, dedicated support | $999/mo |

## Getting Started

1. Set up PostgreSQL database and Redis cache
2. Run data processing scripts to import and normalize data
3. Configure environment variables for authentication
4. Start the API server with rate limiting
5. Launch B2B client portal and admin panel

## API Documentation

- `GET /api/states` - Get all Indian states
- `GET /api/districts/:state` - Get districts by state
- `GET /api/subdistricts/:state/:district` - Get sub-districts
- `GET /api/villages/:state/:district/:subdistrict` - Get villages
- `GET /api/search` - Search with autocomplete
- `POST /api/auth/register` - B2B client registration
- `POST /api/auth/login` - Authentication

## Team

- Aditya Garodi
- Sarath Malisetti  
- Sharique Raza
- Vrinda Khandelwal
- Ramdhan Saini
