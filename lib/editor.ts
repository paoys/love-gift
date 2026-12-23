import type { SectionData, SectionOf, SectionType } from "./config";

function indexOfSection(config: { sections: SectionData[] }, id: string): number {
  return config.sections.findIndex((section) => section.id === id);
}

/** Immutable insert; returns the new config. */
export function insertSection<T extends SectionData>(config: { sections: T[] }, section: T): { sections: T[] } {
  return { ...config, sections: [...config.sections, section] };
}

/** Immutable remove. The last remaining section is never removed. */
export function removeSection<T extends SectionData>(config: { sections: T[] }, id: string): { sections: T[] } {
  if (config.sections.length <= 1) return config;
  return { ...config, sections: config.sections.filter((section) => section.id !== id) };
}

export function reorderSections<T extends SectionData>(config: { sections: T[] }, activeId: string, overId: string): { sections: T[] } {
  const from = indexOfSection(config, activeId);
  const to = indexOfSection(config, overId);
  if (from < 0 || to < 0 || from === to) return config;
  const sections = [...config.sections];
  const [moved] = sections.splice(from, 1);
  sections.splice(to, 0, moved);
  return { ...config, sections };
}

export function moveSection<T extends SectionData>(config: { sections: T[] }, id: string, delta: -1 | 1): { sections: T[] } {
  const from = indexOfSection(config, id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= config.sections.length) return config;
  return reorderSections(config, id, config.sections[to].id);
}

/** Immutable deep update of one section; no-op if the id is gone or the type differs. */
export function updateSection<T extends SectionType>(
  config: { sections: SectionData[] },
  id: string,
  type: T,
  mutate: (section: SectionOf<T>) => void,
): { sections: SectionData[] } {
  const next = structuredClone(config);
  const section = next.sections.find((s) => s.id === id);
  if (!section || section.type !== type) return config;
  mutate(section as SectionOf<T>);
  return next;
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function movePhoto<T>(config: { sections: SectionData[] }, sectionId: string, from: number, to: number): { sections: SectionData[] } {
  return updateSection(config, sectionId, "hero", (hero) => {
    hero.photos = moveItem(hero.photos, from, to);
  });
}

export function setPhotoCaption(config: { sections: SectionData[] }, sectionId: string, index: number, caption: string): { sections: SectionData[] } {
  return updateSection(config, sectionId, "hero", (hero) => {
    if (hero.photos[index]) hero.photos[index].caption = caption.slice(0, 40);
  });
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
