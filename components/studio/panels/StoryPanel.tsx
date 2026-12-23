"use client";
import { useState, type CSSProperties } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  CalendarHeart,
  ChevronDown,
  GripVertical,
  Heart,
  Mail,
  Music,
  Plus,
  Sparkles,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import type { GiftConfig, SectionData, SectionType } from "@/lib/config";
import { SECTION_META, SECTION_TYPES, createSection, sectionTitle } from "@/lib/sections";
import { reorderSections } from "@/lib/editor";
import SectionEditor from "../SectionEditors";

type Update = (mutate: (draft: GiftConfig) => void) => void;
type Toast = (text: string, tone?: "ok" | "error") => void;

const ICONS: Record<SectionType, LucideIcon> = {
  hero: Sparkles,
  letter: Mail,
  songs: Music,
  countdown: CalendarHeart,
  finale: Heart,
};

type CardProps = {
  section: SectionData;
  index: number;
  total: number;
  expanded: boolean;
  removing: boolean;
  canRemove: boolean;
  onToggle: (id: string) => void;
  onMove: (id: string, delta: -1 | 1) => void;
  onRequestRemove: (id: string) => void;
  onCancelRemove: () => void;
  onConfirmRemove: (id: string) => void;
  update: Update;
  userId: string;
  toast: Toast;
};

function SectionCard({
  section,
  index,
  total,
  expanded,
  removing,
  canRemove,
  onToggle,
  onMove,
  onRequestRemove,
  onCancelRemove,
  onConfirmRemove,
  update,
  userId,
  toast,
}: CardProps) {
  const meta = SECTION_META[section.type];
  const Icon = ICONS[section.type];
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style = { transform: CSS.Transform.toString(transform), transition } as CSSProperties;
  return (
    <li
      ref={setNodeRef}
      style={style}
      id={`section-card-${section.id}`}
      className={`s-section-card${expanded ? " is-open" : ""}${isDragging ? " is-dragging" : ""}`}
    >
      <div className="s-section-head">
        <button
          type="button"
          className="s-drag-handle"
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder the ${meta.label} section`}
        >
          <GripVertical size={16} aria-hidden />
        </button>
        <button type="button" className="s-section-toggle" onClick={() => onToggle(section.id)} aria-expanded={expanded}>
          <span className="s-section-icon" aria-hidden>
            <Icon size={17} />
          </span>
          <span className="s-section-titles">
            <span className="s-section-title">{sectionTitle(section)}</span>
            <span className="s-section-kind">{meta.label}</span>
          </span>
        </button>
        <div className="s-section-actions">
          <button type="button" className="s-iconbtn" onClick={() => onMove(section.id, -1)} disabled={index === 0} aria-label={`Move ${meta.label} section up`}>
            <ArrowUp size={16} aria-hidden />
          </button>
          <button
            type="button"
            className="s-iconbtn"
            onClick={() => onMove(section.id, 1)}
            disabled={index === total - 1}
            aria-label={`Move ${meta.label} section down`}
          >
            <ArrowDown size={16} aria-hidden />
          </button>
          <button
            type="button"
            className="s-iconbtn s-iconbtn--danger"
            onClick={() => onRequestRemove(section.id)}
            disabled={!canRemove}
            title={canRemove ? "Remove section" : "Keep at least one section"}
            aria-label={`Remove ${meta.label} section`}
          >
            <Trash2 size={16} aria-hidden />
          </button>
          <button
            type="button"
            className={`s-iconbtn s-section-chevron${expanded ? " is-open" : ""}`}
            onClick={() => onToggle(section.id)}
            aria-label={expanded ? `Collapse ${meta.label} section` : `Expand ${meta.label} section`}
            aria-expanded={expanded}
          >
            <ChevronDown size={17} aria-hidden />
          </button>
        </div>
      </div>

      {removing && (
        <div className="s-remove-confirm s-remove-confirm--section" role="group" aria-label="Confirm removing section">
          <span>Remove this {meta.label.toLowerCase()} section? This can’t be undone.</span>
          <button type="button" className="s-btn s-btn-danger s-btn-sm" onClick={() => onConfirmRemove(section.id)}>
            Remove
          </button>
          <button type="button" className="s-btn s-btn-ghost s-btn-sm" onClick={onCancelRemove}>
            Cancel
          </button>
        </div>
      )}

      {expanded && (
        <div className="s-section-body">
          <SectionEditor section={section} update={update} userId={userId} toast={toast} />
        </div>
      )}
    </li>
  );
}

export default function StoryPanel({
  config,
  update,
  userId,
  toast,
}: {
  config: GiftConfig;
  update: Update;
  userId: string;
  toast: Toast;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(config.sections[0]?.id ?? null);
  const [addOpen, setAddOpen] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const toggle = (id: string) => {
    setRemoveId(null);
    setExpandedId((current) => (current === id ? null : id));
  };

  const move = (id: string, delta: -1 | 1) => {
    update((draft) => {
      const from = draft.sections.findIndex((section) => section.id === id);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= draft.sections.length) return;
      const target = draft.sections[to];
      draft.sections = reorderSections(draft, id, target.id).sections;
    });
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    update((draft) => {
      draft.sections = reorderSections(draft, String(active.id), String(over.id)).sections;
    });
  };

  const confirmRemove = (id: string) => {
    update((draft) => {
      if (draft.sections.length <= 1) return;
      draft.sections = draft.sections.filter((section) => section.id !== id);
    });
    if (expandedId === id) setExpandedId(null);
    setRemoveId(null);
  };

  const add = (type: SectionType) => {
    const section = createSection(type);
    update((draft) => {
      draft.sections = [...draft.sections, section];
    });
    setAddOpen(false);
    setExpandedId(section.id);
    setRemoveId(null);
    requestAnimationFrame(() => {
      document.getElementById(`section-card-${section.id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const ids = config.sections.map((section) => section.id);

  return (
    <div className="s-panel">
      <div className="s-panel-head">
        <div>
          <p className="s-eyebrow">Step 3 of 4</p>
          <h1 className="s-panel-title">Story</h1>
          <p className="s-panel-sub">
            {config.sections.length} section{config.sections.length === 1 ? "" : "s"} — tap one to edit, drag the handle to reorder.
          </p>
        </div>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ul className="s-section-list">
            {config.sections.map((section, index) => (
              <SectionCard
                key={section.id}
                section={section}
                index={index}
                total={config.sections.length}
                expanded={expandedId === section.id}
                removing={removeId === section.id}
                canRemove={config.sections.length > 1}
                onToggle={toggle}
                onMove={move}
                onRequestRemove={(id) => setRemoveId(id)}
                onCancelRemove={() => setRemoveId(null)}
                onConfirmRemove={confirmRemove}
                update={update}
                userId={userId}
                toast={toast}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <div className="s-add-wrap">
        <button type="button" className="s-btn s-btn-outline s-add-btn" onClick={() => setAddOpen((value) => !value)} aria-expanded={addOpen}>
          <Plus size={16} aria-hidden /> Add section
        </button>
        {addOpen && (
          <div className="s-add-grid" role="group" aria-label="Add a section">
            {SECTION_TYPES.map((type) => {
              const meta = SECTION_META[type];
              const Icon = ICONS[type];
              return (
                <button key={type} type="button" className="s-add-card" onClick={() => add(type)}>
                  <span className="s-add-icon" aria-hidden>
                    <Icon size={17} />
                  </span>
                  <span className="s-add-text">
                    <strong>{meta.label}</strong>
                    <small>{meta.description}</small>
                  </span>
                  <Plus size={15} aria-hidden className="s-add-plus" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
