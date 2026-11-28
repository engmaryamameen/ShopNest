'use client';

import Link from 'next/link';
import { ChevronDownIcon, ArrowRightIcon } from '@/assets/icons';
import { FAQ_GROUPS } from '@/lib/storefront-content/faqs';
import { FOCUS_RING } from './nav/styles';
import { useFaqAccordion } from './use-faq-accordion';

export function FaqList() {
  const accordion = useFaqAccordion();
  return (
    <div className="space-y-10">
      {FAQ_GROUPS.map((group) => (
        <section key={group.id} aria-labelledby={`faq-${group.id}`}>
          <h2 id={`faq-${group.id}`} className="mb-3 text-lg font-semibold text-slate-900">
            {group.title}
          </h2>
          <div className="divide-y divide-slate-100">
            {group.questions.map((item) => {
              const open = accordion.openQuestion === item.id;
              return (
                <div key={item.id}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={accordion.answerId(item.id)}
                      onClick={() => accordion.toggle(item.id)}
                      className={`flex min-h-14 w-full items-center justify-between gap-4 rounded py-4 text-left text-[15px] font-medium leading-6 transition-colors hover:text-[var(--shopnest-action)] motion-reduce:transition-none ${open ? 'text-[var(--shopnest-action)]' : 'text-slate-700'} ${FOCUS_RING}`}
                    >
                      {item.question}
                      <ChevronDownIcon
                        className={`size-4 shrink-0 text-slate-400 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </h3>
                  <div
                    id={accordion.answerId(item.id)}
                    inert={!open}
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div className="pb-5">
                        <p className="max-w-3xl text-sm leading-7 text-slate-600">{item.answer}</p>
                        <Link
                          href={item.link.href}
                          className={`mt-2 inline-flex min-h-10 items-center gap-2 rounded text-sm font-medium text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
                        >
                          {item.link.label}
                          <ArrowRightIcon className="size-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
