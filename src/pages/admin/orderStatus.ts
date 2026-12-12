import type { OrderStatus, PaymentStatus } from '../../lib/types';

export function orderTone(status: OrderStatus) {
  if (status === 'delivered') return 'ok' as const;
  if (status === 'cancelled') return 'danger' as const;
  if (status === 'shipped' || status === 'packed') return 'info' as const;
  if (status === 'pending') return 'warn' as const;
  return 'neutral' as const;
}

export function paymentTone(status: PaymentStatus) {
  if (status === 'paid') return 'ok' as const;
  if (status === 'failed') return 'danger' as const;
  if (status === 'refunded') return 'info' as const;
  return 'warn' as const;
}
