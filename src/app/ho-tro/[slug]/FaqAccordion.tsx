"use client";

import { useId, useState } from "react";
import Link from "next/link";

type Faq = {
  question: string;
  answer: string;
  link?: string;
  linkLabel?: string;
  linkPrefix?: string;
  secondLink?: string;
  secondLinkLabel?: string;
};

export function FaqAccordion({ faqs }: { faqs: Faq[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const id = useId();

  return (
    <div className="mt-8 divide-y divide-[#d5dfdc]">
      {faqs.map((faq, index) => {
        const isOpen = openIndex === index;
        const panelId = `${id}-answer-${index}`;

        return (
          <div key={faq.question} className="py-4">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 text-left text-sm font-semibold text-[#163832] transition-colors hover:text-[#3b8d82] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3b8d82] md:text-base"
            >
              {faq.question}
              <span
                aria-hidden="true"
                className={`inline-block text-2xl leading-none transition-transform duration-300 ease-in-out motion-reduce:transition-none ${isOpen ? "rotate-45" : "rotate-0"}`}
              >
                +
              </span>
            </button>
            <div
              id={panelId}
              inert={!isOpen}
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
            >
              <div className="overflow-hidden">
                <p className="mt-3 text-sm leading-relaxed text-[#526b66] md:text-base">
                  {faq.answer}{faq.linkPrefix ? (
                    <span className="mt-3 block">
                      {faq.linkPrefix}{" "}
                      {faq.link && faq.linkLabel && <Link href={faq.link} className="underline">{faq.linkLabel}</Link>}
                      {faq.secondLink && faq.secondLinkLabel && (
                        <>
                          {", "}
                          <Link href={faq.secondLink} className="underline">{faq.secondLinkLabel}</Link>
                        </>
                      )}
                    </span>
                  ) : faq.link && faq.linkLabel ? (
                    <> <Link href={faq.link} className="underline">{faq.linkLabel}</Link></>
                  ) : null}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
