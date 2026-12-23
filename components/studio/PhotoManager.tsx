"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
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
import { ArrowDown, ArrowUp, GripVertical, Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import type { GiftConfig, Photo } from "@/lib/config";
import { moveItem } from "@/lib/editor";
import { MAX_PHOTOS, MAX_UPLOAD_BYTES } from "@/lib/photo";
import { getDb } from "@/lib/supabase";
import CropDialog from "./CropDialog";

type Update = (mutate: (draft: GiftConfig) => void) => void;
type Toast = (text: string, tone?: "ok" | "error") => void;

type Props = {
  sectionId: string;
  photos: Photo[];
  userId: string;
  update: Update;
  toast: Toast;
};

type PhotoRowProps = {
  photo: Photo;
  index: number;
  total: number;
  busy: boolean;
  removing: boolean;
  onCaption: (index: number, value: string) => void;
  onMove: (from: number, to: number) => void;
  onRequestRemove: (index: number) => void;
  onCancelRemove: () => void;
  onConfirmRemove: (index: number) => void;
};

function PhotoRow({
  photo,
  index,
  total,
  busy,
  removing,
  onCaption,
  onMove,
  onRequestRemove,
  onCancelRemove,
  onConfirmRemove,
}: PhotoRowProps) {
  const id = photo.path ?? `photo-${index}`;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: busy });
  const style = { transform: CSS.Transform.toString(transform), transition } as CSSProperties;
  return (
    <li ref={setNodeRef} style={style} className={`s-photo-item${isDragging ? " is-dragging" : ""}`}>
      <button type="button" className="s-drag-handle" {...attributes} {...listeners} aria-label={`Drag to reorder photo ${index + 1}`} disabled={busy}>
        <GripVertical size={16} aria-hidden />
      </button>
      <div className="s-photo-thumb">
        {photo.src ? <img src={photo.src} alt="" /> : <ImageIcon size={20} aria-hidden />}
        {index === 0 && <span className="s-cover-badge">Cover</span>}
      </div>
      <div className="s-photo-body">
        <div className="s-photo-caption">
          <input
            className="s-input s-input-sm"
            value={photo.caption}
            maxLength={40}
            placeholder={`Caption for photo ${index + 1}…`}
            aria-label={`Caption for photo ${index + 1}`}
            onChange={(event) => onCaption(index, event.target.value)}
          />
          <span className="s-count">{photo.caption.length}/40</span>
        </div>
        {removing && (
          <div className="s-remove-confirm" role="group" aria-label="Confirm removing photo">
            <span>Remove this photo?</span>
            <button type="button" className="s-btn s-btn-danger s-btn-sm" onClick={() => onConfirmRemove(index)}>
              Remove
            </button>
            <button type="button" className="s-btn s-btn-ghost s-btn-sm" onClick={onCancelRemove}>
              Cancel
            </button>
          </div>
        )}
      </div>
      <div className="s-photo-actions">
        <button type="button" className="s-iconbtn" onClick={() => onMove(index, index - 1)} disabled={busy || index === 0} aria-label={`Move photo ${index + 1} up`}>
          <ArrowUp size={16} aria-hidden />
        </button>
        <button type="button" className="s-iconbtn" onClick={() => onMove(index, index + 1)} disabled={busy || index === total - 1} aria-label={`Move photo ${index + 1} down`}>
          <ArrowDown size={16} aria-hidden />
        </button>
        <button type="button" className="s-iconbtn s-iconbtn--danger" onClick={() => onRequestRemove(index)} disabled={busy} aria-label={`Remove photo ${index + 1}`}>
          <Trash2 size={16} aria-hidden />
        </button>
      </div>
    </li>
  );
}

