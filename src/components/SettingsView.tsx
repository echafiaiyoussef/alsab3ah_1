import React, { useState, useEffect } from 'react';
import { CompanyProfile } from '../types';
import {
  Building2,
  Save,
  Key,
  ShieldCheck,
  CheckCircle2,
  Globe,
  FileText,
  Sparkles,
  Server,
  Search,
  Check,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  HelpCircle,
  BadgeCheck,
  Database,
  ArrowLeftRight,
  Copy,
  Upload,
  HardDrive,
} from 'lucide-react';
import {
  normalizeSaudiTaxNumber,
  normalizeSaudiCrNumber,
  verifyZatcaTaxpayerApi,
  ZatcaTaxpayerLookupResult,
} from '../utils/zatca';
import { supabase, SUPABASE_SETUP_SQL } from '../lib/supabase';

interface SettingsViewProps {
  profile: CompanyProfile;
  onSaveProfile: (profile: CompanyProfile) => void;
  onClearAllData?: () => Promise<void>;
  onOpenZatcaWizard?: () => void;
  onDataMigrated?: (oldUserId?: string) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onSaveProfile,
  onOpenZatcaWizard,
  onDataMigrated,
}) => {
  const [formData, setFormData] = useState<CompanyProfile>(profile);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Sync state whenever profile prop changes (e.g. after async DB load or refresh)
  useEffect(() => {
    setFormData(profile);
  }, [profile]);

  // ZATCA / Wathq API Verification States
  const [lookupQuery, setLookupQuery] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<ZatcaTaxpayerLookupResult | null>(null);
  const [showLookupBox, setShowLookupBox] = useState(false);

  // Supabase Old -> New Migration States
  const [migrationTab, setMigrationTab] = useState<'login' | 'json' | 'local'>('json');
  const [oldEmail, setOldEmail] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [backupJsonText, setBackupJsonText] = useState('');
  const [backupFilterEmail, setBackupFilterEmail] = useState('');
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationError, setMigrationError] = useState<string | null>(null);
  const [migrationResult, setMigrationResult] = useState<{
    message: string;
    counts: Record<string, number>;
  } | null>(null);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [exportSqlCopied, setExportSqlCopied] = useState(false);

  const EXPORT_SQL_QUERY = `SELECT json_build_object(
  'users', COALESCE((SELECT json_agg(json_build_object('id', id, 'email', email, 'raw_user_meta_data', raw_user_meta_data)) FROM auth.users), '[]'::json),
  'company_profiles', COALESCE((SELECT json_agg(t) FROM public.company_profiles t), '[]'::json),
  'categories', COALESCE((SELECT json_agg(t) FROM public.categories t), '[]'::json),
  'products', COALESCE((SELECT json_agg(t) FROM public.products t), '[]'::json),
  'customers', COALESCE((SELECT json_agg(t) FROM public.customers t), '[]'::json),
  'invoices', COALESCE((SELECT json_agg(t) FROM public.invoices t), '[]'::json),
  'stock_alerts', COALESCE((SELECT json_agg(t) FROM public.stock_alerts t), '[]'::json),
  'zatca_logs', COALESCE((SELECT json_agg(t) FROM public.zatca_logs t), '[]'::json)
) AS backup_json;`;

  const handleCopyExportSql = async () => {
    try {
      await navigator.clipboard.writeText(EXPORT_SQL_QUERY);
      setExportSqlCopied(true);
      setTimeout(() => setExportSqlCopied(false), 2500);
    } catch {
      setMigrationError('تعذر النسخ التلقائي. يمكنك نسخ الكود من الملف supabase/export_old_data.sql.');
    }
  };

  const handleBackupFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setBackupJsonText(typeof reader.result === 'string' ? reader.result : '');
      setMigrationError(null);
    };
    reader.readAsText(file);
  };

  const handleImportJsonBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setMigrationError(null);
    setMigrationResult(null);

    if (!backupJsonText.trim()) {
      setMigrationError('يرجى رفع ملف JSON أو لصق محتوى النسخة الاحتياطية المستخرج من القاعدة القديمة.');
      return;
    }

    setIsMigrating(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;

      if (!accessToken) {
        setMigrationError('يجب تسجيل الدخول بحساب فعلي في قاعدة البيانات الجديدة لاستيراد النسخة الاحتياطية.');
        setIsMigrating(false);
        return;
      }

      const response = await fetch('/api/supabase/import-backup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          backup: backupJsonText.trim(),
          filterEmail: backupFilterEmail.trim() || undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) {
        setMigrationError(payload.message || 'تعذر استيراد النسخة الاحتياطية.');
      } else {
        setMigrationResult({
          message: payload.message,
          counts: payload.counts || {},
        });
        if (onDataMigrated) {
          await onDataMigrated();
        }
      }
    } catch (err: any) {
      setMigrationError(err?.message || 'حدث خطأ أثناء الاتصال بالخادم لاستيراد البيانات.');
    } finally {
      setIsMigrating(false);
    }
  };

  const handleRecoverLocalBrowserCache = async () => {
    setMigrationError(null);
    setMigrationResult(null);
    setIsMigrating(true);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const currentUserId = sessionData?.session?.user?.id;
      const accessToken = sessionData?.session?.access_token;

      if (!currentUserId || !accessToken) {
        setMigrationError('يجب تسجيل الدخول بحساب فعلي في القاعدة الجديدة لحفظ البيانات المستعادة.');
        setIsMigrating(false);
        return;
      }

      const profiles: any[] = [];
      const invoices: any[] = [];
      let proposalsCopied = 0;

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        const raw = localStorage.getItem(key);
        if (!raw) continue;

        try {
          if (key.startsWith('zatca_pos_profile_')) {
            const p = JSON.parse(raw);
            if (p && (p.nameAr || p.taxNumber)) {
              profiles.push({
                user_id: currentUserId,
                name_ar: p.nameAr || '',
                name_en: p.nameEn || '',
                tax_number: p.taxNumber || '',
                cr_number: p.crNumber || '',
                branch_name: p.branchName || '',
                building_number: p.buildingNumber || '',
                street_name: p.streetName || '',
                district: p.district || '',
                city: p.city || '',
                postal_code: p.postalCode || '',
                phone: p.phone || '',
                email: p.email || '',
                default_vat_rate: p.defaultVatRate ?? 0.15,
                csid_status: p.csidStatus || 'pending',
                environment: p.environment || 'production',
                zatca_config: p.zatcaConfig || null,
                updated_at: new Date().toISOString(),
              });
            }
          } else if (key.startsWith('zatca_pos_invoices_')) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) {
              for (const inv of arr) {
                if (inv?.id && inv?.invoiceNumber) {
                  invoices.push({
                    id: inv.id,
                    user_id: currentUserId,
                    invoice_number: inv.invoiceNumber,
                    uuid: inv.uuid || inv.id,
                    date: inv.date || '',
                    time: inv.time || '',
                    customer_name: inv.customerName || 'عميل نقدي',
                    customer_tax_number: inv.customerTaxNumber || null,
                    customer_type: inv.customerType || 'individual',
                    customer_address: inv.customerAddress || null,
                    type: inv.type || 'simplified',
                    items: inv.items || [],
                    subtotal: inv.subtotal ?? 0,
                    total_discount: inv.totalDiscount ?? 0,
                    total_vat: inv.totalVat ?? 0,
                    grand_total: inv.grandTotal ?? 0,
                    payment_method: inv.paymentMethod || 'card',
                    zatca_status: inv.zatcaStatus || 'pending',
                    zatca_submission_date: inv.zatcaSubmissionDate || null,
                    cryptographic_stamp: inv.cryptographicStamp || null,
                    qr_code_data: inv.qrCodeData || '',
                    branch: inv.branch || 'الفرع الرئيسي',
                    cashier_name: inv.cashierName || 'كاشير رئيسي',
                    notes: inv.notes || null,
                    edit_history: inv.editHistory || [],
                    last_edited_at: inv.lastEditedAt || null,
                  });
                }
              }
            }
          } else if (key.startsWith('zatca_pos_proposals_') && key !== `zatca_pos_proposals_${currentUserId}`) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr) && arr.length > 0 && !localStorage.getItem(`zatca_pos_proposals_${currentUserId}`)) {
              localStorage.setItem(`zatca_pos_proposals_${currentUserId}`, raw);
              proposalsCopied += arr.length;
            }
          }
        } catch {
          // ignore malformed entry
        }
      }

      if (profiles.length === 0 && invoices.length === 0 && proposalsCopied === 0) {
        setMigrationError('لم يتم العثور على بيانات محفوظة سابقاً في ذاكرة هذا المتصفح.');
        setIsMigrating(false);
        return;
      }

      if (profiles.length > 0) {
        await supabase.from('company_profiles').upsert(profiles[0], { onConflict: 'user_id' });
      }
      if (invoices.length > 0) {
        await supabase.from('invoices').upsert(invoices, { onConflict: 'id' });
      }

      setMigrationResult({
        message: 'تمت استعادة البيانات المحفوظة في المتصفح ومزامنتها مع قاعدة البيانات الجديدة بنجاح!',
        counts: {
          company_profiles: profiles.length,
          invoices: invoices.length,
          categories: 0,
          products: 0,
          customers: 0,
          stock_alerts: 0,
          zatca_logs: 0,
        },
      });

      if (onDataMigrated) {
        await onDataMigrated();
      }
    } catch (err: any) {
      setMigrationError(err?.message || 'حدث خطأ أثناء استعادة البيانات المحلية.');
    } finally {
      setIsMigrating(false);
    }
  };

  const handleCopySchemaSql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 2500);
    } catch {
      setMigrationError('تعذر النسخ التلقائي. يمكنك نسخ الكود من الملف supabase/schema.sql في المشروع.');
    }
  };

  const handleMigrateFromOldDb = async (e: React.FormEvent) => {
    e.preventDefault();
    setMigrationError(null);
    setMigrationResult(null);

    if (!oldEmail.trim() || !oldPassword) {
      setMigrationError('يرجى إدخال البريد الإلكتروني وكلمة المرور الخاصين بحسابك في القاعدة القديمة.');
      return;
    }

    setIsMigrating(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;

      if (!accessToken) {
        setMigrationError('يجب تسجيل الدخول بحساب فعلي في قاعدة البيانات الجديدة لتنفيذ النقل.');
        setIsMigrating(false);
        return;
      }

      const response = await fetch('/api/supabase/migrate-tenant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          oldEmail: oldEmail.trim(),
          oldPassword,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) {
        setMigrationError(payload.message || 'تعذر إتمام نقل البيانات.');
      } else {
        setMigrationResult({
          message: payload.message,
          counts: payload.counts || {},
        });
        setOldPassword('');
        if (onDataMigrated) {
          await onDataMigrated(payload.oldUserId);
        }
      }
    } catch (err: any) {
      setMigrationError(err?.message || 'حدث خطأ أثناء الاتصال بالخادم لنقل البيانات.');
    } finally {
      setIsMigrating(false);
    }
  };

  const taxNorm = normalizeSaudiTaxNumber(formData.taxNumber);
  const crNorm = normalizeSaudiCrNumber(formData.crNumber);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Ensure 15-digit VAT number is saved if 10-digit TIN was entered
    const finalProfile: CompanyProfile = {
      ...formData,
      taxNumber: taxNorm.isValid ? taxNorm.vatNumber : formData.taxNumber,
      branchName: formData.branchName || formData.nameAr || '',
      cashierName: formData.cashierName || formData.nameAr || '',
    };
    onSaveProfile(finalProfile);
    setFormData(finalProfile);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleRunLookup = async (overrideQuery?: string) => {
    const query = (overrideQuery || lookupQuery || formData.taxNumber || formData.crNumber || formData.nameAr).trim();
    if (!query) return;

    setIsVerifying(true);
    try {
      const res = await verifyZatcaTaxpayerApi(query, formData.nameAr);
      setVerificationResult(res);
    } catch (err) {
      setVerificationResult({
        success: false,
        message: 'حدث خطأ أثناء فحص السجل مع خوادم الهيئة.',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const applyVerifiedDataToForm = (data: NonNullable<ZatcaTaxpayerLookupResult['data']>) => {
    const updatedProfile: CompanyProfile = {
      ...formData,
      nameAr: data.nameAr || formData.nameAr,
      nameEn: data.nameEn || formData.nameEn,
      taxNumber: data.vatNumber || formData.taxNumber,
      crNumber: data.crNumber || formData.crNumber,
      city: data.city || formData.city,
      streetName: data.street || formData.streetName,
      district: data.district || formData.district,
      buildingNumber: data.buildingNumber || formData.buildingNumber,
      postalCode: data.postalCode || formData.postalCode,
      branchName: formData.branchName || data.nameAr || formData.nameAr,
      cashierName: formData.cashierName || data.nameAr || formData.nameAr,
    };
    setFormData(updatedProfile);
    onSaveProfile(updatedProfile);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const isOnboarded = Boolean(
    profile.csidStatus === 'active' &&
    profile.zatcaConfig?.isOnboarded === true &&
    profile.taxNumber &&
    profile.taxNumber.trim().length >= 10 &&
    profile.zatcaConfig?.productionCsid &&
    profile.zatcaConfig.productionCsid.trim().length > 10
  );

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Live ZATCA Verification Box */}
        {showLookupBox && (
          <div className="bg-white p-6 rounded-2xl border-2 border-[#005126]/30 shadow-md space-y-4 animate-in fade-in slide-in-from-top-3 duration-200">
            <div className="flex items-start justify-between gap-4 border-b border-[#eceef0] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-[#005126]" />
                  <h3 className="font-bold text-sm md:text-base text-[#191c1e]">
                    الاستعلام المباشر والتحقق من المكلفين (ZATCA & Wathq API)
                  </h3>
                </div>
                <p className="text-xs text-[#505f76] mt-1">
                  يمكنك الاستعلام عبر الرقم الضريبي المميز (10 خانات)، الرقم الضريبي (15 خانة)، أو السجل التجاري / 700.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowLookupBox(false)}
                className="text-xs text-[#505f76] hover:text-black font-bold px-2 py-1 bg-gray-100 rounded-lg cursor-pointer"
              >
                إغلاق
              </button>
            </div>

            {/* Search Input Bar */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="أدخل الرقم المميز (TIN: 10 أرقام)، الرقم الضريبي (15 رقماً)، أو رقم السجل/700..."
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRunLookup()}
                  className="w-full pr-10 pl-4 py-2.5 bg-[#f7f9fb] border border-[#becabd] rounded-xl text-xs font-semibold outline-none focus:border-[#005126]"
                />
                <Search className="w-4 h-4 text-[#505f76] absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>

              <button
                type="button"
                disabled={isVerifying}
                onClick={() => handleRunLookup()}
                className="px-6 py-2.5 bg-[#005126] hover:bg-[#006c35] text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isVerifying ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>جاري الاستعلام...</span>
                  </>
                ) : (
                  <>
                    <BadgeCheck className="w-4 h-4" />
                    <span>فحص واعتماد</span>
                  </>
                )}
              </button>
            </div>

            {/* Result Card */}
            {verificationResult && (
              <div className={`p-4 rounded-xl border ${verificationResult.success ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                {verificationResult.success && verificationResult.data ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>{verificationResult.message}</span>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
                        {verificationResult.data.vatStatus}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-white p-3 rounded-lg border border-emerald-100 text-xs">
                      <div>
                        <span className="text-gray-500 block text-[10px]">اسم المنشأة المعتمد:</span>
                        <span className="font-bold text-gray-900">{verificationResult.data.nameAr}</span>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">الرقم الضريبي الرسمي (15 خانة):</span>
                        <span className="font-bold text-[#005126] font-currency">{verificationResult.data.vatNumber}</span>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">الرقم المميز (TIN 10 أرقام):</span>
                        <span className="font-bold text-gray-800 font-currency">{verificationResult.data.tin}</span>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">السجل / الرقم الموحد (700):</span>
                        <span className="font-bold text-gray-800 font-currency">{verificationResult.data.crNumber}</span>
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => applyVerifiedDataToForm(verificationResult.data!)}
                        className="px-4 py-2 bg-[#005126] text-white hover:bg-[#006c35] text-xs font-bold rounded-lg transition-all shadow-xs flex items-center gap-2 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>تطبيق هذه البيانات الرسمية على إعدادات المنشأة الآن</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-rose-800 font-semibold text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>{verificationResult.message}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ZATCA Onboarding Callout Banner */}
        <div className="bg-gradient-to-l from-[#005126] to-[#006c35] text-white p-6 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
              <h3 className="text-base font-bold">الربط المباشر مع هيئة الزكاة والضريبة والجمارك (فاتورة)</h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isOnboarded ? 'bg-white/20 text-white' : 'bg-amber-400 text-amber-950'}`}>
                {isOnboarded ? 'شهادة الإنتاج CSID مفعلة' : 'بانتظار التهيئة والربط'}
              </span>
            </div>
            <p className="text-xs text-emerald-100 max-w-2xl leading-relaxed">
              قم بتهيئة وحدة الفوترة (EGS)، وتوليد المفاتيح المشفرة (ECDSA secp256k1) وإدخال رمز التحقق OTP من منصة فاتورة لاعتماد الفواتير إلكترونياً.
            </p>
          </div>

          {onOpenZatcaWizard && (
            <button
              type="button"
              onClick={onOpenZatcaWizard}
              className="px-6 py-3 bg-white text-[#005126] hover:bg-emerald-50 rounded-xl text-xs font-bold transition-all shadow flex items-center gap-2 shrink-0 cursor-pointer active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4 text-[#006c35]" />
              <span>{isOnboarded ? 'إعادة ضبط معالج الربط (ZATCA Wizard)' : 'بدء معالج الربط الآن'}</span>
            </button>
          )}
        </div>

        {/* Settings Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Legal Company Identity */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#005126]">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    بيانات المنشأة القانونية
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    المعلومات الرسمية المعتمدة لدى وزارة التجارة وهيئة الزكاة
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowLookupBox(true);
                  if (formData.taxNumber || formData.crNumber) {
                    setLookupQuery(formData.taxNumber || formData.crNumber);
                    handleRunLookup(formData.taxNumber || formData.crNumber);
                  }
                }}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-[#005126] rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer border border-emerald-200/60"
              >
                <Search className="w-3.5 h-3.5" />
                <span>التحقق من الهيئة</span>
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">اسم المنشأة باللغة العربية *</label>
                <input
                  type="text"
                  required
                  value={formData.nameAr}
                  onChange={(e) => {
                    const newName = e.target.value;
                    setFormData({
                      ...formData,
                      nameAr: newName,
                      branchName: formData.branchName || newName,
                      cashierName: formData.cashierName || newName,
                    });
                  }}
                  placeholder="مثال: شركة الأعمال التجارية المحدودة"
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-semibold text-slate-900 transition-all"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">اسم المنشأة باللغة الإنجليزية</label>
                <input
                  type="text"
                  value={formData.nameEn}
                  onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                  placeholder="e.g. Commercial Business Co."
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-currency text-slate-900 transition-all"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  اسم الفرع (الافتراضي: اسم المنشأة) *
                </label>
                <input
                  type="text"
                  value={formData.branchName}
                  onChange={(e) => setFormData({ ...formData, branchName: e.target.value })}
                  placeholder={formData.nameAr || 'الفرع الرئيسي'}
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-semibold text-slate-900 transition-all"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  اسم الكاشير / المسؤول (الافتراضي: اسم المنشأة) *
                </label>
                <input
                  type="text"
                  value={formData.cashierName || ''}
                  onChange={(e) => setFormData({ ...formData, cashierName: e.target.value })}
                  placeholder={formData.nameAr || 'الكاشير'}
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-semibold text-slate-900 transition-all"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-700 font-bold">
                    الرقم الضريبي للمنشأة (TIN 10 أرقام أو VAT 15 رقماً) *
                  </label>
                  {taxNorm.is10DigitTin && (
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-md">
                      رقم مميز (10 خانات)
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  maxLength={18}
                  placeholder="300000000000003 أو 3101234567"
                  value={formData.taxNumber}
                  onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-currency font-bold text-[#005126] transition-all"
                />
                {taxNorm.isValid ? (
                  <p className="text-[11px] text-emerald-700 mt-1 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {taxNorm.is10DigitTin
                        ? `تم توليد الرقم الضريبي 15 خانة لـ ZATCA: (${taxNorm.vatNumber})`
                        : `رقم ضريبي رسمي معتمد: ${taxNorm.vatNumber}`}
                    </span>
                  </p>
                ) : formData.taxNumber ? (
                  <p className="text-[11px] text-amber-700 mt-1">{taxNorm.message}</p>
                ) : null}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-700 font-bold">رقم السجل التجاري (CR) أو الرقم الوطني الموحد (700) *</label>
                  {crNorm.isUnified700 && (
                    <span className="text-[10px] font-bold text-blue-800 bg-blue-100 px-1.5 py-0.5 rounded-md">
                      الرقم الوطني الموحد 700
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="مثال: 1010000000 أو 7000000000"
                  value={formData.crNumber}
                  onChange={(e) => setFormData({ ...formData, crNumber: e.target.value })}
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-currency font-semibold text-slate-900 transition-all"
                />
                {crNorm.isValid && (
                  <p className="text-[11px] text-slate-600 mt-1 font-medium">
                    {crNorm.typeLabel}: <span className="font-bold font-currency text-slate-900">{crNorm.crNumber}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 2. National Address (Saudi Post / SPL) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#005126]">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    العنوان الوطني ومعلومات التواصل
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    مطلوب لاكتمال متطلبات الفوترة الإلكترونية الرسمية
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">المدينة *</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="الرياض"
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] text-slate-900 transition-all"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">الحي</label>
                <input
                  type="text"
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  placeholder="حي العليا"
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] text-slate-900 transition-all"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">اسم الشارع</label>
                <input
                  type="text"
                  value={formData.streetName}
                  onChange={(e) => setFormData({ ...formData, streetName: e.target.value })}
                  placeholder="طريق الملك فهد"
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] text-slate-900 transition-all"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">رقم المبنى</label>
                <input
                  type="text"
                  value={formData.buildingNumber}
                  onChange={(e) => setFormData({ ...formData, buildingNumber: e.target.value })}
                  placeholder="1234"
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-currency text-slate-900 transition-all"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">الرمز البريدي</label>
                <input
                  type="text"
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  placeholder="12211"
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-currency text-slate-900 transition-all"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">رقم الهاتف للتواصل</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="0500000000"
                  className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-currency text-slate-900 transition-all"
                />
              </div>
            </div>
          </div>

          {/* 3. ZATCA Compliance & Rates */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-6 py-4.5 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#005126]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    إعدادات ضريبة القيمة المضافة والربط الفعلي
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    تخصيص نسبة الضريبة المطبقة وحالة الاعتماد مع منصة فاتورة
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-[#005126] border border-emerald-200/80">
                <span className="w-1.5 h-1.5 rounded-full bg-[#005126] animate-pulse"></span>
                ZATCA Phase 2
              </span>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
              {/* VAT Rate Display (Standard 15%) */}
              <div className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="font-bold text-slate-800 text-xs">
                      نسبة ضريبة القيمة المضافة الافتراضية
                    </label>
                    <span className="text-[11px] font-mono font-bold text-[#005126] bg-white px-2.5 py-1 rounded-md border border-emerald-200">
                      15% (الأساسية)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    نسبة الضريبة المعتمدة لنظام الفوترة الإلكترونية هي 15% لجميع السلع والخدمات الخاضعة للضريبة الأساسية في المملكة العربية السعودية.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-600">
                  <span className="font-medium">الحالة:</span>
                  <span className="font-bold text-[#005126]">15% مفعلة تلقائياً</span>
                </div>
              </div>

              {/* Production Live Connection Status */}
              <div className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="font-bold text-slate-800 text-xs">
                      وضع الربط مع منصة فاتورة
                    </label>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isOnboarded 
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' 
                        : 'bg-amber-100 text-amber-900 border border-amber-300'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${isOnboarded ? 'bg-emerald-600' : 'bg-amber-600'}`}></span>
                      {isOnboarded ? 'شهادة الإنتاج CSID نشطة' : 'بانتظار رمز OTP'}
                    </span>
                  </div>

                  <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-[#005126]"></div>
                      <span className="font-extrabold text-xs text-[#005126]">
                        Production Live (الربط الفعلي المعتمد)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      يتم إرسال واعتماد الفواتير مباشرة عبر خوادم الإنتاج الرسمية لهيئة الزكاة والضريبة والجمارك.
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    {isOnboarded ? 'الربط مفعّل ومكتمل بنجاح' : 'يلزم إدخال رمز التحقق OTP لإكمال الربط'}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenZatcaWizard}
                    className="text-xs font-bold text-[#005126] hover:text-[#00602d] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>{isOnboarded ? 'إدارة شهادة CSID' : 'بدء معالج الربط الآن'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-between gap-4">
            {savedSuccess ? (
              <div className="flex items-center gap-1.5 px-3.5 py-2 bg-[#006c35]/15 text-[#005126] rounded-xl text-xs font-bold animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                <span>تم حفظ الإعدادات بنجاح</span>
              </div>
            ) : <div />}

            <button
              type="submit"
              className="px-8 py-3 bg-[#005126] text-white font-bold text-sm rounded-xl hover:bg-[#006c35] active:scale-[0.98] transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>حفظ جميع التغييرات</span>
            </button>
          </div>
        </form>

        {/* 4. Supabase Data Migration Card (Old Account DB -> New Account DB) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#005126]">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  نقل واستيراد البيانات من قاعدة البيانات القديمة (Supabase)
                </h3>
                <p className="text-[11px] text-slate-500">
                  استيراد الفواتير، المنتجات، العملاء، التصنيفات، وسجلات الزكاة من مشروع Supabase القديم إلى المشروع الجديد
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopySchemaSql}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              {sqlCopied ? <Check className="w-3.5 h-3.5 text-[#005126]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{sqlCopied ? 'تم نسخ كود الجداول SQL' : 'نسخ كود إنشاء الجداول (SQL)'}</span>
            </button>
          </div>

          <div className="p-6 space-y-4 text-xs">
            {/* Method Switcher */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMigrationTab('json');
                  setMigrationError(null);
                }}
                className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  migrationTab === 'json'
                    ? 'bg-white text-[#005126] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>استيراد ملف SQL / JSON (عند حظر القاعدة)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMigrationTab('local');
                  setMigrationError(null);
                }}
                className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  migrationTab === 'local'
                    ? 'bg-white text-[#005126] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>استعادة بيانات المتصفح المحلية</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMigrationTab('login');
                  setMigrationError(null);
                }}
                className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  migrationTab === 'login'
                    ? 'bg-white text-[#005126] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>النقل المباشر (إذا القاعدة متاحة)</span>
              </button>
            </div>

            {migrationTab === 'json' && (
              <form onSubmit={handleImportJsonBackup} className="space-y-4">
                <div className="bg-amber-50/80 border border-amber-200 text-amber-900 rounded-xl p-3 space-y-2 leading-relaxed">
                  <span className="font-bold block">
                    طريقة بديلة عند توقف تسجيل الدخول في القاعدة القديمة (PostgreSQL SQL Export):
                  </span>
                  <span>
                    1) انسخ استعلام التصدير أدناه وشغّله في <strong>SQL Editor</strong> بلوحة Supabase القديمة (أو عبر pgAdmin / DBeaver / psql) لتحصل على ملف/نص JSON.
                    2) ارفع ملف JSON أو الصقه هنا ليتم استيراد جميع الجداول إلى قاعدتك الجديدة فوراً.
                  </span>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleCopyExportSql}
                      className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {exportSqlCopied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{exportSqlCopied ? 'تم نسخ استعلام التصدير SQL!' : 'نسخ استعلام تصدير البيانات (export_old_data.sql)'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">
                      رفع ملف النسخة الاحتياطية (.json)
                    </label>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleBackupFileUpload}
                      className="w-full p-2 bg-[#f7f9fb] border border-slate-300 rounded-xl text-xs text-slate-700 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">
                      تصفية حسب البريد الإلكتروني (اختياري للمنشآت المتعددة)
                    </label>
                    <input
                      type="email"
                      value={backupFilterEmail}
                      onChange={(e) => setBackupFilterEmail(e.target.value)}
                      placeholder="اتركه فارغاً لاستيراد كل السجلات"
                      className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] font-currency text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    أو الصق محتوى JSON هنا مباشرة *
                  </label>
                  <textarea
                    rows={4}
                    value={backupJsonText}
                    onChange={(e) => setBackupJsonText(e.target.value)}
                    placeholder='{"company_profiles": [...], "products": [...], "invoices": [...]}'
                    className="w-full p-3 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] font-mono text-[11px] text-slate-900"
                    dir="ltr"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isMigrating}
                    className="px-6 py-2.5 bg-[#005126] hover:bg-[#006c35] text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isMigrating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جاري استيراد البيانات...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>استيراد النسخة الاحتياطية الآن</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {migrationTab === 'local' && (
              <div className="space-y-4">
                <div className="bg-emerald-50/70 border border-emerald-200 text-emerald-900 rounded-xl p-3 leading-relaxed">
                  <span className="font-bold block mb-1">استعادة الفواتير والإعدادات المحفوظة في المتصفح:</span>
                  <span>
                    إذا سبق لك فتح النظام على هذا المتصفح قبل حظر القاعدة القديمة، فقد تكون فواتيرك وبيانات منشأتك مخزنة محلياً. اضغط الزر أدناه لرفعها ومزامنتها مع قاعدة البيانات الجديدة فوراً.
                  </span>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={isMigrating}
                    onClick={handleRecoverLocalBrowserCache}
                    className="px-6 py-2.5 bg-[#005126] hover:bg-[#006c35] text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isMigrating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جاري الاستعادة والمزامنة...</span>
                      </>
                    ) : (
                      <>
                        <HardDrive className="w-4 h-4" />
                        <span>فحص واستعادة البيانات المحلية للقاعدة الجديدة</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {migrationTab === 'login' && (
              <form onSubmit={handleMigrateFromOldDb} className="space-y-4">
                <div className="bg-amber-50/80 border border-amber-200 text-amber-900 rounded-xl p-3 leading-relaxed">
                  <span className="font-bold block mb-1">النقل المباشر عبر بيانات الدخول القديمة:</span>
                  <span>
                    أدخل البريد الإلكتروني وكلمة المرور الخاصين بحسابك في مشروع Supabase القديم إذا كان المشروع لا يزال يقبل تسجيل الدخول.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">
                      البريد الإلكتروني في القاعدة القديمة *
                    </label>
                    <input
                      type="email"
                      required
                      value={oldEmail}
                      onChange={(e) => setOldEmail(e.target.value)}
                      placeholder="account@company.com"
                      className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-currency text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">
                      كلمة المرور في القاعدة القديمة *
                    </label>
                    <input
                      type="password"
                      required
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full p-2.5 bg-[#f7f9fb] border border-slate-300 rounded-xl outline-none focus:border-[#005126] focus:ring-1 focus:ring-[#005126] font-currency text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isMigrating}
                    className="px-6 py-2.5 bg-[#005126] hover:bg-[#006c35] text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isMigrating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جاري نقل البيانات...</span>
                      </>
                    ) : (
                      <>
                        <ArrowLeftRight className="w-4 h-4" />
                        <span>بدء نقل البيانات الآن</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {migrationError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{migrationError}</span>
              </div>
            )}

            {migrationResult && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{migrationResult.message}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                  <div>ملف المنشأة: <span className="font-bold font-currency">{migrationResult.counts.company_profiles ?? 0}</span></div>
                  <div>التصنيفات: <span className="font-bold font-currency">{migrationResult.counts.categories ?? 0}</span></div>
                  <div>المنتجات: <span className="font-bold font-currency">{migrationResult.counts.products ?? 0}</span></div>
                  <div>العملاء: <span className="font-bold font-currency">{migrationResult.counts.customers ?? 0}</span></div>
                  <div>الفواتير: <span className="font-bold font-currency">{migrationResult.counts.invoices ?? 0}</span></div>
                  <div>التنبيهات: <span className="font-bold font-currency">{migrationResult.counts.stock_alerts ?? 0}</span></div>
                  <div>سجلات الزكاة: <span className="font-bold font-currency">{migrationResult.counts.zatca_logs ?? 0}</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

