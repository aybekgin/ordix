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
import taskStatusRouter from './routes/taskStatus';
import { errorHandler, notFound } from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.SERVER_PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/users', usersRouter);
app.use('/api/companies', companiesRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/projects', projectColumnsRouter);
app.use('/api/projects/:projectId/members', projectMembersRouter);
app.use('/api/issues', issuesRouter);
app.use('/api/issues', issueResponsiblesRouter);
app.use('/api/task-status', taskStatusRouter);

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
