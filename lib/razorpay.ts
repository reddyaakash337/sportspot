export type RazorpayOrderPayload = {
  amount: number
  currency?: string
  receipt?: string
}

export async function createRazorpayOrder(payload: RazorpayOrderPayload) {
  // Placeholder: wire your backend order creation here.
  return {
    id: 'order_placeholder',
    amount: payload.amount,
    currency: payload.currency ?? 'INR',
    receipt: payload.receipt ?? 'booking-receipt',
  }
}

export type RazorpayCheckoutPayload = {
  amountInRupees: number
  description: string
  contactPhone: string
  userName?: string
  userEmail?: string
}

export type RazorpayCheckoutSuccess = {
  razorpay_payment_id?: string
  razorpay_order_id?: string
  razorpay_signature?: string
}

export async function openRazorpayCheckout(
  payload: RazorpayCheckoutPayload
): Promise<RazorpayCheckoutSuccess> {
  const RazorpayCheckoutModule = await import('react-native-razorpay')
  const RazorpayCheckout =
    RazorpayCheckoutModule.default ?? RazorpayCheckoutModule

  const amountPaise = Math.round(payload.amountInRupees * 100)

  return RazorpayCheckout.open({
    name: 'SportSpot',
    description: payload.description,
    amount: amountPaise,
    currency: 'INR',
    prefill: {
      contact: payload.contactPhone,
      name: payload.userName ?? 'SportSpot Player',
      email: payload.userEmail ?? 'player@sportspot.app',
    },
    theme: { color: '#22c55e' },
  }) as Promise<RazorpayCheckoutSuccess>
}
