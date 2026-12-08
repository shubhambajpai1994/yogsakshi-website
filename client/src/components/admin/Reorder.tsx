/**
 * Reorder helpers: up/down buttons (keyboard + screen reader friendly) and
 * HTML5 drag-and-drop for pointer users.
 */
import { useState, type DragEvent } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { cx, iconBtn } from './styles';

export function moveItem<T>(arr: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) return [...arr];
  const next = [...arr];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

export function ReorderButtons({
  index,
  count,
  onMove,
  label,
  disabled,
}: {
  index: number;
  count: number;
  onMove: (from: number, to: number) => void;
  /** e.g. "testimonial by Riya" */
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center" role="group" aria-label={`Reorder ${label}`}>
      <button type="button" className={iconBtn} onClick={() => onMove(index, index - 1)} disabled={disabled || index === 0} aria-label={`Move ${label} up`} title="Move up">
        <ArrowUp size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={iconBtn}
        onClick={() => onMove(index, index + 1)}
        disabled={disabled || index >= count - 1}
        aria-label={`Move ${label} down`}
        title="Move down"
      >
        <ArrowDown size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

export function DragHandle() {
  return (
    <span className="hidden sm:inline-flex cursor-grab active:cursor-grabbing text-(--admin-faint) hover:text-(--admin-muted)" aria-hidden="true" title="Drag to reorder">
      <GripVertical size={16} />
    </span>
  );
}

/** Drag-and-drop sorting for a list; returns props to spread on each item. */
export function useDragSort(onMove: (from: number, to: number) => void, enabled = true) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const itemProps = (index: number) =>
    enabled
      ? {
          draggable: true,
          onDragStart: (e: DragEvent) => {
            setDragIndex(index);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', String(index));
          },
          onDragOver: (e: DragEvent) => {
            if (dragIndex === null) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (overIndex !== index) setOverIndex(index);
          },
          onDrop: (e: DragEvent) => {
            e.preventDefault();
            if (dragIndex !== null && dragIndex !== index) onMove(dragIndex, index);
            setDragIndex(null);
            setOverIndex(null);
          },
          onDragEnd: () => {
            setDragIndex(null);
            setOverIndex(null);
          },
          className: cx(dragIndex === index && 'opacity-50', overIndex === index && dragIndex !== null && dragIndex !== index && 'ring-2 ring-emerald-500/60'),
        }
      : { className: '' };
  return { itemProps, dragging: dragIndex !== null };
}
