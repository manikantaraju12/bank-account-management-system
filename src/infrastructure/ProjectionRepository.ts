import { query, getClient } from '../database';
import { AccountSummary, Transaction, PaginatedResult, ProjectionStatus } from '../types';

export class ProjectionRepository {
  // Account Summaries
  async saveAccountSummary(summary: AccountSummary): Promise<void> {
    await query(
      `INSERT INTO account_summaries (account_id, owner_name, balance, currency, status, version)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (account_id) 
       DO UPDATE SET 
         owner_name = EXCLUDED.owner_name,
         balance = EXCLUDED.balance,
         currency = EXCLUDED.currency,
         status = EXCLUDED.status,
         version = EXCLUDED.version`,
      [summary.accountId, summary.ownerName, summary.balance, summary.currency, summary.status, summary.version]
    );
  }

  async getAccountSummary(accountId: string): Promise<AccountSummary | null> {
    const result = await query(
      `SELECT account_id, owner_name, balance, currency, status, version
       FROM account_summaries
       WHERE account_id = $1`,
      [accountId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      accountId: row.account_id,
      ownerName: row.owner_name,
      balance: parseFloat(row.balance),
      currency: row.currency,
      status: row.status,
      version: parseInt(row.version, 10),
    };
  }

  async deleteAllAccountSummaries(): Promise<void> {
    await query('DELETE FROM account_summaries');
  }

  // Transaction History
  async saveTransaction(transaction: Transaction): Promise<void> {
    await query(
      `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (transaction_id) DO NOTHING`,
      [
        transaction.transactionId,
        transaction.accountId,
        transaction.type,
        transaction.amount,
        transaction.description || null,
        transaction.timestamp,
      ]
    );
  }

  async getTransactionHistory(
    accountId: string,
    page: number = 1,
    pageSize: number = 10
  ): Promise<PaginatedResult<Transaction>> {
    const offset = (page - 1) * pageSize;

    // Get total count
    const countResult = await query(
      'SELECT COUNT(*) as count FROM transaction_history WHERE account_id = $1',
      [accountId]
    );
    const totalCount = parseInt(countResult.rows[0].count, 10);

    // Get paginated results
    const result = await query(
      `SELECT transaction_id, account_id, type, amount, description, timestamp
       FROM transaction_history
       WHERE account_id = $1
       ORDER BY timestamp DESC
       LIMIT $2 OFFSET $3`,
      [accountId, pageSize, offset]
    );

    const items: Transaction[] = result.rows.map((row: any) => ({
      transactionId: row.transaction_id,
      accountId: row.account_id,
      type: row.type,
      amount: parseFloat(row.amount),
      description: row.description,
      timestamp: row.timestamp,
    }));

    return {
      currentPage: page,
      pageSize,
      totalPages: Math.ceil(totalCount / pageSize),
      totalCount,
      items,
    };
  }

  async deleteAllTransactionHistory(): Promise<void> {
    await query('DELETE FROM transaction_history');
  }

  // Projection Status
  async getProjectionStatus(projectionName: string): Promise<ProjectionStatus | null> {
    const result = await query(
      `SELECT projection_name, last_processed_event_number, last_updated
       FROM projection_status
       WHERE projection_name = $1`,
      [projectionName]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      projectionName: row.projection_name,
      lastProcessedEventNumber: row.last_processed_event_number,
      lastUpdated: row.last_updated,
    };
  }

  async getAllProjectionStatuses(): Promise<ProjectionStatus[]> {
    const result = await query(
      `SELECT projection_name, last_processed_event_number, last_updated
       FROM projection_status
       ORDER BY projection_name`
    );

    return result.rows.map((row: any) => ({
      projectionName: row.projection_name,
      lastProcessedEventNumber: row.last_processed_event_number,
      lastUpdated: row.last_updated,
    }));
  }

  async updateProjectionStatus(projectionName: string, lastProcessedEventNumber: number): Promise<void> {
    await query(
      `UPDATE projection_status
       SET last_processed_event_number = $2, last_updated = NOW()
       WHERE projection_name = $1`,
      [projectionName, lastProcessedEventNumber]
    );
  }

  async resetProjectionStatus(): Promise<void> {
    await query(`UPDATE projection_status SET last_processed_event_number = 0, last_updated = NOW()`);
  }
}
