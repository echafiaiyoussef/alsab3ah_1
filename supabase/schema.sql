-- ==============================================================================
-- منظومة سحاب للمحاسبة ونقاط البيع والفاتورة الإلكترونية (ZATCA Phase 2)
-- SAHAB POS & TAX MANAGEMENT SYSTEM - COMPLETE MULTI-TENANT DATABASE SCHEMA
-- Run this SQL in your NEW Supabase project's SQL Editor BEFORE migrating data.
-- ==============================================================================

-- 1. جدول ملف المنشأة والإعدادات الضريبية (Company Profiles)
CREATE TABLE IF NOT EXISTS public.company_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    name_ar TEXT NOT NULL DEFAULT '',
    name_en TEXT DEFAULT '',
    tax_number TEXT NOT NULL DEFAULT '',
    cr_number TEXT NOT NULL DEFAULT '',
    branch_name TEXT DEFAULT '',
    cashier_name TEXT DEFAULT '',
    building_number TEXT DEFAULT '',
    street_name TEXT DEFAULT '',
    district TEXT DEFAULT '',
    city TEXT DEFAULT '',
    postal_code TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    default_vat_rate NUMERIC(4,2) DEFAULT 0.15,
    csid_status TEXT DEFAULT 'pending',
    environment TEXT DEFAULT 'production',
    zatca_config JSONB DEFAULT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.company_profiles ADD COLUMN IF NOT EXISTS cashier_name TEXT DEFAULT '';

-- 2. جدول المنتجات والمخزون (Products & Inventory)
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    sku TEXT NOT NULL,
    barcode TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'عام',
    cost_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    selling_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    vat_rate NUMERIC(4,2) NOT NULL DEFAULT 0.15,
    stock INTEGER NOT NULL DEFAULT 0,
    min_stock_alert INTEGER NOT NULL DEFAULT 5,
    unit TEXT DEFAULT 'حبة',
    image TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. جدول العملاء والشركات (Customers)
CREATE TABLE IF NOT EXISTS public.customers (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    company_name TEXT,
    tax_number TEXT,
    cr_number TEXT,
    phone TEXT DEFAULT '-',
    email TEXT DEFAULT '-',
    city TEXT DEFAULT 'الرياض',
    address TEXT DEFAULT 'المملكة العربية السعودية',
    total_purchases NUMERIC(12,2) DEFAULT 0.00,
    balance NUMERIC(12,2) DEFAULT 0.00,
    invoices_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. جدول الفواتير الإلكترونية (Invoices)
CREATE TABLE IF NOT EXISTS public.invoices (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    invoice_number TEXT NOT NULL,
    uuid TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_tax_number TEXT,
    customer_type TEXT DEFAULT 'individual',
    customer_address TEXT,
    type TEXT NOT NULL DEFAULT 'simplified',
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_discount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_vat NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    payment_method TEXT NOT NULL DEFAULT 'card',
    zatca_status TEXT NOT NULL DEFAULT 'cleared',
    zatca_submission_date TIMESTAMPTZ,
    cryptographic_stamp TEXT,
    qr_code_data TEXT NOT NULL,
    branch TEXT DEFAULT 'الفرع الرئيسي',
    cashier_name TEXT DEFAULT 'كاشير رئيسي',
    notes TEXT,
    edit_history JSONB DEFAULT '[]'::jsonb,
    last_edited_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. جدول تنبيهات المخزون (Stock Alerts)
CREATE TABLE IF NOT EXISTS public.stock_alerts (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    product_name TEXT NOT NULL,
    category TEXT NOT NULL,
    remaining INTEGER NOT NULL,
    min_alert INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. جدول سجلات التكامل مع هيئة الزكاة (ZATCA Integration Logs)
CREATE TABLE IF NOT EXISTS public.zatca_logs (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    invoice_number TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    status TEXT NOT NULL,
    message TEXT NOT NULL,
    status_code INTEGER NOT NULL DEFAULT 200,
    hash TEXT NOT NULL,
    duration_ms INTEGER NOT NULL DEFAULT 40,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. جدول التصنيفات المخصصة (Categories)
CREATE TABLE IF NOT EXISTS public.categories (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    name_en TEXT,
    description TEXT,
    icon TEXT DEFAULT 'Folder',
    color TEXT DEFAULT '#006c35',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance indexes for tenant queries
CREATE INDEX IF NOT EXISTS idx_products_user_id ON public.products(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON public.invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_user_id ON public.stock_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_zatca_logs_user_id ON public.zatca_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);

-- ==============================================================================
-- تفعيل أمان مستوى الصفوف (Row Level Security - RLS) لعزل بيانات كل مستخدم
-- ==============================================================================

ALTER TABLE public.company_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zatca_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can only access own categories" ON public.categories;
CREATE POLICY "Users can only access own categories" ON public.categories
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own company profile" ON public.company_profiles;
CREATE POLICY "Users can manage own company profile"
    ON public.company_profiles FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own products" ON public.products;
CREATE POLICY "Users can manage own products"
    ON public.products FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own customers" ON public.customers;
CREATE POLICY "Users can manage own customers"
    ON public.customers FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own invoices" ON public.invoices;
CREATE POLICY "Users can manage own invoices"
    ON public.invoices FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own stock alerts" ON public.stock_alerts;
CREATE POLICY "Users can manage own stock alerts"
    ON public.stock_alerts FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own zatca logs" ON public.zatca_logs;
CREATE POLICY "Users can manage own zatca logs"
    ON public.zatca_logs FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- إنشاء دالة لتهيئة بيانات المستخدم الجديد تلقائياً فور التسجيل (Trigger)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user_setup()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.company_profiles (user_id, name_ar, tax_number, cr_number)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'company_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'tax_number', ''),
    COALESCE(NEW.raw_user_meta_data->>'cr_number', '')
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_setup();
