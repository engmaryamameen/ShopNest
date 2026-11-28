'use client';

import { useId, useState } from 'react';

export function useMobileMenuSections() {
  const id = useId();
  const [expanded, setExpanded] = useState({ shop: true, more: false });
  return {
    expanded,
    sectionId: (section: 'shop' | 'more') => `${id}-${section}`,
    toggle: (section: 'shop' | 'more') =>
      setExpanded((current) => ({ ...current, [section]: !current[section] })),
  };
}
