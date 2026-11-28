'use client';

import { useId, useState } from 'react';

export function useFaqAccordion() {
  const prefix = useId();
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
  return {
    openQuestion,
    answerId: (id: string) => `${prefix}-${id}`,
    toggle: (id: string) => setOpenQuestion((current) => (current === id ? null : id)),
  };
}
