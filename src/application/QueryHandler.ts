import { EventStore } from '../infrastructure/EventStore';
import { ProjectionRepository } from '../infrastructure/ProjectionRepository';
import { BankAccount } from '../domain/BankAccount';
import { AccountSummary, PaginatedResult, Transaction } from '../types';

export class QueryHandler {
  constructor(
    private eventStore: EventStore,
    private projectionRepo: ProjectionRepository
  ) {}

  async getAccountSummary(accountId: string): Promise<AccountSummary> {
    const summary = await this.projectionRepo.getAccountSummary(accountId);
    if (!summary) {
      throw new Error('NOT_FOUND:Account not found');
    }
    return summary;
  }

  async getAccountEvents(accountId: string): Promise<any[]> {
    const events = await this.eventStore.getEventsForAggregate(accountId);
    
    if (events.length === 0) {
      throw new Error('NOT_FOUND:Account not found');
    }

    return events.map((event) => ({
      eventId: event.eventId,
      eventType: event.eventType,
      eventNumber: event.eventNumber,
      data: event.eventData,
      timestamp: event.timestamp.toISOString(),
    }));
  }

  async getBalanceAtTimestamp(accountId: string, timestamp: Date): Promise<any> {
    const events = await this.eventStore.getEventsUpToTimestamp(accountId, timestamp);
    
    if (events.length === 0) {
      throw new Error('NOT_FOUND:Account not found or no events at specified time');
    }

    // Replay events to reconstruct state
    const account = new BankAccount(accountId);
    for (const event of events) {
      account.applyEvent(event);
    }

    const state = account.getState();

    return {
      accountId: accountId,
      balanceAt: state.balance,
      timestamp: timestamp.toISOString(),
    };
  }

  async getTransactionHistory(
    accountId: string,
    page: number = 1,
    pageSize: number = 10
  ): Promise<PaginatedResult<Transaction>> {
    // Check if account exists
    const summary = await this.projectionRepo.getAccountSummary(accountId);
    if (!summary) {
      throw new Error('NOT_FOUND:Account not found');
    }

    return await this.projectionRepo.getTransactionHistory(accountId, page, pageSize);
  }

  async getProjectionStatus(): Promise<any> {
    const totalEvents = await this.eventStore.getTotalEventCount();
    const projectionStatuses = await this.projectionRepo.getAllProjectionStatuses();

    return {
      totalEventsInStore: totalEvents,
      projections: projectionStatuses.map((status) => ({
        name: status.projectionName,
        lastProcessedEventNumberGlobal: status.lastProcessedEventNumber,
        lag: totalEvents - status.lastProcessedEventNumber,
      })),
    };
  }
}
