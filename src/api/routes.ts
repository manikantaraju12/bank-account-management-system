import express, { Request, Response, NextFunction } from 'express';
import { CommandHandler } from '../application/CommandHandler';
import { QueryHandler } from '../application/QueryHandler';
import { ProjectionUpdater } from '../infrastructure/ProjectionUpdater';

export function createRouter(
  commandHandler: CommandHandler,
  queryHandler: QueryHandler,
  projectionUpdater: ProjectionUpdater
) {
  const router = express.Router();

  // Root endpoint - API information
  router.get('/', (req: Request, res: Response) => {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Bank Account Management System</title>
        <style>
          body { font-family: Arial, sans-serif; max-width: 1200px; margin: 50px auto; padding: 20px; background: #f5f5f5; }
          h1 { color: #2c3e50; border-bottom: 3px solid #3498db; padding-bottom: 10px; }
          h2 { color: #34495e; margin-top: 30px; }
          .endpoint { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #3498db; }
          .method { display: inline-block; padding: 5px 10px; border-radius: 3px; font-weight: bold; margin-right: 10px; }
          .get { background: #27ae60; color: white; }
          .post { background: #e74c3c; color: white; }
          .path { font-family: monospace; color: #2c3e50; }
          .status { background: #27ae60; color: white; padding: 10px 20px; border-radius: 5px; display: inline-block; margin: 20px 0; }
          .test-account { background: #ecf0f1; padding: 15px; border-radius: 5px; margin: 20px 0; }
          a { color: #3498db; text-decoration: none; }
          a:hover { text-decoration: underline; }
        </style>
      </head>
      <body>
        <h1>🏦 Bank Account Management System</h1>
        <div class="status">✓ API Status: OPERATIONAL</div>
        <p><strong>Architecture:</strong> Event Sourcing & CQRS Pattern</p>
        <p><strong>Version:</strong> 1.0.0</p>

        <div class="test-account">
          <strong>Test Account Created:</strong><br>
          Account ID: <code>acc-test-12345</code><br>
          Owner: Jane Doe<br>
          <a href="/api/accounts/acc-test-12345" target="_blank">View Account →</a>
        </div>

        <h2>📍 Available Endpoints</h2>

        <h3>Health Check</h3>
        <div class="endpoint">
          <span class="method get">GET</span>
          <span class="path"><a href="/health" target="_blank">/health</a></span>
        </div>

        <h3>Command Endpoints (Write Operations)</h3>
        <div class="endpoint">
          <span class="method post">POST</span>
          <span class="path">/api/accounts</span>
          <br><small>Create a new account</small>
        </div>
        <div class="endpoint">
          <span class="method post">POST</span>
          <span class="path">/api/accounts/:accountId/deposit</span>
          <br><small>Deposit money into account</small>
        </div>
        <div class="endpoint">
          <span class="method post">POST</span>
          <span class="path">/api/accounts/:accountId/withdraw</span>
          <br><small>Withdraw money from account</small>
        </div>
        <div class="endpoint">
          <span class="method post">POST</span>
          <span class="path">/api/accounts/:accountId/close</span>
          <br><small>Close an account (balance must be zero)</small>
        </div>

        <h3>Query Endpoints (Read Operations)</h3>
        <div class="endpoint">
          <span class="method get">GET</span>
          <span class="path"><a href="/api/accounts/acc-test-12345" target="_blank">/api/accounts/:accountId</a></span>
          <br><small>Get account summary</small>
        </div>
        <div class="endpoint">
          <span class="method get">GET</span>
          <span class="path"><a href="/api/accounts/acc-test-12345/events" target="_blank">/api/accounts/:accountId/events</a></span>
          <br><small>Get complete event stream for account</small>
        </div>
        <div class="endpoint">
          <span class="method get">GET</span>
          <span class="path">/api/accounts/:accountId/balance-at/:timestamp</span>
          <br><small>Time-travel query: Get balance at specific timestamp</small>
        </div>
        <div class="endpoint">
          <span class="method get">GET</span>
          <span class="path"><a href="/api/accounts/acc-test-12345/transactions" target="_blank">/api/accounts/:accountId/transactions</a></span>
          <br><small>Get paginated transaction history</small>
        </div>

        <h3>System Endpoints</h3>
        <div class="endpoint">
          <span class="method get">GET</span>
          <span class="path"><a href="/api/projections/status" target="_blank">/api/projections/status</a></span>
          <br><small>Get projection synchronization status</small>
        </div>
        <div class="endpoint">
          <span class="method post">POST</span>
          <span class="path">/api/projections/rebuild</span>
          <br><small>Rebuild all projections from event store</small>
        </div>

        <h2>📚 Documentation</h2>
        <p>For complete API documentation and testing instructions, see:</p>
        <ul>
          <li><strong>README.md</strong> - Full documentation</li>
          <li><strong>QUICKSTART.md</strong> - Quick start guide</li>
          <li><strong>TESTING.md</strong> - Testing scenarios</li>
        </ul>

        <h2>🗄️ Database</h2>
        <p>
          Host: localhost:5432<br>
          Database: bank_db<br>
          User: bankuser
        </p>

        <footer style="margin-top: 50px; padding-top: 20px; border-top: 1px solid #ddd; color: #7f8c8d;">
          <p>Bank Account Management System © 2026 | Event Sourcing + CQRS Architecture</p>
        </footer>
      </body>
      </html>
    `);
  });

  // Health check endpoint
  router.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'healthy' });
  });

  // Command: Create Account
  router.post('/api/accounts', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accountId, ownerName, initialBalance, currency } = req.body;

      if (!accountId || !ownerName) {
        return res.status(400).json({ error: 'accountId and ownerName are required' });
      }

      await commandHandler.handleCreateAccount({
        accountId,
        ownerName,
        initialBalance: initialBalance || 0,
        currency: currency || 'USD',
      });

      res.status(202).json({ message: 'Account creation accepted' });
    } catch (error: any) {
      next(error);
    }
  });

  // Command: Deposit Money
  router.post('/api/accounts/:accountId/deposit', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accountId } = req.params;
      const { amount, description, transactionId } = req.body;

      if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Valid positive amount is required' });
      }

      if (!transactionId) {
        return res.status(400).json({ error: 'transactionId is required' });
      }

      await commandHandler.handleDepositMoney({
        accountId,
        amount,
        description,
        transactionId,
      });

      res.status(202).json({ message: 'Deposit accepted' });
    } catch (error: any) {
      next(error);
    }
  });

  // Command: Withdraw Money
  router.post('/api/accounts/:accountId/withdraw', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accountId } = req.params;
      const { amount, description, transactionId } = req.body;

      if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Valid positive amount is required' });
      }

      if (!transactionId) {
        return res.status(400).json({ error: 'transactionId is required' });
      }

      await commandHandler.handleWithdrawMoney({
        accountId,
        amount,
        description,
        transactionId,
      });

      res.status(202).json({ message: 'Withdrawal accepted' });
    } catch (error: any) {
      next(error);
    }
  });

  // Command: Close Account
  router.post('/api/accounts/:accountId/close', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accountId } = req.params;
      const { reason } = req.body;

      await commandHandler.handleCloseAccount({
        accountId,
        reason: reason || 'Account closed by user',
      });

      res.status(202).json({ message: 'Account closure accepted' });
    } catch (error: any) {
      next(error);
    }
  });

  // Query: Get Account Summary
  router.get('/api/accounts/:accountId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accountId } = req.params;
      const summary = await queryHandler.getAccountSummary(accountId);
      res.json(summary);
    } catch (error: any) {
      next(error);
    }
  });

  // Query: Get Account Events
  router.get('/api/accounts/:accountId/events', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accountId } = req.params;
      const events = await queryHandler.getAccountEvents(accountId);
      res.json(events);
    } catch (error: any) {
      next(error);
    }
  });

  // Query: Time Travel - Get Balance at Timestamp
  router.get('/api/accounts/:accountId/balance-at/:timestamp', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accountId, timestamp } = req.params;
      const date = new Date(decodeURIComponent(timestamp));

      if (isNaN(date.getTime())) {
        return res.status(400).json({ error: 'Invalid timestamp format' });
      }

      const result = await queryHandler.getBalanceAtTimestamp(accountId, date);
      res.json(result);
    } catch (error: any) {
      next(error);
    }
  });

  // Query: Get Transaction History (Paginated)
  router.get('/api/accounts/:accountId/transactions', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accountId } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 10;

      const result = await queryHandler.getTransactionHistory(accountId, page, pageSize);
      res.json(result);
    } catch (error: any) {
      next(error);
    }
  });

  // System: Rebuild Projections
  router.post('/api/projections/rebuild', async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Run rebuild asynchronously
      setImmediate(async () => {
        try {
          await projectionUpdater.rebuildAllProjections();
          console.log('Projection rebuild completed');
        } catch (error) {
          console.error('Error rebuilding projections:', error);
        }
      });

      res.status(202).json({ message: 'Projection rebuild initiated.' });
    } catch (error: any) {
      next(error);
    }
  });

  // System: Get Projection Status
  router.get('/api/projections/status', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = await queryHandler.getProjectionStatus();
      res.json(status);
    } catch (error: any) {
      next(error);
    }
  });

  // Error handling middleware
  router.use((error: any, req: Request, res: Response, next: NextFunction) => {
    const errorMessage = error.message || 'Internal server error';

    if (errorMessage.startsWith('NOT_FOUND:')) {
      return res.status(404).json({ error: errorMessage.replace('NOT_FOUND:', '') });
    }

    if (errorMessage.startsWith('CONFLICT:')) {
      return res.status(409).json({ error: errorMessage.replace('CONFLICT:', '') });
    }

    if (errorMessage.startsWith('BAD_REQUEST:')) {
      return res.status(400).json({ error: errorMessage.replace('BAD_REQUEST:', '') });
    }

    console.error('Unhandled error:', error);
    res.status(500).json({ error: 'Internal server error' });
  });

  return router;
}
