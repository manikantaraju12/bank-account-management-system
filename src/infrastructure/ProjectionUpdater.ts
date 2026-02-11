import { DomainEvent } from '../types';
import { ProjectionRepository } from './ProjectionRepository';
import { EventStore } from './EventStore';

export class ProjectionUpdater {
  constructor(
    private projectionRepo: ProjectionRepository,
    private eventStore: EventStore
  ) {}

  async updateProjections(event: DomainEvent): Promise<void> {
    await this.updateAccountSummaryProjection(event);
    await this.updateTransactionHistoryProjection(event);
    
    // Update projection status tracking
    // We use a global event counter based on timestamp ordering
    const totalEvents = await this.eventStore.getTotalEventCount();
    await this.projectionRepo.updateProjectionStatus('AccountSummaries', totalEvents);
    await this.projectionRepo.updateProjectionStatus('TransactionHistory', totalEvents);
  }

  private async updateAccountSummaryProjection(event: DomainEvent): Promise<void> {
    const accountId = event.aggregateId;

    switch (event.eventType) {
      case 'AccountCreated': {
        const data = event.eventData;
        await this.projectionRepo.saveAccountSummary({
          accountId: data.accountId,
          ownerName: data.ownerName,
          balance: data.initialBalance,
          currency: data.currency,
          status: 'OPEN',
          version: event.eventNumber,
        });
        break;
      }

      case 'MoneyDeposited': {
        const summary = await this.projectionRepo.getAccountSummary(accountId);
        if (summary) {
          summary.balance += event.eventData.amount;
          summary.version = event.eventNumber;
          await this.projectionRepo.saveAccountSummary(summary);
        }
        break;
      }

      case 'MoneyWithdrawn': {
        const summary = await this.projectionRepo.getAccountSummary(accountId);
        if (summary) {
          summary.balance -= event.eventData.amount;
          summary.version = event.eventNumber;
          await this.projectionRepo.saveAccountSummary(summary);
        }
        break;
      }

      case 'AccountClosed': {
        const summary = await this.projectionRepo.getAccountSummary(accountId);
        if (summary) {
          summary.status = 'CLOSED';
          summary.version = event.eventNumber;
          await this.projectionRepo.saveAccountSummary(summary);
        }
        break;
      }
    }
  }

  private async updateTransactionHistoryProjection(event: DomainEvent): Promise<void> {
    const accountId = event.aggregateId;

    switch (event.eventType) {
      case 'AccountCreated': {
        const data = event.eventData;
        if (data.initialBalance > 0) {
          await this.projectionRepo.saveTransaction({
            transactionId: `initial-${accountId}`,
            accountId: data.accountId,
            type: 'INITIAL',
            amount: data.initialBalance,
            description: 'Initial balance',
            timestamp: event.timestamp,
          });
        }
        break;
      }

      case 'MoneyDeposited': {
        await this.projectionRepo.saveTransaction({
          transactionId: event.eventData.transactionId,
          accountId,
          type: 'DEPOSIT',
          amount: event.eventData.amount,
          description: event.eventData.description,
          timestamp: event.timestamp,
        });
        break;
      }

      case 'MoneyWithdrawn': {
        await this.projectionRepo.saveTransaction({
          transactionId: event.eventData.transactionId,
          accountId,
          type: 'WITHDRAWAL',
          amount: event.eventData.amount,
          description: event.eventData.description,
          timestamp: event.timestamp,
        });
        break;
      }
    }
  }

  async rebuildAllProjections(): Promise<void> {
    // Clear existing projections
    await this.projectionRepo.deleteAllAccountSummaries();
    await this.projectionRepo.deleteAllTransactionHistory();
    await this.projectionRepo.resetProjectionStatus();

    // Replay all events
    const events = await this.eventStore.getAllEvents();

    for (const event of events) {
      await this.updateProjections(event);
    }

    console.log(`Rebuilt projections from ${events.length} events`);
  }
}
