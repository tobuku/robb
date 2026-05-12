// Supabase Edge Function: stripe-webhook
// Deploy: supabase functions deploy stripe-webhook
// Set secrets: supabase secrets set STRIPE_SECRET_KEY=sk_... STRIPE_WEBHOOK_SECRET=whsec_...

import Stripe from 'https://esm.sh/stripe@16.2.0?target=deno'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-12-18.acacia' })

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

Deno.serve(async (req) => {
  const signature = req.headers.get('stripe-signature')
  const body = await req.text()

  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature!, Deno.env.get('STRIPE_WEBHOOK_SECRET')!)
  } catch (err) {
    return new Response(`Webhook signature verification failed: ${err.message}`, { status: 400 })
  }

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const pi = event.data.object as Stripe.PaymentIntent
      const phaseId = pi.metadata?.phase_id
      if (phaseId) {
        await supabase.from('phases').update({ status: 'funded' }).eq('id', phaseId)
        await supabase.from('transactions').update({ status: 'held' }).eq('stripe_payment_intent_id', pi.id)
      }
      break
    }

    case 'payment_intent.payment_failed': {
      const pi = event.data.object as Stripe.PaymentIntent
      await supabase.from('transactions').update({ status: 'failed' }).eq('stripe_payment_intent_id', pi.id)
      break
    }

    case 'transfer.created': {
      // Contractor payout confirmed
      const transfer = event.data.object as Stripe.Transfer
      const phaseId = transfer.metadata?.phase_id
      if (phaseId) {
        await supabase.from('phases').update({ status: 'released' }).eq('id', phaseId)
        await supabase.from('transactions').update({ status: 'released' }).eq('phase_id', phaseId)
      }
      break
    }

    default:
      // Unhandled event type — log and ignore
      console.log(`Unhandled event type: ${event.type}`)
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
