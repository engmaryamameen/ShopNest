import type { DragEvent } from 'react';

export type CategoryDrag = {
  source: string | null;
  target: string | null;
  start: (id: string, event: DragEvent) => void;
  over: (id: string, event: DragEvent) => void;
  drop: (id: string, event: DragEvent) => void;
  end: () => void;
};