export default function PhotoManager({ sectionId, photos, userId, update, toast }: Props) {
  const [queue, setQueue] = useState<File[]>([]);
  const [crop, setCrop] = useState<{ file: File; src: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [removeIndex, setRemoveIndex] = useState<number | null>(null);

  const photosRef = useRef(photos);
  photosRef.current = photos;
  const cropRef = useRef(crop);
  cropRef.current = crop;
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      if (cropRef.current) URL.revokeObjectURL(cropRef.current.src);
      cropRef.current = null;
    };
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Open the next queued photo in the crop dialog once the previous one is done.
  useEffect(() => {
    if (crop || uploading || !queue.length) return;
    const [nextFile, ...rest] = queue;
    if (photosRef.current.length >= MAX_PHOTOS) {
      setQueue(rest);
      return;
    }
    const src = URL.createObjectURL(nextFile);
    setQueue(rest);
    setCrop({ file: nextFile, src });
  }, [queue, crop, uploading]);

  function addFiles(files: File[]) {
    const remaining = MAX_PHOTOS - photosRef.current.length;
    if (remaining <= 0) {
      setNotice(`You can add up to ${MAX_PHOTOS} photos. Remove one to swap it out.`);
      return;
    }
    const accepted: File[] = [];
    let problem: string | null = null;
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        problem = `${file.name} isn’t an image, so it was skipped.`;
        continue;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        problem = `${file.name} is larger than 30 MB, so it was skipped.`;
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length > remaining) problem = `Only the first ${remaining} photo${remaining === 1 ? "" : "s"} were added — the limit is ${MAX_PHOTOS}.`;
    if (accepted.length) {
      setQueue((current) => [...current, ...accepted.slice(0, remaining)]);
      if (!problem) setNotice(null);
    }
    if (problem) setNotice(problem);
  }

  function closeCrop() {
    if (crop) URL.revokeObjectURL(crop.src);
    setCrop(null);
  }

  function setHero(mutate: (hero: Extract<GiftConfig["sections"][number], { type: "hero" }>) => void) {
    update((draft) => {
      const target = draft.sections.find((section) => section.id === sectionId);
      if (target?.type === "hero") mutate(target);
    });
  }

  async function uploadBlob(blob: Blob) {
    if (photosRef.current.length >= MAX_PHOTOS) return;
    setUploading(true);
    try {
      const db = getDb();
      const path = `${userId}/${crypto.randomUUID()}`;
      const { error } = await db.storage.from("photos").upload(path, blob, { contentType: blob.type || "image/webp" });
      if (error) throw error;
      const { data, error: signedError } = await db.storage.from("photos").createSignedUrl(path, 3600);
      if (signedError) throw signedError;
      if (!aliveRef.current) return;
      setHero((hero) => {
        if (hero.photos.length < MAX_PHOTOS) hero.photos.push({ path, src: data?.signedUrl ?? "", caption: "" });
      });
    } catch {
      if (aliveRef.current) toast("Upload failed. Try a smaller photo or check your connection.", "error");
    } finally {
      if (aliveRef.current) setUploading(false);
    }
  }

  async function handleCropDone(blob: Blob) {
    closeCrop();
    await uploadBlob(blob);
  }

  function handleCaption(index: number, value: string) {
    setHero((hero) => {
      if (hero.photos[index]) hero.photos[index].caption = value.slice(0, 40);
    });
  }

  function handleMove(from: number, to: number) {
    setRemoveIndex(null);
    setHero((hero) => {
      hero.photos = moveItem(hero.photos, from, to);
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const current = photosRef.current;
    const from = current.findIndex((photo, index) => (photo.path ?? `photo-${index}`) === active.id);
    const to = current.findIndex((photo, index) => (photo.path ?? `photo-${index}`) === over.id);
    if (from >= 0 && to >= 0) handleMove(from, to);
  }

  async function handleConfirmRemove(index: number) {
    const photo = photosRef.current[index];
    setRemoveIndex(null);
    setHero((hero) => {
      hero.photos.splice(index, 1);
    });
    if (photo?.path && photo.path.startsWith(`${userId}/`) && !photo.path.includes("..")) {
      try {
        await getDb().storage.from("photos").remove([photo.path]);
      } catch {
        /* best-effort cleanup; the photo is already gone from the gift */
      }
    }
  }

  const busy = uploading || Boolean(crop);
  const ids = photos.map((photo, index) => photo.path ?? `photo-${index}`);

  return (
    <div className="s-photos">
      <label
        className={`s-dropzone${dragOver ? " is-dragging" : ""}${photos.length >= MAX_PHOTOS ? " is-full" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          addFiles(Array.from(event.dataTransfer.files ?? []));
        }}
      >
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={busy || photos.length >= MAX_PHOTOS}
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.currentTarget.value = "";
          }}
        />
        <span className="s-dropzone-icon" aria-hidden>
          {uploading ? <Loader2 size={20} className="s-spin" /> : <Upload size={20} />}
        </span>
        <span className="s-dropzone-title">
          {uploading
            ? `Uploading photo${queue.length ? ` — ${queue.length} more queued` : "…"}`
            : photos.length >= MAX_PHOTOS
              ? "Photo limit reached"
              : "Drop photos here or tap to choose"}
        </span>
        <span className="s-dropzone-hint">
          {photos.length}/{MAX_PHOTOS} photos · JPG, PNG, WebP or HEIC · up to 30 MB each. You’ll crop each one before it’s added.
        </span>
      </label>

      {notice && (
        <p className="s-notice" role="status">
          {notice}
        </p>
      )}

      {photos.length > 0 && (
        <>
          <div className="s-photo-list-head">
            <span>Photos</span>
            <span className="s-help">Drag the handle or use the arrows. The first photo is the cover.</span>
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              <ul className="s-photo-list">
                {photos.map((photo, index) => (
                  <PhotoRow
                    key={ids[index]}
                    photo={photo}
                    index={index}
                    total={photos.length}
                    busy={busy}
                    removing={removeIndex === index}
                    onCaption={handleCaption}
                    onMove={handleMove}
                    onRequestRemove={(i) => setRemoveIndex(i)}
                    onCancelRemove={() => setRemoveIndex(null)}
                    onConfirmRemove={(i) => void handleConfirmRemove(i)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      )}

      {crop && (
        <CropDialog
          file={crop.file}
          src={crop.src}
          onCancel={closeCrop}
          onError={(message) => toast(message, "error")}
          onDone={(blob) => void handleCropDone(blob)}
        />
      )}
    </div>
  );
}
