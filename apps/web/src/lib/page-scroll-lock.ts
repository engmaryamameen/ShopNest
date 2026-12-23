type ScrollLock = { count: number; overflow: string; paddingRight: string };
const locks = new WeakMap<Document, ScrollLock>();

/** One page lock shared by overlapping dialogs and navigation panels. */
export function lockPageScroll(doc: Document): () => void {
  const root = doc.documentElement;
  let lock = locks.get(doc);
  if (!lock) {
    lock = { count: 0, overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    const width = root.getBoundingClientRect().width;
    const padding = parseFloat(doc.defaultView?.getComputedStyle(root).paddingRight ?? '0') || 0;
    root.style.overflow = 'hidden';
    // Padding keeps content still without creating a visible scrollbar gutter.
    const compensation = Math.max(0, root.getBoundingClientRect().width - width);
    if (compensation) root.style.paddingRight = `${padding + compensation}px`;
    locks.set(doc, lock);
  }
  lock.count++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--lock.count) return;
    root.style.overflow = lock.overflow;
    root.style.paddingRight = lock.paddingRight;
    locks.delete(doc);
  };
}
