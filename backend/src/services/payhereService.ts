import crypto from 'crypto';
import { env } from '../config/env';

export interface PayHereCheckoutPayload {
  sandbox: boolean;
  checkoutUrl: string;
  merchant_id: string;
  return_url: string;
  cancel_url: string;
  notify_url: string;
  order_id: string;
  items: string;
  currency: string;
  amount: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  hash: string;
}

function md5Upper(value: string): string {
  return crypto.createHash('md5').update(value).digest('hex').toUpperCase();
}

export function generatePayHereHash(
  merchantId: string,
  orderId: string,
  amountFormatted: string,
  currency: string,
  merchantSecret: string
): string {
  const secretHash = md5Upper(merchantSecret);
  return md5Upper(`${merchantId}${orderId}${amountFormatted}${currency}${secretHash}`);
}

export function verifyPayHereNotifySignature(params: {
  merchant_id: string;
  order_id: string;
  payhere_amount: string;
  payhere_currency: string;
  status_code: string;
  md5sig: string;
}): boolean {
  if (!env.payhere.merchantSecret || env.payhere.merchantSecret.startsWith('your_')) {
    // Allow sandbox testing when PayHere credentials are not yet configured only in non-production
    return env.nodeEnv !== 'production';
  }
  const secretHash = md5Upper(env.payhere.merchantSecret);
  const localSig = md5Upper(
    `${params.merchant_id}${params.order_id}${params.payhere_amount}${params.payhere_currency}${params.status_code}${secretHash}`
  );
  return localSig === (params.md5sig || '').toUpperCase();
}

export function buildPayHereCheckoutPayload(params: {
  orderId: string;
  items: string;
  amount: number;
  currency?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
}): PayHereCheckoutPayload {
  const currency = params.currency || 'LKR';
  const amountFormatted = params.amount.toFixed(2);
  const merchantId = env.payhere.merchantId || '1211149'; // Sandbox test placeholder
  const merchantSecret = env.payhere.merchantSecret || 'sandbox_secret';

  const hash = generatePayHereHash(
    merchantId,
    params.orderId,
    amountFormatted,
    currency,
    merchantSecret
  );

  const checkoutUrl = env.payhere.sandbox
    ? 'https://sandbox.payhere.lk/pay/checkout'
    : 'https://www.payhere.lk/pay/checkout';

  return {
    sandbox: env.payhere.sandbox,
    checkoutUrl,
    merchant_id: merchantId,
    return_url: env.payhere.returnUrl,
    cancel_url: env.payhere.cancelUrl,
    notify_url: env.payhere.notifyUrl,
    order_id: params.orderId,
    items: params.items,
    currency,
    amount: amountFormatted,
    first_name: params.firstName,
    last_name: params.lastName || 'Customer',
    email: params.email,
    phone: params.phone,
    address: params.address || 'Colombo',
    city: params.city || 'Colombo',
    country: 'Sri Lanka',
    hash,
  };
}
