// Supabase Edge Function: release-funds
// Called when investor approves a phase — transfers funds to contractor minus platform fee
// Deploy: supabase functions deploy release-funds

import Stripe from 'https://esm.sh/stripe@16.2.0?target=deno'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

Deno.serve(async (req) => {
  const { phase_id } = await req.json()

  if (!phase_id) {
    return new Response(JSON.stringify({ error: 'phase_id required' }), { status: 400 })
  }

  // Load phase, transaction, and contractor's stripe account
  const { data: phase } = await supabase
    .from('phases')
    .select('*, project:projects(contractor_id)')
    .eq('id', phase_id)
    .single()

  if (!phase) {
    return new Response(JSON.stringify({ error: 'Phase not found' }), { status: 404 })
  }

  const { data: transaction } = await supabase
    .from('transactions')
    .select('*')
    .eq('phase_id', phase_id)
    .eq('status', 'held')
    .single()

  if (!transaction) {
    return new Response(JSON.stringify({ error: 'No held transaction found for this phase' }), { status: 404 })
  }

  const contractorId = phase.project?.contractor_id
  const { data: contractor } = await supabase
    .from('users')
    .select('stripe_account_id')
    .eq('id', contractorId)
    .single()

  if (!contractor?.stripe_account_id) {
    return new Response(JSON.stringify({ error: 'Contractor has not connected a Stripe account' }), { status: 400 })
  }

  const payoutAmount = transaction.amount - transaction.fee

  const transfer = await stripe.transfers.create({
    amount: payoutAmount,
    currency: 'usd',
    destination: contractor.stripe_account_id,
    metadata: { phase_id, transaction_id: transaction.id },
  })

  return new Response(
    JSON.stringify({ transferId: transfer.id, amount: payoutAmount, fee: transaction.fee }),
    { headers: { 'Content-Type': 'application/json' } }
  )
})
