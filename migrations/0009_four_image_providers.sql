-- Replace the old placeholder image providers with the three free services selected for MyWarmWishes.
-- This migration changes provider configuration only; it does not touch customers, wallets, wishes or purchases.
UPDATE ai_providers SET priority_rank = priority_rank + 100;

UPDATE ai_providers
SET provider_key='pollinations',
    provider_name='Pollinations AI',
    role_description='Free text-to-image background provider (Classic API; rate limited)',
    priority_rank=2,
    model_id='sana',
    api_base_url='https://image.pollinations.ai/prompt',
    is_enabled=1,
    updated_at=datetime('now')
WHERE provider_key='replicate';

UPDATE ai_providers
SET provider_key='aihorde',
    provider_name='AI Horde',
    role_description='Free community volunteer-GPU image generation provider',
    priority_rank=3,
    model_id='stable_diffusion',
    api_base_url='https://aihorde.net/api/v2',
    is_enabled=1,
    updated_at=datetime('now')
WHERE provider_key='fal';

UPDATE ai_providers
SET provider_key='sikasio',
    provider_name='Sikasio Image Gen API',
    role_description='Free image-generation API (requires a free API key; 25 credits/month)',
    priority_rank=4,
    model_id='flash',
    api_base_url='https://img-gen-api.sikasio.com',
    is_enabled=0,
    updated_at=datetime('now')
WHERE provider_key='diffusers';

UPDATE ai_providers
SET provider_name='Google Gemini',
    role_description='Primary image-generation provider; generates one background per batch',
    priority_rank=1,
    is_enabled=1,
    updated_at=datetime('now')
WHERE provider_key='gemini';

INSERT OR IGNORE INTO ai_providers
(id,provider_key,provider_name,role_description,priority_rank,model_id,api_base_url,is_enabled)
VALUES
('provider-pollinations','pollinations','Pollinations AI','Free text-to-image background provider (Classic API; rate limited)',2,'sana','https://image.pollinations.ai/prompt',1),
('provider-aihorde','aihorde','AI Horde','Free community volunteer-GPU image generation provider',3,'stable_diffusion','https://aihorde.net/api/v2',1),
('provider-sikasio','sikasio','Sikasio Image Gen API','Free image-generation API (requires a free API key; 25 credits/month)',4,'flash','https://img-gen-api.sikasio.com',0);
