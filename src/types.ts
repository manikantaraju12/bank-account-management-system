// Domain Events
export interface DomainEvent {
  eventId: string;
  aggregateId: string;
  aggregateType: string;
  eventType: string;
  eventData: any;
  eventNumber: number;
  timestamp: Date;
  version: number;
}

export interface AccountCreatedEvent {
  accountId: string;
  ownerName: string;
  initialBalance: number;
  currency: string;
}

export interface MoneyDepositedEvent {
  transactionId: string;
  amount: number;
  description?: string;
  timestamp: Date;
}

export interface MoneyWithdrawnEvent {
  transactionId: string;
  amount: number;
  description?: string;
  timestamp: Date;
}

export interface AccountClosedEvent {
  reason: string;
  timestamp: Date;
}

// Account State
export interface AccountState {
  accountId: string;
  ownerName: string;
  balance: number;
  currency: string;
  status: 'OPEN' | 'CLOSED';
  version: number;
  processedTransactions: Set<string>; // For idempotency
}

// Commands
export interface CreateAccountCommand {
  accountId: string;
  ownerName: string;
  initialBalance: number;
  currency: string;
}

export interface DepositMoneyCommand {
  accountId: string;
  amount: number;
  description?: string;
  transactionId: string;
}

export interface WithdrawMoneyCommand {
  accountId: string;
  amount: number;
  description?: string;
  transactionId: string;
}

export interface CloseAccountCommand {
  accountId: string;
  reason: string;
}

// Projections
export interface AccountSummary {
  accountId: string;
  ownerName: string;
  balance: number;
  currency: string;
  status: string;
  version: number;
}

export interface Transaction {
  transactionId: string;
  accountId: string;
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'INITIAL';
  amount: number;
  description?: string;
  timestamp: Date;
}

export interface PaginatedResult<T> {
  currentPage: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  items: T[];
}

export interface Snapshot {
  snapshotId: string;
  aggregateId: string;
  snapshotData: AccountState;
  lastEventNumber: number;
  createdAt: Date;
}

export interface ProjectionStatus {
  projectionName: string;
  lastProcessedEventNumber: number;
  lastUpdated: Date;
}
