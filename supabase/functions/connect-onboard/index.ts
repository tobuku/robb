// Supabase Edge Function: connect-onboard
// Creates a Stripe Connect onboarding link for a contractor
// Deploy: supabase functions deploy connect-onboard

import Stripe from 'https://esm.sh/stripe@16.2.0?target=deno'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

Deno.serve(async (req) => {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''))
  if (authError || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
  }

  const { return_url } = await req.json()

  // Create or retrieve Stripe Connect account
  let { data: dbUser } = await supabase.from('users').select('stripe_account_id').eq('id', user.id).single()

  let accountId = dbUser?.stripe_account_id

  if (!accountId) {
    const account = await stripe.accounts.create({
      type: 'express',
      email: user.email,
      metadata: { supabase_user_id: user.id },
    })
    accountId = account.id

    await supabase.from('users').update({ stripe_account_id: accountId }).eq('id', user.id)
    // Also update auth metadata so front-end can detect it
    await supabase.auth.admin.updateUserById(user.id, {
      user_metadata: { stripe_account_id: accountId },
    })
  }

  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${return_url}/onboard-refresh`,
    return_url: `${return_url}?onboard=success`,
    type: 'account_onboarding',
  })

  return new Response(
    JSON.stringify({ url: accountLink.url }),
    { headers: { 'Content-Type': 'application/json' } }
  )
})
