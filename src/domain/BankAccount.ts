import {
  AccountState,
  AccountCreatedEvent,
  MoneyDepositedEvent,
  MoneyWithdrawnEvent,
  AccountClosedEvent,
  DomainEvent,
} from '../types';

export class BankAccount {
  private state: AccountState;

  constructor(accountId?: string) {
    this.state = {
      accountId: accountId || '',
      ownerName: '',
      balance: 0,
      currency: 'USD',
      status: 'OPEN',
      version: 0,
      processedTransactions: new Set<string>(),
    };
  }

  // Apply events to rebuild state
  applyEvent(event: DomainEvent): void {
    switch (event.eventType) {
      case 'AccountCreated':
        this.applyAccountCreated(event.eventData as AccountCreatedEvent);
        break;
      case 'MoneyDeposited':
        this.applyMoneyDeposited(event.eventData as MoneyDepositedEvent);
        break;
      case 'MoneyWithdrawn':
        this.applyMoneyWithdrawn(event.eventData as MoneyWithdrawnEvent);
        break;
      case 'AccountClosed':
        this.applyAccountClosed(event.eventData as AccountClosedEvent);
        break;
      default:
        throw new Error(`Unknown event type: ${event.eventType}`);
    }
    this.state.version = event.eventNumber;
  }

  private applyAccountCreated(event: AccountCreatedEvent): void {
    this.state.accountId = event.accountId;
    this.state.ownerName = event.ownerName;
    this.state.balance = event.initialBalance;
    this.state.currency = event.currency;
    this.state.status = 'OPEN';
  }

  private applyMoneyDeposited(event: MoneyDepositedEvent): void {
    this.state.balance += event.amount;
    this.state.processedTransactions.add(event.transactionId);
  }

  private applyMoneyWithdrawn(event: MoneyWithdrawnEvent): void {
    this.state.balance -= event.amount;
    this.state.processedTransactions.add(event.transactionId);
  }

  private applyAccountClosed(event: AccountClosedEvent): void {
    this.state.status = 'CLOSED';
  }

  // Business logic validations
  canDeposit(transactionId: string, amount: number): { valid: boolean; error?: string } {
    if (this.state.status === 'CLOSED') {
      return { valid: false, error: 'Cannot deposit to a closed account' };
    }
    if (amount <= 0) {
      return { valid: false, error: 'Deposit amount must be positive' };
    }
    if (this.state.processedTransactions.has(transactionId)) {
      return { valid: false, error: 'Transaction already processed (duplicate transactionId)' };
    }
    return { valid: true };
  }

  canWithdraw(transactionId: string, amount: number): { valid: boolean; error?: string } {
    if (this.state.status === 'CLOSED') {
      return { valid: false, error: 'Cannot withdraw from a closed account' };
    }
    if (amount <= 0) {
      return { valid: false, error: 'Withdrawal amount must be positive' };
    }
    if (this.state.balance < amount) {
      return { valid: false, error: 'Insufficient funds' };
    }
    if (this.state.processedTransactions.has(transactionId)) {
      return { valid: false, error: 'Transaction already processed (duplicate transactionId)' };
    }
    return { valid: true };
  }

  canClose(): { valid: boolean; error?: string } {
    if (this.state.status === 'CLOSED') {
      return { valid: false, error: 'Account is already closed' };
    }
    if (this.state.balance !== 0) {
      return { valid: false, error: 'Cannot close account with non-zero balance' };
    }
    return { valid: true };
  }

  getState(): AccountState {
    return { ...this.state, processedTransactions: new Set(this.state.processedTransactions) };
  }

  loadFromSnapshot(snapshot: AccountState): void {
    this.state = {
      ...snapshot,
      processedTransactions: new Set(snapshot.processedTransactions),
    };
  }
}
