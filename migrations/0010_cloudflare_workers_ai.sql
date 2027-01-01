-- Replace the disabled Sikasio placeholder with Cloudflare Workers AI.
-- This updates provider configuration only; customer, wallet, wish and purchase data are untouched.
UPDATE ai_providers
SET provider_key='cloudflare',
    provider_name='Cloudflare Workers AI (FLUX.2 Klein 4B)',
    role_description='Cloudflare-hosted text-to-image background provider; uses the Workers AI binding',
    priority_rank=4,
    model_id='@cf/black-forest-labs/flux-2-klein-4b',
    api_base_url=NULL,
    is_enabled=1,
    updated_at=datetime('now')
WHERE provider_key='sikasio';

INSERT OR IGNORE INTO ai_providers
(id,provider_key,provider_name,role_description,priority_rank,model_id,api_base_url,is_enabled)
SELECT
  'provider-cloudflare',
  'cloudflare',
  'Cloudflare Workers AI (FLUX.2 Klein 4B)',
  'Cloudflare-hosted text-to-image background provider; uses the Workers AI binding',
  4,
  '@cf/black-forest-labs/flux-2-klein-4b',
  NULL,
  1
WHERE NOT EXISTS (SELECT 1 FROM ai_providers WHERE provider_key='cloudflare');
