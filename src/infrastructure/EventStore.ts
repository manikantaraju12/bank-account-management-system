import { v4 as uuidv4 } from 'uuid';
import { query, getClient } from '../database';
import { DomainEvent } from '../types';

export class EventStore {
  async saveEvent(
    aggregateId: string,
    aggregateType: string,
    eventType: string,
    eventData: any
  ): Promise<DomainEvent> {
    const client = await getClient();
    try {
      await client.query('BEGIN');

      // Get the next event number for this aggregate
      const eventNumberResult = await client.query(
        'SELECT COALESCE(MAX(event_number), 0) + 1 as next_number FROM events WHERE aggregate_id = $1',
        [aggregateId]
      );
      const eventNumber = eventNumberResult.rows[0].next_number;

      const event: DomainEvent = {
        eventId: uuidv4(),
        aggregateId,
        aggregateType,
        eventType,
        eventData,
        eventNumber,
        timestamp: new Date(),
        version: 1,
      };

      await client.query(
        `INSERT INTO events (event_id, aggregate_id, aggregate_type, event_type, event_data, event_number, timestamp, version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          event.eventId,
          event.aggregateId,
          event.aggregateType,
          event.eventType,
          JSON.stringify(event.eventData),
          event.eventNumber,
          event.timestamp,
          event.version,
        ]
      );

      await client.query('COMMIT');
      return event;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async saveEvents(events: Omit<DomainEvent, 'eventId' | 'eventNumber' | 'timestamp'>[]): Promise<DomainEvent[]> {
    const client = await getClient();
    try {
      await client.query('BEGIN');

      const savedEvents: DomainEvent[] = [];

      for (const eventData of events) {
        const eventNumberResult = await client.query(
          'SELECT COALESCE(MAX(event_number), 0) + 1 as next_number FROM events WHERE aggregate_id = $1',
          [eventData.aggregateId]
        );
        const eventNumber = eventNumberResult.rows[0].next_number;

        const event: DomainEvent = {
          eventId: uuidv4(),
          aggregateId: eventData.aggregateId,
          aggregateType: eventData.aggregateType,
          eventType: eventData.eventType,
          eventData: eventData.eventData,
          eventNumber,
          timestamp: new Date(),
          version: eventData.version,
        };

        await client.query(
          `INSERT INTO events (event_id, aggregate_id, aggregate_type, event_type, event_data, event_number, timestamp, version)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            event.eventId,
            event.aggregateId,
            event.aggregateType,
            event.eventType,
            JSON.stringify(event.eventData),
            event.eventNumber,
            event.timestamp,
            event.version,
          ]
        );

        savedEvents.push(event);
      }

      await client.query('COMMIT');
      return savedEvents;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getEventsForAggregate(aggregateId: string, fromEventNumber: number = 0): Promise<DomainEvent[]> {
    const result = await query(
      `SELECT event_id, aggregate_id, aggregate_type, event_type, event_data, event_number, timestamp, version
       FROM events
       WHERE aggregate_id = $1 AND event_number > $2
       ORDER BY event_number ASC`,
      [aggregateId, fromEventNumber]
    );

    return result.rows.map((row: any) => ({
      eventId: row.event_id,
      aggregateId: row.aggregate_id,
      aggregateType: row.aggregate_type,
      eventType: row.event_type,
      eventData: row.event_data,
      eventNumber: row.event_number,
      timestamp: row.timestamp,
      version: row.version,
    }));
  }

  async getEventsUpToTimestamp(aggregateId: string, timestamp: Date): Promise<DomainEvent[]> {
    const result = await query(
      `SELECT event_id, aggregate_id, aggregate_type, event_type, event_data, event_number, timestamp, version
       FROM events
       WHERE aggregate_id = $1 AND timestamp <= $2
       ORDER BY event_number ASC`,
      [aggregateId, timestamp]
    );

    return result.rows.map((row: any) => ({
      eventId: row.event_id,
      aggregateId: row.aggregate_id,
      aggregateType: row.aggregate_type,
      eventType: row.event_type,
      eventData: row.event_data,
      eventNumber: row.event_number,
      timestamp: row.timestamp,
      version: row.version,
    }));
  }

  async getAllEvents(fromEventNumber: number = 0): Promise<DomainEvent[]> {
    const result = await query(
      `SELECT event_id, aggregate_id, aggregate_type, event_type, event_data, event_number, timestamp, version
       FROM events
       WHERE event_number > $1
       ORDER BY timestamp ASC, event_number ASC`,
      [fromEventNumber]
    );

    return result.rows.map((row: any) => ({
      eventId: row.event_id,
      aggregateId: row.aggregate_id,
      aggregateType: row.aggregate_type,
      eventType: row.event_type,
      eventData: row.event_data,
      eventNumber: row.event_number,
      timestamp: row.timestamp,
      version: row.version,
    }));
  }

  async getTotalEventCount(): Promise<number> {
    const result = await query('SELECT COUNT(*) as count FROM events');
    return parseInt(result.rows[0].count, 10);
  }

  async aggregateExists(aggregateId: string): Promise<boolean> {
    const result = await query(
      'SELECT 1 FROM events WHERE aggregate_id = $1 LIMIT 1',
      [aggregateId]
    );
    return result.rows.length > 0;
  }
}
