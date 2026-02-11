import express from 'express';
import * as dotenv from 'dotenv';
import { pool } from './database';
import { EventStore } from './infrastructure/EventStore';
import { SnapshotRepository } from './infrastructure/SnapshotRepository';
import { ProjectionRepository } from './infrastructure/ProjectionRepository';
import { ProjectionUpdater } from './infrastructure/ProjectionUpdater';
import { CommandHandler } from './application/CommandHandler';
import { QueryHandler } from './application/QueryHandler';
import { createRouter } from './api/routes';

dotenv.config();

const app = express();
const PORT = process.env.API_PORT || 8080;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Initialize services
const eventStore = new EventStore();
const snapshotRepo = new SnapshotRepository();
const projectionRepo = new ProjectionRepository();
const projectionUpdater = new ProjectionUpdater(projectionRepo, eventStore);
const commandHandler = new CommandHandler(eventStore, snapshotRepo, projectionUpdater);
const queryHandler = new QueryHandler(eventStore, projectionRepo);

// Setup routes
const router = createRouter(commandHandler, queryHandler, projectionUpdater);
app.use('/', router);

// Start server
async function startServer() {
  try {
    // Test database connection
    await pool.query('SELECT NOW()');
    console.log('Database connection established');

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await pool.end();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nShutting down gracefully...');
  await pool.end();
  process.exit(0);
});

startServer();
