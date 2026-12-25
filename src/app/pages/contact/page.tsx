import React from "react";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-8 md:py-20">
      <h1 className="text-3xl font-bold tracking-tight text-[#1a1a1a]">
        Contact Us
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#666666]">
        Have a question about your order, sizing, or defective item claim? Reach
        out to our support team and we&apos;ll get back to you within 24–48 hours.
      </p>
      <div className="mt-8 rounded-2xl bg-[#f5f5f3] p-6 text-sm text-[#1a1a1a]">
        <p className="font-semibold">Customer Support</p>
        <p className="mt-1 text-[#666666]">Email: support@tineeowl.com</p>
        <p className="mt-1 text-[#666666]">
          Fulfillment: Singapore, Thailand, Malaysia, Philippines, Vietnam, UK,
          Australia, Canada, Japan, Taiwan, Hong Kong, Macau, Dubai, UAE.
        </p>
      </div>
    </div>
  );
}
