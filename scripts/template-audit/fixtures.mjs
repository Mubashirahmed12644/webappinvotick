// Documents for the template audit and the gallery: realistic content from the markets Invotick serves
// (PKR, NGN, INR, SAR, USD...), in the shapes that break layouts — one line, a page, two pages, three-plus
// pages; right to left; very long names; a 12-digit amount; logo or none; every summary row or none; stamp
// and signature; long remarks, payment instructions and terms.

const svg = (s) => "data:image/svg+xml;base64," + Buffer.from(s).toString("base64");

export const LOGO = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120">
<rect x="6" y="14" width="92" height="92" rx="22" fill="#0f766e"/><path d="M30 78 L52 34 L74 78 Z" fill="#fff"/><circle cx="52" cy="66" r="9" fill="#0f766e"/>
<text x="110" y="62" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#0f172a">GIFTAT</text>
<text x="111" y="88" font-family="Arial, sans-serif" font-size="15" letter-spacing="3" fill="#475569">ENGINEERING</text></svg>`);

export const SIGNATURE = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="150" viewBox="0 0 300 150">
<path d="M20 110 C60 20, 80 140, 110 70 S150 40, 160 95 S210 60, 230 80 S260 100, 285 60" fill="none" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round"/></svg>`);

export const STAMP = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
<circle cx="100" cy="100" r="90" fill="none" stroke="#b91c1c" stroke-width="6" opacity="0.8"/><circle cx="100" cy="100" r="68" fill="none" stroke="#b91c1c" stroke-width="2" opacity="0.8"/>
<text x="100" y="94" text-anchor="middle" font-family="Arial" font-size="22" font-weight="700" fill="#b91c1c" opacity="0.85">GIFTAT</text>
<text x="100" y="120" text-anchor="middle" font-family="Arial" font-size="14" fill="#b91c1c" opacity="0.85">LAHORE</text></svg>`);

const ITEMS_EN = [
  ["Copper cable 2.5 mm², 100 m roll", "Pakistan Cables, PVC insulated"],
  ["Labour: rewiring of kitchen circuit", null],
  ["Solar panel 550 W mono PERC", "Tier-1, 25-year warranty"],
  ["Hybrid inverter 6 kW", null],
  ["MCB 32 A double pole", null],
  ["Site visit and load assessment", "Includes report"],
  ["LED panel light 24 W", null],
  ["Distribution board, 12 way", null],
  ["Earthing rod with chemical", null],
  ["Conduit pipe 25 mm (per length)", null],
  ["Engine oil change, 5W-30 synthetic", null],
  ["Brake pads, front pair", null],
];
const ITEMS_AR = [
  ["كابل نحاسي ٢٫٥ مم، لفة ١٠٠ م", null],
  ["أجور: إعادة تمديد دائرة المطبخ", null],
  ["لوح شمسي ٥٥٠ واط", "ضمان ٢٥ سنة"],
  ["عاكس هجين ٦ كيلوواط", null],
  ["قاطع كهربائي ٣٢ أمبير", null],
  ["زيارة الموقع وتقييم الحمل", null],
];
const LONG_NAME = "Supply, installation, testing and commissioning of the complete three-phase distribution system for the new warehouse block B";

const LONG_TERMS = "1. Payment is due within 30 days of the invoice date.\n2. Late payments carry a charge of 1.5% per month on the outstanding balance.\n3. Goods remain the property of the seller until paid in full.\n4. Warranty claims must be made in writing within 12 months of installation and do not cover misuse, power surges or unauthorised repairs.\n5. Any dispute is subject to the jurisdiction of the courts of Lahore.";
const LONG_NOTES = "Work carried out at the client's Gulberg site between 2 and 9 December. Old fittings were removed and disposed of. Please keep this invoice for the warranty.";
const PAYMENT = "Bank transfer: Meezan Bank, A/C 0101-0105678901, IBAN PK36MEZN0001010105678901\nJazzCash / Easypaisa: 0300 1234567";

export const PROFILES = ["plain", "full", "rtl", "stress"];

function items(n, profile) {
  const src = profile === "rtl" ? ITEMS_AR : ITEMS_EN;
  return Array.from({ length: n }, (_, k) => {
    const [name0, desc] = src[k % src.length];
    const big = profile === "stress";
    const name = big && k % 3 === 0 ? `${LONG_NAME} (${k + 1})` : name0 + (k >= src.length ? ` (${Math.floor(k / src.length) + 1})` : "");
    const quantity = (k % 4) + 1;
    const unitPrice = big ? (k === 0 ? 987654321098.76 : 12500000 + k * 1375.5) : 1250 + k * 437.25;
    const discountValue = profile === "full" && k % 3 === 1 ? 5 : 0;
    const taxRate = profile === "full" || profile === "rtl" ? (k % 2 ? 17 : 5) : 0;
    return { sn: k + 1, name, description: profile === "full" ? desc : null, quantity, unitPrice, discountValue, discountType: "PERCENTAGE", taxRate, amount: Math.round(unitPrice * quantity * 100) / 100 };
  });
}

const BUSINESS = {
  plain: { name: "Giftat Engineering", city: "Lahore", country: "Pakistan", phone: "+92 300 1234567", emailAddress: "info@giftat.pk" },
  full: { name: "GIFTAT ENGINEERING (PVT) LTD — Electrical, Solar & HVAC Contractors", addressLine1: "Plot 14-B, Industrial Estate, Kot Lakhpat", city: "Lahore", country: "Pakistan", phone: "+92 42 3587 1100", emailAddress: "accounts@giftat-engineering.com.pk", taxId: "NTN 4528193-7" },
  rtl: { name: "مؤسسة النور للتجارة والمقاولات", addressLine1: "طريق الملك فهد", city: "الرياض", country: "المملكة العربية السعودية", phone: "+966 11 456 7890", emailAddress: "info@alnoor.sa", taxId: "300123456700003" },
  stress: { name: "Adeyemi & Okonkwo Integrated Building Services and General Merchandise Nigeria Limited", addressLine1: "Plot 1027, Adeola Odeku Street, Victoria Island", city: "Lagos", country: "Nigeria", phone: "+234 803 123 4567", emailAddress: "billing@adeyemi-okonkwo-integrated.com.ng", logoGenerated: true },
};
const CLIENT = {
  plain: { id: "c1", name: "Hassan Raza", city: "Lahore", country: "Pakistan", phone: "+92 321 7654321" },
  full: { id: "c2", name: "Muhammad Abdullah Khan Niazi", companyName: "Niazi Textile Mills (Pvt) Limited, Faisalabad Unit No. 3", addressLine1: "34-C Canal Road", city: "Faisalabad", country: "Pakistan", phone: "+92 41 8765432", emailAddress: "procurement@niazitextile.com" },
  rtl: { id: "c3", name: "شركة الأفق الحديثة", companyName: "قسم المشتريات", city: "جدة", country: "المملكة العربية السعودية", phone: "+966 12 345 6789", emailAddress: "buy@ufuq.sa" },
  stress: { id: "c4", name: "Chukwuemeka Oluwaseun Abubakar-Danjuma", companyName: "Federal Ministry of Works and Housing, Lagos Zonal Directorate of Engineering Services", addressLine1: "Block 3, Federal Secretariat Complex, Ikoyi", city: "Lagos", country: "Nigeria", phone: "+234 1 271 0000", emailAddress: "zonal.director.engineering.services@works.gov.ng" },
};
const CURRENCY = { plain: "PKR", full: "USD", rtl: "SAR", stress: "NGN" };

export function makeDoc({ templateKey, density, count, profile, estimate = false, extra = {} }) {
  const its = items(count, profile);
  const subtotal = Math.round(its.reduce((s, it) => s + it.amount, 0) * 100) / 100;
  const withExtras = profile === "full" || profile === "rtl" || profile === "stress";
  const discountAmount = profile === "full" ? Math.round(subtotal * 0.02 * 100) / 100 : 0;
  const taxAmount = profile === "full" || profile === "rtl" ? Math.round(subtotal * 0.11 * 100) / 100 : 0;
  const shippingCost = profile === "full" ? 45 : profile === "stress" ? 250000 : 0;
  const total = Math.round((subtotal - discountAmount + taxAmount + shippingCost) * 100) / 100;
  const amountPaid = profile === "full" || profile === "rtl" ? Math.round(total * 0.3 * 100) / 100 : 0;
  const legacy = templateKey?.startsWith("legacy-");
  const n = legacy ? Number(templateKey.slice(7)) : 1;
  const LEG = { 1: ["#0D4DC0", 4], 2: [null, 1], 3: ["#9269FF", null], 4: ["#95C7D5", 6], 5: ["#663E37", 5], 6: [null, 2], 7: ["#50535A", 3], 8: ["#01224C", 8], 9: ["#AD4800", 7], 10: ["#702D3D", 9] }[n];
  return {
    id: `audit-${templateKey}-${density}-${count}-${profile}`,
    documentType: estimate ? "ESTIMATE" : "INVOICE",
    language: profile === "rtl" ? "ar" : null,
    invoiceNumber: profile === "stress" ? "INV-2026-LAG-000045-B" : "INV-2026-0045",
    invoiceDate: "2026-12-21",
    dueDate: "2027-01-20",
    poNumber: profile === "full" || profile === "stress" ? "PO-778190" : null,
    status: "SENT",
    currency: CURRENCY[profile],
    subtotal, discountAmount, taxAmount, shippingCost, total,
    amountPaid,
    balanceDue: Math.round((total - amountPaid) * 100) / 100,
    paymentStatus: amountPaid ? "PARTIALLY_PAID" : "UNPAID",
    notes: profile === "plain" ? null : profile === "rtl" ? "يرجى الدفع خلال ٣٠ يوماً. شكراً لتعاملكم معنا." : LONG_NOTES,
    remarksPosition: null,
    paymentInstructions: withExtras ? PAYMENT : null,
    terms: profile === "full" || profile === "stress" ? LONG_TERMS : profile === "rtl" ? "الدفع خلال ٣٠ يوماً من تاريخ الفاتورة." : null,
    color: legacy ? LEG[0] ?? "#0D4DC0" : "#0D4DC0",
    titleColor: null,
    toggles: { logo: true, title: true, sender: true, receiver: true, notes: true, payment: true, terms: true, signature: true, stamp: true, total: true, items: true },
    business: { ...BUSINESS[profile], logo: profile === "full" || profile === "rtl" ? LOGO : profile === "stress" ? LOGO : null },
    client: CLIENT[profile],
    headerImage: legacy && LEG[1] ? `/system-assets/header_${LEG[1]}.png` : null,
    backgroundImage: null,
    backgroundOpacity: 1,
    signatureImage: profile === "full" ? SIGNATURE : null,
    stampImage: profile === "full" ? STAMP : null,
    hideInvotickFooter: null,
    items: its,
    templateKey: legacy ? null : templateKey,
    templateDensity: density,
    taxBreakdown: profile === "full" ? [{ rate: 5, taxable: Math.round(subtotal * 0.5 * 100) / 100, tax: Math.round(subtotal * 0.025 * 100) / 100, name: "GST" }, { rate: 17, taxable: Math.round(subtotal * 0.5 * 100) / 100, tax: Math.round(subtotal * 0.085 * 100) / 100, name: "GST" }] : null,
    ...extra,
  };
}
