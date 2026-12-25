"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { FAQS } from "@/data/site";

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-12 md:px-8 md:py-16">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="text-2xl font-bold tracking-tight text-[#163832] md:text-3xl">
            Need a Little Hand?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#526b66]">
            We like to keep things simple and stress-free. Flutter over to our
            FAQ section to find quick answers to our most common questions!
          </p>
          <Link
            href="/pages/faqs"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[#4ba89b] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#3b8d82] transition-colors"
          >
            Fly to FAQs
          </Link>
        </div>

        <div className="divide-y divide-[#e6e1d8] border-y border-[#e6e1d8] lg:col-span-7">
          {FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={faq.question} className="py-4">
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left"
                >
                  <span className="text-sm font-semibold text-[#163832] md:text-base">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 flex-shrink-0 text-[#526b66] transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isOpen ? "grid-rows-[1fr] opacity-100 mt-3" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <p className="overflow-hidden text-sm leading-relaxed text-[#526b66]">
                    {faq.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
