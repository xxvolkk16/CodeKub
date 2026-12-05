'use client';

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Lesson } from '@/lib/content/schema';
import { cn } from '@/lib/utils';

export interface BlocksChallengeProps {
  lesson: Lesson;
  order: string[];
  onOrderChange: (nextOrder: string[]) => void;
}

interface SortableBlockRowProps {
  id: string;
  code: string;
  label?: string;
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

function SortableBlockRow({
  id,
  code,
  label,
  index,
  total,
  onMoveUp,
  onMoveDown,
}: SortableBlockRowProps) {
  const t = useTranslations('lesson.blocks');
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      data-testid={`block-item-${id}`}
      className={cn(
        'flex items-center justify-between gap-2 rounded-[var(--radius-button)] border-2 border-border bg-background px-3 py-2.5 shadow-xs',
        isDragging && 'z-20 border-primary bg-primary-soft shadow-md',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={t('dragHandle', { code })}
          className="inline-flex min-h-[44px] min-w-[44px] cursor-grab items-center justify-center rounded-[10px] text-muted-foreground hover:bg-surface-muted hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <code className="block truncate rounded bg-[#1E1B2E] px-2.5 py-1 font-mono text-sm font-semibold text-[#7DF0D4]">
            {code}
          </code>
          {label && <span className="mt-1 block text-xs text-muted-foreground">{label}</span>}
        </div>
      </div>

      {/* Keyboard & accessible click fallback required by WCAG 2.2 AA (NX-12) */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0}
          aria-label={t('moveUp', { code })}
          className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-border bg-surface text-foreground transition-colors hover:bg-primary-soft hover:text-primary-ink disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === total - 1}
          aria-label={t('moveDown', { code })}
          className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-border bg-surface text-foreground transition-colors hover:bg-primary-soft hover:text-primary-ink disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export function BlocksChallenge({ lesson, order, onOrderChange }: BlocksChallengeProps) {
  const t = useTranslations('lesson.blocks');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const blocks = lesson.blocks;
  if (!blocks) return null;

  const itemMap = new Map(blocks.items.map((item) => [item.id, item]));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = order.indexOf(String(active.id));
    const newIndex = order.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;
    onOrderChange(arrayMove(order, oldIndex, newIndex));
  };

  const moveBlock = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= order.length) return;
    onOrderChange(arrayMove(order, fromIndex, toIndex));
  };

  return (
    <div className="space-y-4 rounded-[var(--radius-card)] border-2 border-border bg-surface p-5 shadow-sm">
      <p className="text-sm font-semibold text-muted-foreground">{t('instruction')}</p>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ol className="space-y-2.5">
            {order.map((blockId, index) => {
              const item = itemMap.get(blockId);
              if (!item) return null;
              return (
                <SortableBlockRow
                  key={item.id}
                  id={item.id}
                  code={item.code}
                  label={item.label}
                  index={index}
                  total={order.length}
                  onMoveUp={() => moveBlock(index, index - 1)}
                  onMoveDown={() => moveBlock(index, index + 1)}
                />
              );
            })}
          </ol>
        </SortableContext>
      </DndContext>
    </div>
  );
}
