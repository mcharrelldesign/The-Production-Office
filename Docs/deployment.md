# Putting The Production Office online

Three services, all with free tiers. **You** create each account and accept its terms; nothing here needs a credit card to start.

| Service  | Does                                  | You'll need from it                  |
| -------- | ------------------------------------- | ------------------------------------ |
| Supabase | database, sign-in, row-level security | Project URL, publishable key         |
| Resend   | sends the 6-digit sign-in codes       | an API key, and a domain you control |
| Vercel   | runs the app at a public web address  | the address it gives you             |

Keys go straight from each dashboard into the next. Never paste them into chat, commits or docs.

## 1 · Supabase (database and sign-in)

1. Create a project at supabase.com. Pick the region nearest you and save the database password in your password manager.
2. **Apply the schema** from this folder:

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```

   `<your-project-ref>` is the id in the project's dashboard URL.

   **If your network blocks the Supabase CLI** (login says "Transport error"): run `npm run db:bundle`, open `supabase/hosted-setup.sql`, and paste it into **SQL Editor → New query → Run**. It skips migrations already applied, so **re-run it whenever a new migration lands, before the new code deploys.**

3. **Authentication → Sign In / Providers → Email:** Email provider on. "Allow new users to sign up" **on**: the invitation guard below decides who actually gets in. Email OTP length **6** (hosted projects default to 8; the app accepts 6–10), expiry **600** seconds.
4. **Authentication → Hooks → Before User Created:** enable, type **Postgres**, function **`public.hook_before_user_created`**. Without this step, anyone could create an account. (They still couldn't see anything, but don't skip it.)
5. **Authentication → Emails → Magic Link template:** subject `Your Production Office code`, body: paste `supabase/templates/sign-in-code.html`.
6. **Authentication → URL Configuration:** Site URL = your Vercel address (step 3), once you have it.
7. **Create your owner account:** Authentication → Users → Add user → Create new user, with your email and "Auto confirm" ticked. Any long password from your password manager; you'll never use it, since sign-in is by code.

## 2 · Resend (code emails)

Supabase's built-in mailer only sends a couple of emails an hour, and only to your own team, so invited people need a real sender.

1. Create a Resend account and **add a domain you control** (for example a subdomain like `mail.yourdomain.com`). Resend shows DNS records to add at your domain registrar; wait until it says Verified.
2. Create an API key with "Sending access".
3. In Supabase, **Authentication → Emails → SMTP Settings:** enable custom SMTP.
   - Host `smtp.resend.com`, port `465`, username `resend`, password = the Resend API key.
   - Sender email: an address on your verified domain, e.g. `office@mail.yourdomain.com`. Sender name: `The Production Office`.
4. **Authentication → Rate Limits:** raise "emails sent per hour" to something like 30.

## 3 · Vercel (the app)

1. Create a Vercel account. The simplest route is to push this repository to a **private** GitHub repository and import it in Vercel; then every push redeploys. (Or run `npx vercel` from this folder.)
2. **Environment variables** (Project → Settings → Environment Variables):

   | Name                                   | Value                                            |
   | -------------------------------------- | ------------------------------------------------ |
   | `NEXT_PUBLIC_SUPABASE_URL`             | Supabase → Project Settings → API                |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys           |
   | `NEXT_PUBLIC_SITE_URL`                 | your Vercel address, e.g. `https://….vercel.app` |
   | `APP_OWNER_EMAIL`                      | the owner address from step 1.7                  |
   | `APP_TIMEZONE`                         | `America/New_York`                               |

   Never add the Supabase secret or service-role key. The app doesn't use it.

3. Deploy. Then go back to Supabase step 1.6 and set the Site URL.

## 5 · OpenAI (real concepts)

Until this is set, the Whiteboard uses the stand-in generator and labels everything Mock.

1. At **platform.openai.com**, use an API account with billing set up (separate from ChatGPT). Set a **monthly budget limit** under Settings → Limits.
2. **API keys → Create new secret key.** Copy it once; it starts with `sk-`. Never paste it into chat, a document or the code.
3. Pick a model: in the OpenAI dashboard's model list or Playground, choose a current general-purpose text model that supports Structured Outputs, and note its exact id and its per-million-token prices.
4. **Vercel → Settings → Environment Variables**, for Production:
   - `OPENAI_API_KEY` = the secret key. Leave the type as **Secret/Sensitive**, never `NEXT_PUBLIC_`.
   - `OPENAI_TEXT_MODEL` = the model id.
   - `AI_PROVIDER` = `openai`.
   - Optional: `OPENAI_REASONING_EFFORT` (`low` is a sensible start), and `OPENAI_PRICE_INPUT_PER_MTOK` / `OPENAI_PRICE_OUTPUT_PER_MTOK` in US dollars for a cost estimate per run.
5. **Redeploy.** On the Whiteboard the Mock notice disappears; generate a small batch (2) first. Recent runs shows the model, tokens and, with prices set, an estimated cost.

If a setting is wrong, the run fails with a message naming it (for example “OpenAI rejected the API key”). The rest of the app keeps working. To switch back, set `AI_PROVIDER` to `mock` and redeploy.

## 4 · Let people in

1. Open your Vercel address, sign in with your owner email, and check your real inbox for the code.
2. Go to **The Crew**, invite someone's email, and send them the address yourself.
3. They sign in with that email. Remove them from The Crew whenever you like; they lose access on their next click.

Everyone in The Crew can see and edit everything, including imported documents. Invite only people you'd trust with confidential material.
