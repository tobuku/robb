// Supabase Edge Function: create-payment-intent
// Creates a Stripe PaymentIntent for escrow deposit
// Deploy: supabase functions deploy create-payment-intent

import Stripe from 'https://esm.sh/stripe@16.2.0?target=deno'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-12-18.acacia' })

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const { phase_id, amount } = await req.json()

  if (!phase_id || !amount) {
    return new Response(JSON.stringify({ error: 'phase_id and amount required' }), { status: 400, headers: corsHeaders })
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency: 'usd',
    metadata: { phase_id },
    automatic_payment_methods: { enabled: true },
  })

  // Record transaction
  await supabase.from('transactions').insert({
    phase_id,
    stripe_payment_intent_id: paymentIntent.id,
    amount,
    fee: Math.round(amount * 0.015), // 1.5% platform fee
    status: 'pending',
  })

  return new Response(
    JSON.stringify({ clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
})
