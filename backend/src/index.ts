// SPDX-License-Identifier: AGPL-3.0-only

import 'reflect-metadata';
import './types'; // Load type augmentations
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './config/database';
import usersRouter from './routes/users';
import authRouter from './routes/auth';
import adminRouter from './routes/admin';
import companiesRouter from './routes/companies';
import projectsRouter from './routes/projects';
import projectColumnsRouter from './routes/projectColumns';
import projectMembersRouter from './routes/projectMembers';
import issuesRouter from './routes/issues';
import issueResponsiblesRouter from './routes/issueResponsibles';
import issueUpdatesRouter from './routes/issueUpdates';
import sprintReleasesRouter from './routes/sprintReleases';
import reportsRouter from './routes/reports';
import { errorHandler, notFound } from './middleware/errorHandler';
import { keycloakAuthMiddleware, requireOrdixUser } from './middleware/keycloakAuthMiddleware';

// Load environment variables
dotenv.config(); // Load .env
dotenv.config({ path: '.env.local' }); // Load .env.local (overrides .env, not committed to git)

const app = express();
const PORT = process.env.SERVER_PORT || 3001;

// Middleware
const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server / curl (no Origin header)
      if (!origin) return callback(null, true);
      if (corsOrigins.includes('*') || corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
  }),
);
app.use(express.json());

// Public routes (no authentication required)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);

// Protected routes (require Keycloak authentication + Ordix user)
app.use('/api/admin', keycloakAuthMiddleware, requireOrdixUser, adminRouter);
app.use('/api/users', keycloakAuthMiddleware, requireOrdixUser, usersRouter);
app.use('/api/companies', keycloakAuthMiddleware, requireOrdixUser, companiesRouter);
app.use('/api/projects', keycloakAuthMiddleware, requireOrdixUser, projectsRouter);
app.use('/api/projects', keycloakAuthMiddleware, requireOrdixUser, projectColumnsRouter);
app.use('/api/projects/:projectId/members', keycloakAuthMiddleware, requireOrdixUser, projectMembersRouter);
app.use('/api/issues', keycloakAuthMiddleware, requireOrdixUser, issuesRouter);
app.use('/api/issues', keycloakAuthMiddleware, requireOrdixUser, issueResponsiblesRouter);
app.use('/api/updates', keycloakAuthMiddleware, requireOrdixUser, issueUpdatesRouter);
app.use('/api/sprint-releases', keycloakAuthMiddleware, requireOrdixUser, sprintReleasesRouter);
app.use('/api/reports', keycloakAuthMiddleware, requireOrdixUser, reportsRouter);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
async function start() {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
