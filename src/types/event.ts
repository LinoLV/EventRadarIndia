export type EventType = 'online' | 'offline' | 'hybrid';
export type PriceType = 'free' | 'paid';
export type EventStatus = 'pending' | 'approved' | 'rejected';

export interface EventRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  city: string;
  state: string;
  venue: string;
  address: string;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  timezone: string;
  eventType: EventType;
  priceType: PriceType;
  price: number | null;
  registrationUrl?: string;
  imageUrl: string;
  organizer: string;
  organizerWebsite?: string;
  additionalInfo?: string;
  status: EventStatus;
  submittedAt: string;
  featured?: boolean;
}

export interface EventSubmission {
  title: string;
  description: string;
  category: string;
  city: string;
  state: string;
  venue: string;
  address?: string;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  eventType: EventType;
  priceType: PriceType;
  price: number | null;
  registrationUrl?: string;
  imageUrl?: string;
  organizer: string;
  organizerWebsite?: string;
  additionalInfo?: string;
  submitterEmail: string;
}

export interface PendingEventRecord extends EventRecord {
  status: 'pending';
}

export type ValidationErrors = Record<string, string>;

export interface ValidationResult<T> {
  valid: boolean;
  errors: ValidationErrors;
  value?: T;
}
