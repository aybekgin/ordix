# Ordix - Full Stack Application

A modern full-stack application built with:
- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React + Vite + TypeScript
- **State Management**: Zustand + React Query
- **Database**: PostgreSQL

## Project Structure

```
ordix/
├── backend/           # Node.js/Express API server
│   ├── src/
│   │   ├── config/    # Database configuration
│   │   ├── routes/    # API routes
│   │   ├── services/  # Business logic
│   │   ├── types/     # TypeScript types
│   │   └── index.ts   # Application entry point
│   └── package.json
├── frontend/          # React Vite application
│   ├── src/
│   │   ├── components/# React components
│   │   ├── hooks/     # Custom hooks
│   │   ├── stores/    # Zustand stores
│   │   ├── services/  # API services
│   │   ├── types/     # TypeScript types
│   │   └── App.tsx    # Main app component
│   └── package.json
├── docker-compose.yml # PostgreSQL database setup
└── package.json       # Root workspace configuration
```

## Getting Started

### Prerequisites
- Node.js 18+
- Docker and Docker Compose
- npm or yarn

### Installation

1. Clone the repository
2. Copy environment files:
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

3. Install dependencies (from root):
```bash
npm install
```

### Running Locally

#### Option 1: Start all services
```bash
# Start PostgreSQL
npm run docker:up

# In another terminal, start backend and frontend
npm run dev
```

#### Option 2: Start services separately

**Backend:**
```bash
cd backend
npm run dev
```

**Frontend:**
```bash
cd frontend
npm run dev
```

### Database

Start PostgreSQL container:
```bash
npm run docker:up
```

View database logs:
```bash
npm run docker:logs
```

Stop database:
```bash
npm run docker:down
```

Database will be automatically initialized with the `users` table on first backend run.

## Development Commands

### Root Commands
- `npm run dev` - Start backend and frontend simultaneously
- `npm run build` - Build both backend and frontend for production
- `npm run lint` - Run linters on both projects
- `npm run format` - Format code in both projects
- `npm run docker:up` - Start PostgreSQL database
- `npm run docker:down` - Stop PostgreSQL database
- `npm run docker:logs` - View PostgreSQL logs

### Backend Commands
```bash
cd backend
npm run dev        # Start development server
npm run build      # Build for production
npm run start      # Run production build
npm run lint       # Lint code
npm run format     # Format code
```

### Frontend Commands
```bash
cd frontend
npm run dev        # Start development server
npm run build      # Build for production
npm run preview    # Preview production build
npm run lint       # Lint code
npm run typecheck  # TypeScript type checking
```

## API Endpoints

### Health Check
- `GET /api/health` - Server health status

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

## Environment Variables

### Backend (.env)
```
DB_HOST=localhost
DB_PORT=5432
DB_USER=ordix_user
DB_PASSWORD=ordix_password
DB_NAME=ordix_db
SERVER_PORT=3001
NODE_ENV=development
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:3001/api
```

## Architecture

### Frontend State Management
- **Zustand**: Global UI state (user list, cache)
- **React Query**: Server state management and caching
- **Axios**: API requests with interceptors

### Backend Structure
- **Express**: HTTP server
- **pg**: PostgreSQL client
- **Services**: Business logic layer
- **Routes**: API endpoints
- **Middleware**: Error handling, CORS

## Database Schema

### users table
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
```

## Production Build

Backend:
```bash
cd backend
npm run build
npm run start
```

Frontend:
```bash
cd frontend
npm run build
# Serve the dist/ folder
```

## License

ISC
