export const paymentGateways = {
  razorpay: async (deposit) => ({ success: true, gatewayRef: `rzp_${deposit.id}` }),
  cashfree: async (deposit) => ({ success: true, gatewayRef: `cf_${deposit.id}` }),
  payu: async (deposit) => ({ success: true, gatewayRef: `payu_${deposit.id}` }),
  phonepe: async (deposit) => ({ success: true, gatewayRef: `pp_${deposit.id}` })
};

export const payoutGateways = {
  razorpay: async (withdrawal) => ({ success: true, gatewayRef: `rzp_payout_${withdrawal.id}` }),
  cashfree: async (withdrawal) => ({ success: true, gatewayRef: `cf_payout_${withdrawal.id}` }),
  bank: async (withdrawal) => ({ success: true, gatewayRef: `bank_${withdrawal.id}` })
};
