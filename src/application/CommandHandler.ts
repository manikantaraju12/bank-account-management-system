import { BankAccount } from '../domain/BankAccount';
import { EventStore } from '../infrastructure/EventStore';
import { SnapshotRepository } from '../infrastructure/SnapshotRepository';
import { ProjectionUpdater } from '../infrastructure/ProjectionUpdater';
import {
  CreateAccountCommand,
  DepositMoneyCommand,
  WithdrawMoneyCommand,
  CloseAccountCommand,
  DomainEvent,
} from '../types';

const SNAPSHOT_FREQUENCY = 50;

export class CommandHandler {
  constructor(
    private eventStore: EventStore,
    private snapshotRepo: SnapshotRepository,
    private projectionUpdater: ProjectionUpdater
  ) {}

  private async loadAggregate(accountId: string): Promise<BankAccount> {
    const account = new BankAccount(accountId);

    // Try to load from snapshot first
    const snapshot = await this.snapshotRepo.getSnapshot(accountId);
    if (snapshot) {
      account.loadFromSnapshot(snapshot.snapshotData);
      // Load events after the snapshot
      const events = await this.eventStore.getEventsForAggregate(accountId, snapshot.lastEventNumber);
      for (const event of events) {
        account.applyEvent(event);
      }
    } else {
      // Load all events from the beginning
      const events = await this.eventStore.getEventsForAggregate(accountId);
      for (const event of events) {
        account.applyEvent(event);
      }
    }

    return account;
  }

  private async createSnapshotIfNeeded(accountId: string, eventNumber: number): Promise<void> {
    // Create snapshot every 50 events
    if (eventNumber % SNAPSHOT_FREQUENCY === 0) {
      const account = await this.loadAggregate(accountId);
      const state = account.getState();
      await this.snapshotRepo.saveSnapshot(accountId, state, eventNumber);
      console.log(`Created snapshot for account ${accountId} at event ${eventNumber}`);
    }
  }

  async handleCreateAccount(command: CreateAccountCommand): Promise<void> {
    // Check if account already exists
    const exists = await this.eventStore.aggregateExists(command.accountId);
    if (exists) {
      throw new Error('CONFLICT:Account already exists');
    }

    // Validate
    if (!command.accountId || !command.ownerName) {
      throw new Error('BAD_REQUEST:AccountId and ownerName are required');
    }

    if (command.initialBalance < 0) {
      throw new Error('BAD_REQUEST:Initial balance cannot be negative');
    }

    // Create event
    const event = await this.eventStore.saveEvent(
      command.accountId,
      'BankAccount',
      'AccountCreated',
      {
        accountId: command.accountId,
        ownerName: command.ownerName,
        initialBalance: command.initialBalance,
        currency: command.currency || 'USD',
      }
    );

    // Update projections
    await this.projectionUpdater.updateProjections(event);

    // Check for snapshot
    await this.createSnapshotIfNeeded(command.accountId, event.eventNumber);
  }

  async handleDepositMoney(command: DepositMoneyCommand): Promise<void> {
    // Check if account exists
    const exists = await this.eventStore.aggregateExists(command.accountId);
    if (!exists) {
      throw new Error('NOT_FOUND:Account not found');
    }

    // Load aggregate
    const account = await this.loadAggregate(command.accountId);

    // Validate
    const validation = account.canDeposit(command.transactionId, command.amount);
    if (!validation.valid) {
      throw new Error(`CONFLICT:${validation.error}`);
    }

    // Create event
    const event = await this.eventStore.saveEvent(
      command.accountId,
      'BankAccount',
      'MoneyDeposited',
      {
        transactionId: command.transactionId,
        amount: command.amount,
        description: command.description,
        timestamp: new Date(),
      }
    );

    // Update projections
    await this.projectionUpdater.updateProjections(event);

    // Check for snapshot
    await this.createSnapshotIfNeeded(command.accountId, event.eventNumber);
  }

  async handleWithdrawMoney(command: WithdrawMoneyCommand): Promise<void> {
    // Check if account exists
    const exists = await this.eventStore.aggregateExists(command.accountId);
    if (!exists) {
      throw new Error('NOT_FOUND:Account not found');
    }

    // Load aggregate
    const account = await this.loadAggregate(command.accountId);

    // Validate
    const validation = account.canWithdraw(command.transactionId, command.amount);
    if (!validation.valid) {
      throw new Error(`CONFLICT:${validation.error}`);
    }

    // Create event
    const event = await this.eventStore.saveEvent(
      command.accountId,
      'BankAccount',
      'MoneyWithdrawn',
      {
        transactionId: command.transactionId,
        amount: command.amount,
        description: command.description,
        timestamp: new Date(),
      }
    );

    // Update projections
    await this.projectionUpdater.updateProjections(event);

    // Check for snapshot
    await this.createSnapshotIfNeeded(command.accountId, event.eventNumber);
  }

  async handleCloseAccount(command: CloseAccountCommand): Promise<void> {
    // Check if account exists
    const exists = await this.eventStore.aggregateExists(command.accountId);
    if (!exists) {
      throw new Error('NOT_FOUND:Account not found');
    }

    // Load aggregate
    const account = await this.loadAggregate(command.accountId);

    // Validate
    const validation = account.canClose();
    if (!validation.valid) {
      throw new Error(`CONFLICT:${validation.error}`);
    }

    // Create event
    const event = await this.eventStore.saveEvent(
      command.accountId,
      'BankAccount',
      'AccountClosed',
      {
        reason: command.reason,
        timestamp: new Date(),
      }
    );

    // Update projections
    await this.projectionUpdater.updateProjections(event);

    // Check for snapshot
    await this.createSnapshotIfNeeded(command.accountId, event.eventNumber);
  }
}
