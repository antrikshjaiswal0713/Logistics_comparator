-- Shipora Phase 6 (Step 1): Shipment Calculation History Table & Row Level Security
-- Safe, non-destructive migration to apply manually in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.shipment_calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_calculation_id TEXT NULL,
  pickup_pin TEXT NOT NULL CHECK (pickup_pin ~ '^[1-9][0-9]{5}$'),
  delivery_pin TEXT NOT NULL CHECK (delivery_pin ~ '^[1-9][0-9]{5}$'),
  actual_weight_kg NUMERIC(8,2) NOT NULL CHECK (actual_weight_kg > 0),
  length_cm NUMERIC(8,2) NOT NULL CHECK (length_cm > 0),
  width_cm NUMERIC(8,2) NOT NULL CHECK (width_cm > 0),
  height_cm NUMERIC(8,2) NOT NULL CHECK (height_cm > 0),
  volumetric_divisor INTEGER NOT NULL DEFAULT 5000 CHECK (volumetric_divisor > 0),
  volumetric_weight_kg NUMERIC(8,2) NOT NULL CHECK (volumetric_weight_kg >= 0),
  chargeable_weight_kg NUMERIC(8,2) NOT NULL CHECK (chargeable_weight_kg > 0),
  billing_basis TEXT NOT NULL CHECK (billing_basis IN ('actual', 'volumetric')),
  payment_mode TEXT NOT NULL CHECK (payment_mode IN ('prepaid', 'cod')),
  shipping_preference TEXT NOT NULL DEFAULT 'domestic' CHECK (
    shipping_preference IN ('domestic', 'express', 'surface', 'air', 'ecommerce')
  ),
  comparison_source TEXT NOT NULL DEFAULT 'demonstration',
  courier_results JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(courier_results) = 'array'
  ),
  cheapest_price NUMERIC(10,2) NULL CHECK (cheapest_price IS NULL OR cheapest_price >= 0),
  fastest_days INTEGER NULL CHECK (fastest_days IS NULL OR fastest_days > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for newest-first user history queries
CREATE INDEX IF NOT EXISTS shipment_calculations_user_created_idx
  ON public.shipment_calculations (user_id, created_at DESC);

-- Partial unique index supporting idempotent client_calculation_id saves
CREATE UNIQUE INDEX IF NOT EXISTS shipment_calculations_user_client_id_uidx
  ON public.shipment_calculations (user_id, client_calculation_id)
  WHERE client_calculation_id IS NOT NULL;

-- Enable Row Level Security
ALTER TABLE public.shipment_calculations ENABLE ROW LEVEL SECURITY;

-- Policy 1: Authenticated users can read only their own shipment calculations
DROP POLICY IF EXISTS "Users can read their own shipment calculations" ON public.shipment_calculations;
CREATE POLICY "Users can read their own shipment calculations"
  ON public.shipment_calculations
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy 2: Authenticated users can insert only their own shipment calculations
DROP POLICY IF EXISTS "Users can insert their own shipment calculations" ON public.shipment_calculations;
CREATE POLICY "Users can insert their own shipment calculations"
  ON public.shipment_calculations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy 3: Authenticated users can delete only their own shipment calculations
DROP POLICY IF EXISTS "Users can delete their own shipment calculations" ON public.shipment_calculations;
CREATE POLICY "Users can delete their own shipment calculations"
  ON public.shipment_calculations
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Table privileges for authenticated role (RLS restricts access strictly to auth.uid() = user_id)
GRANT SELECT, INSERT, DELETE ON TABLE public.shipment_calculations TO authenticated;
