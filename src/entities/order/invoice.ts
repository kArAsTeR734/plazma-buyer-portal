import { orderFixture } from './data.ts';
import type { InvoicePaymentStatus, Payment } from './types.ts';

const invoicePaymentLabels: Readonly<Record<InvoicePaymentStatus, string>> = {
  unpaid: 'Не оплачено',
  processing: 'Платёж обрабатывается',
  paid: 'Оплачено',
};

export const notIssuedInvoice: Payment = {
  status: 'not-issued',
  heading: 'Счёт',
  label: 'Счёт ещё не выставлен',
};

export function issuedInvoice(status: InvoicePaymentStatus): Payment {
  return {
    status,
    heading: 'Статус оплаты',
    label: invoicePaymentLabels[status],
    note: orderFixture.invoice.note,
  };
}
