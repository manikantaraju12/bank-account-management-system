import { v4 as uuidv4 } from 'uuid';
import { query, getClient } from '../database';
import { Snapshot, AccountState } from '../types';

export class SnapshotRepository {
  async saveSnapshot(aggregateId: string, state: AccountState, lastEventNumber: number): Promise<void> {
    const client = await getClient();
    try {
      await client.query('BEGIN');

      // Convert Set to Array for JSON serialization
      const snapshotData = {
        ...state,
        processedTransactions: Array.from(state.processedTransactions),
      };

      // Delete existing snapshot for this aggregate (only keep the latest)
      await client.query('DELETE FROM snapshots WHERE aggregate_id = $1', [aggregateId]);

      // Insert new snapshot
      await client.query(
        `INSERT INTO snapshots (snapshot_id, aggregate_id, snapshot_data, last_event_number, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [uuidv4(), aggregateId, JSON.stringify(snapshotData), lastEventNumber, new Date()]
      );

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getSnapshot(aggregateId: string): Promise<Snapshot | null> {
    const result = await query(
      `SELECT snapshot_id, aggregate_id, snapshot_data, last_event_number, created_at
       FROM snapshots
       WHERE aggregate_id = $1`,
      [aggregateId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    const snapshotData = row.snapshot_data;

    // Convert Array back to Set
    if (snapshotData.processedTransactions) {
      snapshotData.processedTransactions = new Set(snapshotData.processedTransactions);
    } else {
      snapshotData.processedTransactions = new Set();
    }

    return {
      snapshotId: row.snapshot_id,
      aggregateId: row.aggregate_id,
      snapshotData: snapshotData as AccountState,
      lastEventNumber: row.last_event_number,
      createdAt: row.created_at,
    };
  }

  async deleteSnapshot(aggregateId: string): Promise<void> {
    await query('DELETE FROM snapshots WHERE aggregate_id = $1', [aggregateId]);
  }

  async deleteAllSnapshots(): Promise<void> {
    await query('DELETE FROM snapshots');
  }
}
