import type { StoreSettings } from '../lib/types';

export interface FaqItem {
  question: string;
  answer: string;
}

export function faqItems(settings: StoreSettings | null): FaqItem[] {
  const policy = settings?.return_policy?.trim();
  return [
    {
      question: 'What exactly are Fuzzy Blooms?',
      answer:
        'Handmade fuzzy-wire flowers, accessories and little seasonal gifts. The flowers are shaped by hand rather than grown, so they keep their shape and colour instead of wilting.',
    },
    {
      question: 'Will the flowers ever wilt?',
      answer:
        'No. Fuzzy Blooms are made from fuzzy wire, so there is no water, soil or fresh stem to look after. They are designed as keepsakes rather than living plants.',
    },
    {
      question: 'Can I order something customised?',
      answer:
        'Yes. Customised bouquets, personalised trees, phone covers and gifting notes are part of what we make. Use the custom order form and share the colours, names or occasion you have in mind.',
    },
    {
      question: 'Where do you ship?',
      answer:
        'Fuzzy Blooms ships across India. The exact shipping charge is shown at checkout when it has been configured in store settings; otherwise it is confirmed with you before any payment is taken.',
    },
    {
      question: 'How long will my order take?',
      answer:
        'Every piece is made by hand, so timing depends on the design and the current order queue. We confirm the timeline with you when your order is accepted — we do not promise a dispatch date before then.',
    },
    {
      question: 'How do payments work right now?',
      answer:
        'Online payment is not connected to this website yet. Placing an order saves an order request and does not charge you. Any payment step will be arranged separately once it is configured.',
    },
    {
      question: 'Can I cancel or return an order?',
      answer:
        policy ||
        'Our returns and cancellation policy is not published yet. If you have questions before ordering, please contact us through Instagram or the contact form so we can help.',
    },
    {
      question: 'How do I get in touch?',
      answer: settings?.contact_email
        ? `Email ${settings.contact_email}, send a message through the contact form, or DM us on Instagram.`
        : 'Send a message through the contact form or DM us on Instagram. We keep replies personal because the studio is small.',
    },
  ];
}
