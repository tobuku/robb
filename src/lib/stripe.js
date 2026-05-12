import { loadStripe } from '@stripe/stripe-js'
import { supabase } from './supabase.js'

let stripePromise

export function getStripe() {
  if (!stripePromise) {
    stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)
  }
  return stripePromise
}

// Trigger escrow deposit for a phase.
// Calls a Supabase edge function that creates the PaymentIntent on the server.
export async function depositToEscrow(phaseId, amountCents) {
  const { data, error } = await supabase.functions.invoke('create-payment-intent', {
    body: { phase_id: phaseId, amount: amountCents },
  })
  if (error) throw error
  return data // { clientSecret, paymentIntentId }
}

// Trigger payout release for an approved phase.
// Called after investor approves — edge function handles Stripe transfer minus platform fee.
export async function releaseFunds(phaseId) {
  const { data, error } = await supabase.functions.invoke('release-funds', {
    body: { phase_id: phaseId },
  })
  if (error) throw error
  return data
}

// Initiate Stripe Connect onboarding for a contractor.
export async function createConnectOnboardingLink(returnUrl) {
  const { data, error } = await supabase.functions.invoke('connect-onboard', {
    body: { return_url: returnUrl },
  })
  if (error) throw error
  return data // { url }
}

export function formatCurrency(cents) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)
}
