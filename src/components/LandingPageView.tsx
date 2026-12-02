import React, { useMemo, useState } from 'react';

interface LandingPageViewProps {
  onStartTrial: () => void;
  onLogin: () => void;
}

const DEMO_POS_PRODUCTS = [
  { id: 'rice', name: 'أرز بسمتي', price: 38.0 },
  { id: 'olive', name: 'زيت زيتون', price: 42.0 },
  { id: 'dates', name: 'تمر سكري', price: 30.0 },
  { id: 'milk', name: 'حليب', price: 7.0 },
];

export const LandingPageView: React.FC<LandingPageViewProps> = ({
  onStartTrial,
  onLogin,
}) => {
  // Interactive mini-POS state in the Bento card
  const [miniCart, setMiniCart] = useState<Record<string, number>>({
    rice: 1,
    olive: 1,
    dates: 1,
  });

  const miniCartItems = useMemo(
    () =>
      DEMO_POS_PRODUCTS.filter((p) => (miniCart[p.id] || 0) > 0).map((p) => ({
        ...p,
        qty: miniCart[p.id] || 0,
        lineTotal: p.price * (miniCart[p.id] || 0),
      })),
    [miniCart]
  );

  const miniSubtotal = useMemo(
    () => miniCartItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [miniCartItems]
  );
  const miniGrandTotal = useMemo(() => miniSubtotal * 1.15, [miniSubtotal]);

  const handleToggleMiniProduct = (id: string) => {
    setMiniCart((prev) => ({
      ...prev,
      [id]: ((prev[id] || 0) + 1) % 3 || 1,
    }));
  };

  // Deterministic 21x21 QR SVG matrix matching the design
  const qrCells = useMemo(() => {
    const n = 21;
    let seed = 7;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const cells: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
        if (!inFinder && rand() > 0.5) {
          cells.push({ x, y });
        }
      }
    }
    return cells;
  }, []);

  return (
    <div
      className="min-h-screen bg-[#f8faf6] text-[#10231b] leading-[1.8] text-[1.05rem] antialiased selection:bg-[#0b4a33] selection:text-white"
      dir="rtl"
    >
      {/* ===== HERO & NAV ===== */}
      <div className="bg-[#f8faf6]">
        <div className="max-w-[1120px] mx-auto px-6">
          <header className="flex items-center justify-between py-5 gap-4">
            <a
              href="#top"
              className="flex items-center gap-3 font-extrabold text-[1.4rem] text-[#0b4a33] whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3 rounded-md"
            >
              <i className="w-10 h-10 rounded-[10px] bg-[#0b4a33] text-[#f8faf6] grid place-items-center not-italic text-[1.3rem] leading-none">
                ٧
              </i>
              <span>نظام السابعة</span>
            </a>

            <nav aria-label="التنقل الرئيسي" className="hidden md:block">
              <ul className="flex items-center gap-7 list-none p-0 text-[#566a60] font-medium">
                <li>
                  <a
                    href="#features"
                    className="hover:text-[#0b4a33] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3 rounded-md"
                  >
                    المميزات
                  </a>
                </li>
                <li>
                  <a
                    href="#dashboard"
                    className="hover:text-[#0b4a33] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3 rounded-md"
                  >
                    لوحة التحكم
                  </a>
                </li>
                <li>
                  <a
                    href="#zatca"
                    className="hover:text-[#0b4a33] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3 rounded-md"
                  >
                    الفوترة الإلكترونية
                  </a>
                </li>
                <li>
                  <a
                    href="#faq"
                    className="hover:text-[#0b4a33] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3 rounded-md"
                  >
                    الأسئلة الشائعة
                  </a>
                </li>
              </ul>
            </nav>

            <button
              type="button"
              onClick={onStartTrial}
              className="inline-flex items-center justify-center gap-2 font-bold text-[1.05rem] px-[26px] py-3 rounded-xl bg-[#0b4a33] text-white hover:bg-[#13694a] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3"
            >
              ابدأ تجربتك المجانية
            </button>
          </header>

          <main id="top">
            <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-9 lg:gap-14 items-center pt-12 pb-[88px]">
              <div>
                <span className="inline-block text-[0.9rem] font-bold text-[#c9620f] border border-[#c9620f]/40 rounded-full px-3.5 py-0.5 mb-5">
                  تجربة مجانية لمدة 7 أيام
                </span>
                <h1 className="font-extrabold text-[clamp(2.3rem,5vw,3.8rem)] leading-[1.3] text-[#0b4a33] tracking-[-0.01em] text-balance">
                  كل عملية بيع، فاتورة معتمدة في لحظتها.
                </h1>
                <p className="text-[1.2rem] text-[#566a60] max-w-[34em] mt-5 mb-8">
                  نظام السابعة يجمع نقطة البيع والمخزون والعملاء والمحاسبة في شاشة واحدة، ويجهّز فواتيرك للربط مع منصة فاتورة وضريبة القيمة المضافة 15%.
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={onStartTrial}
                    className="inline-flex items-center justify-center gap-2 font-bold text-[1.05rem] px-[26px] py-3 rounded-xl bg-[#0b4a33] text-white hover:bg-[#13694a] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3"
                  >
                    سجّل حسابك الآن
                  </button>
                  <a
                    href="#features"
                    className="inline-flex items-center justify-center gap-2 font-bold text-[1.05rem] px-[26px] py-3 rounded-xl border-[1.5px] border-[#d9e5dd] text-[#10231b] hover:border-[#0b4a33] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3"
                  >
                    تعرّف على المميزات
                  </a>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.92rem] text-[#566a60]">
                  <span>لا حاجة لبطاقة بنكية للبدء.</span>
                  <button
                    type="button"
                    onClick={onLogin}
                    className="font-bold text-[#0b4a33] hover:underline cursor-pointer whitespace-nowrap focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3 rounded-md"
                  >
                    لديك حساب بالفعل؟ تسجيل الدخول
                  </button>
                </div>
              </div>

              <div
                className="grid place-items-start justify-center bg-[#e3f2e9] rounded-[28px] pt-10 px-6 pb-0 overflow-hidden min-h-[520px]"
                aria-label="مثال على فاتورة ضريبية مبسطة"
              >
                <div className="landing-receipt-clip w-full max-w-[330px] bg-white pt-[26px] px-6 pb-9 text-[0.92rem] shadow-[0_18px_40px_-18px_rgba(11,74,51,0.35)]">
                  <h3 className="text-center text-[1.1rem] font-extrabold text-[#0b4a33]">
                    بقالة الواحة
                  </h3>
                  <p className="text-center text-[#566a60] text-[0.8rem] mb-3.5">
                    الرقم الضريبي: 3100 0000 0000 003
                  </p>
                  <div className="border-t-[1.5px] border-b-[1.5px] border-dashed border-[#d9e5dd] py-2.5 my-2.5">
                    <div className="flex justify-between gap-2.5 py-0.5">
                      <span>أرز بسمتي 5 كجم</span>
                      <span className="tabular-nums" dir="ltr">38.00</span>
                    </div>
                    <div className="flex justify-between gap-2.5 py-0.5">
                      <span>زيت زيتون 1 لتر</span>
                      <span className="tabular-nums" dir="ltr">42.00</span>
                    </div>
                    <div className="flex justify-between gap-2.5 py-0.5">
                      <span>تمر سكري 1 كجم</span>
                      <span className="tabular-nums" dir="ltr">30.00</span>
                    </div>
                  </div>
                  <div className="flex justify-between gap-2.5 py-0.5">
                    <span>المجموع قبل الضريبة</span>
                    <span className="tabular-nums" dir="ltr">110.00</span>
                  </div>
                  <div className="flex justify-between gap-2.5 py-0.5">
                    <span>ضريبة القيمة المضافة 15%</span>
                    <span className="tabular-nums" dir="ltr">16.50</span>
                  </div>
                  <div className="flex justify-between gap-2.5 py-0.5 font-extrabold text-[1.1rem] text-[#0b4a33]">
                    <span>الإجمالي (ر.س)</span>
                    <span className="tabular-nums" dir="ltr">126.50</span>
                  </div>

                  <svg
                    className="block mx-auto mt-3.5 mb-1.5 w-[112px] h-[112px] text-[#10231b]"
                    viewBox="0 0 21 21"
                    shapeRendering="crispEdges"
                    role="img"
                    aria-label="رمز QR للفاتورة"
                  >
                    <rect width="21" height="21" fill="#fff" />
                    {qrCells.map((cell, idx) => (
                      <rect
                        key={idx}
                        x={cell.x}
                        y={cell.y}
                        width="1"
                        height="1"
                        fill="currentColor"
                      />
                    ))}
                    {[
                      { x: 0, y: 0 },
                      { x: 14, y: 0 },
                      { x: 0, y: 14 },
                    ].map((pos, idx) => (
                      <g key={idx}>
                        <rect x={pos.x} y={pos.y} width="7" height="7" fill="currentColor" />
                        <rect x={pos.x + 1} y={pos.y + 1} width="5" height="5" fill="#fff" />
                        <rect x={pos.x + 2} y={pos.y + 2} width="3" height="3" fill="currentColor" />
                      </g>
                    ))}
                  </svg>

                  <div className="flex items-center justify-center gap-1.5 text-[0.82rem] font-bold text-[#0b4a33]">
                    <span className="w-2 h-2 rounded-full bg-[#2aa56c]" aria-hidden="true" />
                    <span>مُرسلة إلى هيئة الزكاة</span>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* ===== FEATURES ===== */}
      <section className="py-16 md:py-24 bg-white" id="features">
        <div className="max-w-[1120px] mx-auto px-6">
          <div className="mb-12">
            <h2 className="font-extrabold text-[clamp(1.8rem,3.4vw,2.5rem)] leading-[1.4] text-[#0b4a33] max-w-[18em]">
              كل ما يحتاجه محلك في مكان واحد
            </h2>
            <p className="text-[#566a60] max-w-[34em] mt-2.5">
              من أول عملية بيع إلى آخر تقرير في الشهر، بدون برامج متفرقة.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-6 gap-5">
            {/* POS Large Bento Card */}
            <div className="lg:col-span-3 lg:row-span-2 bg-[#e3f2e9] rounded-[24px] p-7 overflow-hidden">
              <h3 className="text-[1.25rem] font-extrabold text-[#0b4a33]">نقاط البيع</h3>
              <p className="text-[#566a60] mt-1">
                شاشة بيع سريعة، دفع نقدي أو بالبطاقة، وإيصال فوري للعميل.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_1fr] gap-3 mt-[22px]">
                <div className="grid grid-cols-2 gap-2">
                  {DEMO_POS_PRODUCTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggleMiniProduct(item.id)}
                      className="bg-white rounded-xl py-2.5 px-3 text-[0.85rem] font-bold leading-[1.5] text-right hover:ring-2 hover:ring-[#0b4a33]/30 transition-all cursor-pointer"
                    >
                      <span>{item.name}</span>
                      <small className="block font-medium text-[#566a60] text-right tabular-nums" dir="ltr">
                        {item.price.toFixed(2)}
                      </small>
                    </button>
                  ))}
                </div>
                <div className="bg-[#0b4a33] text-white rounded-[14px] p-3.5 flex flex-col gap-1.5 text-[0.85rem]">
                  {miniCartItems.map((item) => (
                    <div key={item.id} className="flex justify-between opacity-85">
                      <span>
                        {item.name}
                        {item.qty > 1 ? ` ×${item.qty}` : ''}
                      </span>
                      <span className="tabular-nums" dir="ltr">
                        {item.lineTotal.toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between opacity-100 font-extrabold text-[1rem] border-t border-white/25 pt-2 mt-auto">
                    <span>الإجمالي</span>
                    <span className="tabular-nums" dir="ltr">
                      {miniGrandTotal.toFixed(2)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onStartTrial}
                    className="bg-white text-[#0b4a33] hover:bg-[#e3f2e9] text-center font-bold rounded-lg py-1.5 mt-1.5 text-[0.9rem] transition-colors cursor-pointer"
                  >
                    دفع
                  </button>
                </div>
              </div>
            </div>

            {/* Invoices Bento Card */}
            <div className="lg:col-span-3 bg-[#f8faf6] border border-[#d9e5dd] rounded-[24px] p-7 overflow-hidden">
              <h3 className="text-[1.25rem] font-extrabold text-[#0b4a33]">الفواتير</h3>
              <p className="text-[#566a60] mt-1">
                إصدار وأرشفة الفواتير الضريبية مع متابعة حالة كل فاتورة.
              </p>
              <div className="mt-4 grid gap-2" aria-hidden="true">
                <div className="flex justify-between items-center bg-white border border-[#d9e5dd] rounded-xl px-3.5 py-2 text-[0.9rem]">
                  <span className="tabular-nums">INV-1042</span>
                  <span className="text-[0.78rem] font-bold rounded-full px-2.5 bg-[#dff3e7] text-[#146c43]">
                    معتمدة
                  </span>
                </div>
                <div className="flex justify-between items-center bg-white border border-[#d9e5dd] rounded-xl px-3.5 py-2 text-[0.9rem]">
                  <span className="tabular-nums">INV-1043</span>
                  <span className="text-[0.78rem] font-bold rounded-full px-2.5 bg-[#e7ebf6] text-[#3d4f8f]">
                    قيد الرفع
                  </span>
                </div>
                <div className="flex justify-between items-center bg-white border border-[#d9e5dd] rounded-xl px-3.5 py-2 text-[0.9rem]">
                  <span className="tabular-nums">INV-1044</span>
                  <span className="text-[0.78rem] font-bold rounded-full px-2.5 bg-[#fbe4e2] text-[#a8342e]">
                    فشل الإرسال
                  </span>
                </div>
              </div>
            </div>

            {/* Stock Bento Card */}
            <div className="lg:col-span-3 bg-[#f8faf6] border border-[#d9e5dd] rounded-[24px] p-7 overflow-hidden">
              <h3 className="text-[1.25rem] font-extrabold text-[#0b4a33]">المخزون</h3>
              <p className="text-[#566a60] mt-1">
                الكميات تتحدث مع كل عملية بيع، وتنبيه عند اقتراب النفاد.
              </p>
              <div className="mt-3" aria-hidden="true">
                <div className="grid grid-cols-[90px_1fr_36px] gap-2.5 items-center text-[0.9rem] mt-2.5">
                  <span>أرز</span>
                  <div className="h-2 bg-[#d9e5dd] rounded-lg overflow-hidden">
                    <span className="block h-full bg-[#58b88b] rounded-lg w-[82%]" />
                  </div>
                  <span className="text-left text-[#566a60] tabular-nums" dir="ltr">82</span>
                </div>
                <div className="grid grid-cols-[90px_1fr_36px] gap-2.5 items-center text-[0.9rem] mt-2.5">
                  <span>زيت زيتون</span>
                  <div className="h-2 bg-[#d9e5dd] rounded-lg overflow-hidden">
                    <span className="block h-full bg-[#58b88b] rounded-lg w-[46%]" />
                  </div>
                  <span className="text-left text-[#566a60] tabular-nums" dir="ltr">46</span>
                </div>
                <div className="grid grid-cols-[90px_1fr_36px] gap-2.5 items-center text-[0.9rem] mt-2.5">
                  <span>تمر</span>
                  <div className="h-2 bg-[#d9e5dd] rounded-lg overflow-hidden">
                    <span className="block h-full bg-[#c9620f] rounded-lg w-[12%]" />
                  </div>
                  <span className="text-left text-[#566a60] tabular-nums" dir="ltr">6</span>
                </div>
              </div>
            </div>

            {/* Small Bento Cards */}
            <div className="lg:col-span-2 bg-[#f8faf6] border border-[#d9e5dd] rounded-[24px] p-7 overflow-hidden">
              <div className="w-11 h-11 rounded-xl bg-[#e3f2e9] grid place-items-center mb-3.5">
                <svg className="w-6 h-6 stroke-[#0b4a33] fill-none stroke-[1.7]" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4zM14 15h6v4h-6z" />
                </svg>
              </div>
              <h3 className="text-[1.25rem] font-extrabold text-[#0b4a33]">التصنيفات</h3>
              <p className="text-[#566a60] mt-1">
                رتّب منتجاتك في تصنيفات واضحة لتجد ما تريد بلمسة واحدة.
              </p>
            </div>

            <div className="lg:col-span-2 bg-[#f8faf6] border border-[#d9e5dd] rounded-[24px] p-7 overflow-hidden">
              <div className="w-11 h-11 rounded-xl bg-[#e3f2e9] grid place-items-center mb-3.5">
                <svg className="w-6 h-6 stroke-[#0b4a33] fill-none stroke-[1.7]" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="8" r="3.5" />
                  <path d="M2.5 20c.6-3.5 3.3-5.5 6.5-5.5s5.9 2 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 14.8c1.9.7 3.2 2.4 3.5 5.2" />
                </svg>
              </div>
              <h3 className="text-[1.25rem] font-extrabold text-[#0b4a33]">العملاء</h3>
              <p className="text-[#566a60] mt-1">
                سجل مشتريات كل عميل وبياناته جاهزة للفاتورة الضريبية.
              </p>
            </div>

            <div className="lg:col-span-2 bg-[#f8faf6] border border-[#d9e5dd] rounded-[24px] p-7 overflow-hidden">
              <div className="w-11 h-11 rounded-xl bg-[#e3f2e9] grid place-items-center mb-3.5">
                <svg className="w-6 h-6 stroke-[#0b4a33] fill-none stroke-[1.7]" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
                </svg>
              </div>
              <h3 className="text-[1.25rem] font-extrabold text-[#0b4a33]">المحاسبة والتقارير</h3>
              <p className="text-[#566a60] mt-1">
                المبيعات والضريبة المستحقة وصافي الربح في تقارير واضحة.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== DASHBOARD (deep green) ===== */}
      <section className="py-16 md:py-24 bg-[#06281c] text-[#e4f1ea] relative overflow-hidden" id="dashboard">
        <div
          className="absolute -bottom-[240px] -left-[160px] w-[640px] h-[640px] rounded-full bg-radial from-[#58b88b]/30 via-transparent to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div className="max-w-[1120px] mx-auto px-6 relative grid grid-cols-1 lg:grid-cols-[0.75fr_1.25fr] gap-9 lg:gap-14 items-center">
          <div>
            <h2 className="font-extrabold text-[clamp(1.8rem,3.4vw,2.5rem)] leading-[1.4] text-white max-w-[18em]">
              لوحة تحكم تريك يومك بنظرة واحدة
            </h2>
            <p className="text-[#a9c8b9] max-w-[34em] mt-2.5">
              افتح النظام وشاهد أداء المبيعات والضريبة قبل أن تبدأ يومك.
            </p>
            <ul className="list-none p-0 mt-[26px] grid gap-3.5">
              {[
                'إجمالي المبيعات وصافيها وضريبة القيمة المضافة المستحقة',
                'اتجاه المبيعات الأسبوعي ومقارنة أيام الأسبوع',
                'توزيع المبيعات حسب طريقة الدفع',
                'حالة اعتماد الفواتير لدى الهيئة في نفس الصفحة',
              ].map((pt, idx) => (
                <li key={idx} className="grid grid-cols-[10px_1fr] gap-3.5 items-start text-[#cfe4d8]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#58b88b] mt-[0.65em]" aria-hidden="true" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="grid grid-cols-1 lg:grid-cols-[130px_1fr] bg-[#f8faf6] text-[#10231b] rounded-[22px] overflow-hidden shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] text-[0.82rem]"
            aria-label="مثال توضيحي للوحة التحكم"
          >
            <div className="hidden lg:grid bg-white border-l border-[#d9e5dd] py-4 px-2.5 gap-1 content-start">
              <b className="flex items-center gap-1.5 text-[#0b4a33] mb-2.5 px-1.5 font-extrabold">
                <i className="w-[22px] h-[22px] rounded-md bg-[#0b4a33] text-white not-italic grid place-items-center text-[0.8rem]">
                  ٧
                </i>
                <span>السابعة</span>
              </b>
              <span className="py-1.5 px-2 rounded-lg bg-[#e3f2e9] text-[#0b4a33] font-bold">الرئيسية</span>
              <span className="py-1.5 px-2 rounded-lg text-[#566a60]">نقاط البيع</span>
              <span className="py-1.5 px-2 rounded-lg text-[#566a60]">الفواتير</span>
              <span className="py-1.5 px-2 rounded-lg text-[#566a60]">المخزون</span>
              <span className="py-1.5 px-2 rounded-lg text-[#566a60]">التصنيفات</span>
              <span className="py-1.5 px-2 rounded-lg text-[#566a60]">العملاء</span>
              <span className="py-1.5 px-2 rounded-lg text-[#566a60]">المحاسبة</span>
              <span className="py-1.5 px-2 rounded-lg text-[#566a60]">التقارير</span>
            </div>

            <div className="p-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                <div className="bg-white border border-[#d9e5dd] rounded-xl py-2 px-2.5 text-[#566a60] text-[0.72rem] leading-[1.5]">
                  <span>إجمالي المبيعات</span>
                  <b className="block text-[1rem] text-[#10231b] font-extrabold text-right tabular-nums" dir="ltr">
                    4,820 ر.س
                  </b>
                </div>
                <div className="bg-white border border-[#d9e5dd] rounded-xl py-2 px-2.5 text-[#566a60] text-[0.72rem] leading-[1.5]">
                  <span>ضريبة القيمة المضافة</span>
                  <b className="block text-[1rem] text-[#10231b] font-extrabold text-right tabular-nums" dir="ltr">
                    628.70 ر.س
                  </b>
                </div>
                <div className="bg-white border border-[#d9e5dd] rounded-xl py-2 px-2.5 text-[#566a60] text-[0.72rem] leading-[1.5]">
                  <span>صافي المبيعات</span>
                  <b className="block text-[1rem] text-[#10231b] font-extrabold text-right tabular-nums" dir="ltr">
                    4,191 ر.س
                  </b>
                </div>
                <div className="bg-white border border-[#d9e5dd] rounded-xl py-2 px-2.5 text-[#566a60] text-[0.72rem] leading-[1.5]">
                  <span>الفواتير الصادرة</span>
                  <b className="block text-[1rem] text-[#10231b] font-extrabold text-right tabular-nums" dir="ltr">
                    63
                  </b>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-2 mt-2">
                <div className="bg-white border border-[#d9e5dd] rounded-xl p-3">
                  <h4 className="text-[0.8rem] font-bold mb-2">اتجاه المبيعات الأسبوعي</h4>
                  <div className="flex items-end gap-[7px] h-[110px]" dir="ltr">
                    <span className="landing-bar-grow flex-1 bg-[#58b88b] rounded-t-[5px] h-[42%]" />
                    <span className="landing-bar-grow flex-1 bg-[#58b88b] rounded-t-[5px] h-[60%] [animation-delay:80ms]" />
                    <span className="landing-bar-grow flex-1 bg-[#58b88b] rounded-t-[5px] h-[48%] [animation-delay:160ms]" />
                    <span className="landing-bar-grow flex-1 bg-[#58b88b] rounded-t-[5px] h-[76%] [animation-delay:240ms]" />
                    <span className="landing-bar-grow flex-1 bg-[#0b4a33] rounded-t-[5px] h-[94%] [animation-delay:320ms]" />
                    <span className="landing-bar-grow flex-1 bg-[#58b88b] rounded-t-[5px] h-[68%] [animation-delay:400ms]" />
                    <span className="landing-bar-grow flex-1 bg-[#58b88b] rounded-t-[5px] h-[55%] [animation-delay:480ms]" />
                  </div>
                  <div className="flex text-[0.65rem] text-[#566a60] mt-1" dir="ltr">
                    {['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'].map((d) => (
                      <span key={d} className="flex-1 text-center">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#d9e5dd] rounded-xl p-3">
                  <h4 className="text-[0.8rem] font-bold mb-2">طريقة الدفع</h4>
                  <div className="landing-donut w-[84px] h-[84px] rounded-full mt-1 mx-auto mb-2 grid place-items-center">
                    <div className="w-[50px] h-[50px] rounded-full bg-white" />
                  </div>
                  <div className="text-[0.68rem] text-[#566a60] grid gap-0.5">
                    <span className="flex items-center">
                      <i className="inline-block w-2 h-2 rounded-full bg-[#0b4a33] ml-1.5" />
                      بطاقة 58%
                    </span>
                    <span className="flex items-center">
                      <i className="inline-block w-2 h-2 rounded-full bg-[#58b88b] ml-1.5" />
                      نقدًا 28%
                    </span>
                    <span className="flex items-center">
                      <i className="inline-block w-2 h-2 rounded-full bg-[#bfe3d0] ml-1.5" />
                      أخرى 14%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== ZATCA ===== */}
      <section className="py-16 md:py-24 bg-[#f8faf6]" id="zatca">
        <div className="max-w-[1120px] mx-auto px-6">
          <div className="mb-12">
            <h2 className="font-extrabold text-[clamp(1.8rem,3.4vw,2.5rem)] leading-[1.4] text-[#0b4a33] max-w-[18em]">
              من شاشة البيع إلى هيئة الزكاة، بدون خطوات يدوية
            </h2>
            <p className="text-[#566a60] max-w-[34em] mt-2.5">
              اربط جهازك بمنصة فاتورة بخطوات التهيئة، وتابع حالة كل فاتورة. وإلى أن يكتمل الربط، تستطيع إصدار الفواتير محليًا دون توقف عن البيع.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-8 lg:gap-0 mb-14">
            {[
              {
                title: 'عملية بيع',
                desc: 'تسجّل البيع من شاشة نقطة البيع',
                icon: <path d="M3 9l1.5-5h15L21 9M4 9v11h16V9M9 20v-6h6v6" />,
                final: false,
              },
              {
                title: 'فاتورة ضريبية',
                desc: 'تُصدر مع الضريبة ورمز QR',
                icon: <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />,
                final: false,
              },
              {
                title: 'رفع إلى فاتورة',
                desc: 'إرسال إلى منصة الهيئة',
                icon: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
                final: false,
              },
              {
                title: 'اعتماد',
                desc: 'تظهر معتمدة في لوحة التحكم',
                icon: <path d="M5 12.5l4.5 4.5L19 7.5" />,
                final: true,
              },
            ].map((node, idx) => (
              <div key={idx} className="relative text-center px-3">
                {!node.final && (
                  <span
                    className="hidden lg:block absolute top-[30px] left-[calc(-50%+36px)] w-[calc(100%-72px)] border-t-2 border-dashed border-[#aac7b8]"
                    aria-hidden="true"
                  />
                )}
                <div
                  className={`w-[60px] h-[60px] rounded-full border-2 border-[#0b4a33] grid place-items-center mx-auto mb-3 relative z-10 ${
                    node.final ? 'bg-[#0b4a33]' : 'bg-white'
                  }`}
                >
                  <svg
                    className={`w-[26px] h-[26px] fill-none stroke-[1.7] ${
                      node.final ? 'stroke-white' : 'stroke-[#0b4a33]'
                    }`}
                    viewBox="0 0 24 24"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {node.icon}
                  </svg>
                </div>
                <h3 className="text-[1.05rem] font-extrabold">{node.title}</h3>
                <p className="text-[#566a60] text-[0.92rem] leading-[1.6]">{node.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-[#d9e5dd] border-t-4 border-t-[#2aa56c] rounded-[18px] py-5 px-[22px]">
              <b className="block text-[1.05rem] font-extrabold">معتمدة</b>
              <span className="text-[#566a60] text-[0.92rem]">فواتير موثّقة لدى الهيئة</span>
            </div>
            <div className="bg-white border border-[#d9e5dd] border-t-4 border-t-[#6a7fd1] rounded-[18px] py-5 px-[22px]">
              <b className="block text-[1.05rem] font-extrabold">قيد الرفع</b>
              <span className="text-[#566a60] text-[0.92rem]">بانتظار المزامنة</span>
            </div>
            <div className="bg-white border border-[#d9e5dd] border-t-4 border-t-[#d9534f] rounded-[18px] py-5 px-[22px]">
              <b className="block text-[1.05rem] font-extrabold">فشل الإرسال</b>
              <span className="text-[#566a60] text-[0.92rem]">تتطلب مراجعة</span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== BUSINESS TYPES ===== */}
      <section className="py-16 md:py-24 bg-white" id="business">
        <div className="max-w-[1120px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-9 lg:gap-14 items-center">
          <div>
            <h2 className="font-extrabold text-[clamp(1.8rem,3.4vw,2.5rem)] leading-[1.4] text-[#0b4a33] max-w-[18em]">
              مناسب لمختلف أنواع الأنشطة
            </h2>
            <p className="text-[#566a60] max-w-[34em] mt-2.5">
              أي نشاط يبيع للعملاء ويحتاج فاتورة ضريبية، يستفيد من النظام.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {[
              'المقاهي والمطاعم',
              'البقالات والمتاجر',
              'محلات الملابس',
              'الصيدليات',
              'الصالونات والخدمات',
              'الورش والصيانة',
              'محلات الجوالات',
              'المخابز والحلويات',
            ].map((sector) => (
              <span
                key={sector}
                className="py-2.5 px-[22px] rounded-full bg-[#f8faf6] border border-[#d9e5dd] font-bold text-[#0b4a33]"
              >
                {sector}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ===== STEPS ===== */}
      <section className="py-16 md:py-24 bg-[#e3f2e9]" id="start">
        <div className="max-w-[1120px] mx-auto px-6">
          <div className="mb-12">
            <h2 className="font-extrabold text-[clamp(1.8rem,3.4vw,2.5rem)] leading-[1.4] text-[#0b4a33] max-w-[18em]">
              تشغيل متجرك في ثلاث خطوات
            </h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {[
              {
                num: '1',
                title: 'أنشئ حسابك',
                desc: 'سجّل بياناتك وبيانات منشأتك، وتبدأ تجربتك المجانية فورًا.',
              },
              {
                num: '2',
                title: 'أضف منتجاتك',
                desc: 'أدخل الأصناف والأسعار والتصنيفات، أو ابدأ بما لديك.',
              },
              {
                num: '3',
                title: 'ابدأ البيع',
                desc: 'افتح شاشة البيع، وكل فاتورة تُحفظ وتُحتسب ضريبتها تلقائيًا.',
              },
            ].map((step) => (
              <div key={step.num} className="bg-white rounded-[24px] py-[30px] px-7">
                <em className="w-11 h-11 rounded-full bg-[#0b4a33] text-white not-italic font-extrabold text-[1.2rem] grid place-items-center mb-[18px]">
                  {step.num}
                </em>
                <h3 className="text-[1.25rem] font-extrabold text-[#0b4a33]">{step.title}</h3>
                <p className="text-[#566a60] mt-1">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FAQ + FINAL CTA ===== */}
      <section className="pt-16 md:pt-24 pb-16 bg-[#f8faf6]" id="faq">
        <div className="max-w-[1120px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-[0.7fr_1.3fr] gap-9 lg:gap-14">
          <div>
            <h2 className="font-extrabold text-[clamp(1.8rem,3.4vw,2.5rem)] leading-[1.4] text-[#0b4a33] max-w-[18em]">
              أسئلة شائعة
            </h2>
            <p className="text-[#566a60] max-w-[34em] mt-2.5">
              لم تجد إجابتك؟ ابدأ التجربة المجانية وجرّب بنفسك.
            </p>
          </div>
          <div>
            {[
              {
                q: 'هل أحتاج بطاقة بنكية للتجربة المجانية؟',
                a: 'لا. تسجّل حسابك وتبدأ مباشرة، والتجربة مدتها 7 أيام.',
                defaultOpen: true,
              },
              {
                q: 'هل أستطيع البيع قبل إكمال الربط مع هيئة الزكاة؟',
                a: 'نعم. يمكنك إصدار الفواتير محليًا، ثم إكمال خطوات التهيئة والربط مع منصة فاتورة متى كنت جاهزًا.',
                defaultOpen: false,
              },
              {
                q: 'كيف أعرف أن فواتيري وصلت إلى الهيئة؟',
                a: 'تعرض لوحة التحكم عدد الفواتير المعتمدة، وقيد الرفع، وما فشل إرساله ويحتاج مراجعة.',
                defaultOpen: false,
              },
              {
                q: 'هل تُحتسب الضريبة تلقائيًا؟',
                a: 'نعم. تُحتسب ضريبة القيمة المضافة 15% على كل عملية بيع وتظهر في الفاتورة والتقارير.',
                defaultOpen: false,
              },
              {
                q: 'هل يعمل النظام على الجوال والكمبيوتر؟',
                a: 'يعمل من المتصفح على الكمبيوتر واللوحي والجوال، دون تثبيت برامج.',
                defaultOpen: false,
              },
            ].map((item, idx) => (
              <details
                key={idx}
                open={item.defaultOpen}
                className="group border-t border-[#d9e5dd] last:border-b py-[18px]"
              >
                <summary className="cursor-pointer font-bold text-[1.12rem] list-none flex items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <span
                    className="text-[1.5rem] leading-none text-[#0b4a33] transition-transform duration-200 group-open:rotate-45 shrink-0"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="text-[#566a60] mt-2.5">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-16 md:pb-24 bg-[#f8faf6]">
        <div className="max-w-[1120px] mx-auto px-6">
          <div className="bg-[#0b4a33] rounded-[32px] py-16 px-8 text-center text-[#d9eee3] relative overflow-hidden">
            <div
              className="absolute -top-[200px] -right-[120px] w-[420px] h-[420px] rounded-full bg-radial from-[#58b88b]/45 via-transparent to-transparent pointer-events-none"
              aria-hidden="true"
            />
            <div className="relative">
              <h2 className="font-extrabold text-[clamp(1.8rem,3.4vw,2.5rem)] leading-[1.4] text-white mx-auto max-w-[18em]">
                جرّب نظام السابعة سبعة أيام مجانًا
              </h2>
              <p className="mt-2.5">ابدأ البيع وإصدار الفواتير الضريبية اليوم.</p>
              <div className="flex flex-wrap justify-center gap-3 mt-7">
                <button
                  type="button"
                  onClick={onStartTrial}
                  className="inline-flex items-center justify-center gap-2 font-bold text-[1.05rem] px-[26px] py-3 rounded-xl bg-white text-[#0b4a33] hover:bg-[#e3f2e9] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3"
                >
                  ابدأ الآن
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center gap-2 font-bold text-[1.05rem] px-[26px] py-3 rounded-xl border-[1.5px] border-white/35 text-white hover:border-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-3 focus-visible:outline-[#c9620f] focus-visible:outline-offset-3"
                >
                  راجع المميزات
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="bg-[#06281c] text-[#9db7aa] pt-12 pb-7 text-[0.95rem]">
        <div className="max-w-[1120px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr_1fr] gap-8">
            <div>
              <a
                href="#top"
                className="flex items-center gap-3 font-extrabold text-[1.4rem] text-white mb-2.5 w-fit"
              >
                <i className="w-10 h-10 rounded-[10px] bg-[#58b88b] text-[#06281c] grid place-items-center not-italic text-[1.3rem] leading-none">
                  ٧
                </i>
                <span>نظام السابعة</span>
              </a>
              <p>نقطة بيع وفوترة إلكترونية للمنشآت في المملكة العربية السعودية.</p>
            </div>
            <div>
              <h4 className="text-white font-bold mb-2">النظام</h4>
              <ul className="list-none p-0 grid gap-1">
                <li>
                  <a href="#features" className="hover:text-white transition-colors">
                    المميزات
                  </a>
                </li>
                <li>
                  <a href="#dashboard" className="hover:text-white transition-colors">
                    لوحة التحكم
                  </a>
                </li>
                <li>
                  <a href="#zatca" className="hover:text-white transition-colors">
                    الفوترة الإلكترونية
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-2">المزيد</h4>
              <ul className="list-none p-0 grid gap-1">
                <li>
                  <a href="#business" className="hover:text-white transition-colors">
                    الأنشطة المناسبة
                  </a>
                </li>
                <li>
                  <a href="#start" className="hover:text-white transition-colors">
                    كيف تبدأ
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-white transition-colors">
                    الأسئلة الشائعة
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <p className="border-t border-[#12301f] mt-8 pt-5 text-[0.88rem]">
            © 2026 نظام السابعة. جميع الحقوق محفوظة.
          </p>
        </div>
      </footer>
    </div>
  );
};
