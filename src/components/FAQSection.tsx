import React, { useState } from 'react';
import { ChevronDown, HelpCircle, MessageCircle, ShieldCheck } from 'lucide-react';
import { STORE_CONFIG } from '../data/storeData';
import { trackWhatsAppClick } from '../utils/analytics';

interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

const FAQS: FAQItem[] = [
  {
    category: 'Pricing & Wholesale',
    question: 'What is the difference between Retail and Wholesale pricing at Vape Royale?',
    answer:
      'Retail pricing applies to individual consumers ordering single or few units. Wholesale pricing unlocks automatic tiered batch discounts across our catalog: 8% off at 50+ units, 15% off at 100+ units, and 20% off at 250+ units. Discounts calculate automatically in real time across any mix of flavors and product models in your order bag.',
  },
  {
    category: 'Inventory & Flavors',
    question: 'Can I mix and match different flavors in a wholesale order?',
    answer:
      'Yes. Vape Royale features a proprietary multi-flavor matrix ordering engine. You can select exact breakdown quantities across individual flavors within each brand or case without being forced to order single-flavor master cases.',
  },
  {
    category: 'Dispatch & Ordering',
    question: 'How does WhatsApp order dispatch and verification work?',
    answer:
      'When you finish configuring your order manifest in our bag and submit your coordinates, our system compiles an itemized, structured manifest. This is transmitted directly to our warehouse dispatch desk on WhatsApp (+61 480 850 123) for immediate stock reservation, packaging confirmation, and instant courier assignment.',
  },
  {
    category: 'Authenticity & Lab Testing',
    question: 'Are all products guaranteed 100% authentic?',
    answer:
      'Every device, closed pod, and e-liquid batch is 100% factory-authentic, lab-certified, and accompanied by manufacturer anti-counterfeit scratch-off verification codes and batch serialization.',
  },
  {
    category: 'Fulfillment & Rates',
    question: 'What are the shipping times and delivery thresholds?',
    answer:
      'Orders confirmed before 15:00 AEST are dispatched same-day across Australia. We provide free standard shipping on orders over $100 AUD, free bulk delivery on commercial cases, and priority Same-Day Express or Hub Pickup options. Delivery within major metro areas (Sydney, Melbourne, Brisbane, Perth, Adelaide) typically completes in 1–3 business days.',
  },
  {
    category: 'Compliance & Age Gate',
    question: 'What are the legal nicotine age verification requirements?',
    answer:
      'We strictly enforce adult age verification protocols in accordance with Australian law. Products sold are intended solely for adult consumers aged 18+. Age certification is verified prior to dispatch.',
  },
];

export const FAQSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  const directWhatsAppUrl = `https://wa.me/${STORE_CONFIG.whatsapp}?text=${encodeURIComponent(
    'Hi Vape Royale, I have an inquiry regarding wholesale pricing, minimum order quantities, and shipping.'
  )}`;

  return (
    <section id="faq-section" className="py-14 lg:py-20 bg-white border-t border-[#EAE6DF] w-full max-w-full overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 md:px-10 lg:px-12 w-full min-w-0">
        {/* Section Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#80602D] mb-2 bg-[#F6F2E9] px-3 py-1 rounded-md border border-[#E8DFC8]">
            <HelpCircle className="w-3.5 h-3.5 text-[#B58742]" />
            <span>Commercial FAQ & Inquiries</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#0C0E13] tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#6F6B64] max-w-xl mx-auto leading-relaxed">
            Essential operational details covering volume tier calculation, multi-flavor matrix ordering, authenticity seals, and direct WhatsApp dispatch.
          </p>
        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.question}
                className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? 'border-[#B89360] bg-[#FAF8F5] shadow-xs'
                    : 'border-[#EAE6DF] bg-white hover:border-[#D5CEBF]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <div className="flex flex-col text-left min-w-0">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-[#80602D] mb-0.5">
                      {faq.category}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-[#0C0E13] tracking-tight leading-snug">
                      {faq.question}
                    </span>
                  </div>
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 ${
                      isOpen ? 'bg-[#0C0E13] text-[#D4B68D] rotate-180' : 'bg-[#FAF8F5] text-stone-500'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-[13px] text-[#55514B] leading-relaxed border-t border-[#EAE6DF]/60 animate-in fade-in duration-150">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Quick Help Card */}
        <div className="mt-10 p-5 rounded-xl bg-[#FAF8F5] border border-[#EAE6DF] flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0C0E13] text-[#D4B68D] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#0C0E13]">Have a specific commercial order requirement?</div>
              <div className="text-[11px] text-[#6F6B64]">Our warehouse desk confirms custom pallet allocations & commercial manifests directly.</div>
            </div>
          </div>
          <a
            href={directWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsAppClick('faq_section')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#124E33] hover:bg-[#0E3D28] text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat on WhatsApp (+61 480 850 123)</span>
          </a>
        </div>
      </div>
    </section>
  );
};
