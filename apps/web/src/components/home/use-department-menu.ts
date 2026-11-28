'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { usePopover } from '@/components/shop/nav/use-popover';
import { usePresence } from '@/components/shop/nav/use-presence';

export const DEPARTMENT_COLUMN_WIDTH = 272;

/** Mouse intent, bounded flyout placement and navigation stay independent of presentation. */
export function useDepartmentMenu() {
  const popover = usePopover();
  const { open: menuOpen, close: closePopover } = popover;
  const presence = usePresence(popover.open, 200);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [branches, setBranches] = useState<string[]>([]);
  const [anchor, setAnchor] = useState({ left: 16, opensLeft: false, availableHeight: 600 });
  const [branchAnchor, setBranchAnchor] = useState({ top: 0, height: 36 });
  const [branchPlacement, setBranchPlacement] = useState({ top: 0, pointerTop: 18 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const focusTarget = useRef<'root' | 'branch' | null>(null);
  const returnToCategory = useRef<string | null>(null);
  const branchId = branches.at(-1);
  const cancelPending = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => cancelPending, [cancelPending]);
  useEffect(() => {
    if (!menuOpen) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const closeOnResize = () => {
      if (window.innerWidth === viewport.width && window.innerHeight === viewport.height) return;
      cancelPending();
      closePopover();
    };
    window.addEventListener('resize', closeOnResize);
    return () => window.removeEventListener('resize', closeOnResize);
  }, [menuOpen, closePopover, cancelPending]);
  useLayoutEffect(() => {
    if (!popover.open || !branchId) return;
    const height = submenuRef.current?.offsetHeight ?? 0;
    if (!height) return;
    const top = Math.max(0, Math.min(branchAnchor.top, anchor.availableHeight - height));
    const pointerTop = Math.max(
      10,
      Math.min(branchAnchor.top + branchAnchor.height / 2 - top, height - 10),
    );
    setBranchPlacement({ top, pointerTop });
  }, [popover.open, branchId, branchAnchor, anchor.availableHeight]);
  useEffect(() => {
    if (!popover.open || !presence.mounted || !focusTarget.current) return;
    const panel = focusTarget.current === 'branch' ? submenuRef.current : panelRef.current;
    const target =
      Array.from(panel?.querySelectorAll<HTMLElement>('[data-department-item]') ?? []).find(
        (item) => item.dataset.categoryId === returnToCategory.current,
      ) ??
      panel?.querySelector('[data-department-item]') ??
      panel?.querySelector('a');
    (target as HTMLElement | null)?.focus({ preventScroll: true });
    focusTarget.current = null;
    returnToCategory.current = null;
  }, [popover.open, presence.mounted, activeId, branchId]);

  function openFor(id: string, trigger: HTMLButtonElement) {
    cancelPending();
    const root = popover.rootRef.current?.getBoundingClientRect();
    const width = root?.width || window.innerWidth;
    const left = Math.max(
      16,
      Math.min(
        trigger.getBoundingClientRect().left - (root?.left ?? 0),
        width - DEPARTMENT_COLUMN_WIDTH - 16,
      ),
    );
    setAnchor({
      left,
      opensLeft: left + DEPARTMENT_COLUMN_WIDTH * 2 + 12 > width - 16,
      availableHeight: Math.max(120, window.innerHeight - (root?.bottom ?? 0) - 16),
    });
    popover.triggerRef.current = trigger;
    if (!popover.open || activeId !== id) setBranches([]);
    setActiveId(id);
    popover.setOpen(true);
  }
  function close() {
    cancelPending();
    popover.close();
  }
  function toggle(id: string, trigger: HTMLButtonElement) {
    cancelPending();
    if (popover.open && activeId === id) close();
    else openFor(id, trigger);
  }
  function queueHover(action: () => void, event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return;
    cancelPending();
    timer.current = setTimeout(action, 140);
  }
  function hover(id: string, event: PointerEvent<HTMLButtonElement>) {
    const trigger = event.currentTarget;
    queueHover(() => openFor(id, trigger), event);
  }
  function leave(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return;
    cancelPending();
    timer.current = setTimeout(() => {
      if (!popover.rootRef.current?.contains(document.activeElement)) popover.close();
    }, 160);
  }
  function selectBranch(id: string, level: number, trigger: HTMLElement, focus = false) {
    cancelPending();
    if (level === 0) {
      const row = trigger.getBoundingClientRect();
      const top = Math.max(0, row.top - (panelRef.current?.getBoundingClientRect().top ?? 0));
      const height = row.height || 36;
      setBranchAnchor({ top, height });
      setBranchPlacement({ top, pointerTop: height / 2 });
    }
    if (focus) {
      if (branchId === id) {
        submenuRef.current
          ?.querySelector<HTMLElement>('[data-department-item]')
          ?.focus({ preventScroll: true });
      } else focusTarget.current = 'branch';
    }
    setBranches((current) => [...current.slice(0, level), id]);
  }
  return {
    ...popover,
    presence,
    activeId,
    branches,
    branchTop: branchPlacement.top,
    branchPointerTop: branchPlacement.pointerTop,
    anchor,
    panelRef,
    submenuRef,
    close,
    toggle,
    hover,
    leave,
    cancelPending,
    queueHover,
    selectBranch,
    clearBranches: () => {
      cancelPending();
      setBranches([]);
    },
    backBranch: () => {
      cancelPending();
      returnToCategory.current = branchId ?? null;
      focusTarget.current = branches.length > 1 ? 'branch' : 'root';
      setBranches((current) => current.slice(0, -1));
    },
    openFromKeyboard: (id: string, trigger: HTMLButtonElement) => {
      if (popover.open && presence.mounted && activeId === id) {
        panelRef.current
          ?.querySelector<HTMLElement>('[data-department-item]')
          ?.focus({ preventScroll: true });
        return;
      }
      focusTarget.current = 'root';
      openFor(id, trigger);
    },
  };
}
