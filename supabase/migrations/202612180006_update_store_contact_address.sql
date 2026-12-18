ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS province TEXT,
  ADD COLUMN IF NOT EXISTS postal_code TEXT;

UPDATE public.store_settings
SET
  whatsapp_primary = '9779708145292',
  whatsapp_secondary = '9779804265316',
  town = 'Jeetpur Simara Sub-Metropolitan City',
  address = 'Ward No. 15, Jeetpur Simara Sub-Metropolitan City, Bara, Madhesh Province, Nepal.',
  district = 'Bara',
  province = 'Madhesh Province',
  country = 'Nepal',
  postal_code = '2070315',
  postal_areas = ARRAY['2070315'],
  updated_at = NOW()
WHERE id = 1;
