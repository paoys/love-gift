"use client";
import { useCallback, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Image as ImageIcon, Loader2, RotateCcw, X } from "lucide-react";
import { cropToBlob, downscaleToBlob, type CropPixels } from "@/lib/photo";

const ASPECTS = [
  { id: "square", label: "Square", value: 1 },
  { id: "portrait", label: "Portrait", value: 4 / 5 },
  { id: "landscape", label: "Landscape", value: 3 / 2 },
] as const;

type Props = {
  file: File;
  src: string;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
  onError: (message: string) => void;
};

export default function CropDialog({ file, src, onCancel, onDone, onError }: Props) {
  const [aspect, setAspect] = useState<number>(1);
  const [zoom, setZoom] = useState(1);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [area, setArea] = useState<CropPixels | null>(null);
  const [working, setWorking] = useState(false);

  const onCropComplete = useCallback((_cropped: Area, pixels: Area) => {
    setArea({ x: pixels.x, y: pixels.y, width: pixels.width, height: pixels.height });
  }, []);

  async function confirmCrop() {
    if (!area || working) return;
    setWorking(true);
    try {
      const blob = await cropToBlob(src, area);
      onDone(blob);
    } catch (error) {
      onError(error instanceof Error ? error.message : "That photo couldn’t be prepared.");
      onCancel();
    } finally {
      setWorking(false);
    }
  }

  async function useOriginal() {
    if (working) return;
    setWorking(true);
    try {
      const blob = await downscaleToBlob(file);
      onDone(blob);
    } catch (error) {
      onError(error instanceof Error ? error.message : "That photo couldn’t be prepared.");
      onCancel();
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="s-crop-backdrop" role="presentation">
      <div className="s-crop-dialog" role="dialog" aria-modal="true" aria-label="Crop photo">
        <div className="s-modal-head">
          <div>
            <h2 className="s-modal-title">Crop your photo</h2>
            <p className="s-modal-sub">Drag to reposition and slide to zoom. It’s resized for the web automatically.</p>
          </div>
          <button type="button" className="s-iconbtn" onClick={onCancel} disabled={working} aria-label="Cancel crop">
            <X size={18} />
          </button>
        </div>
        <div className="s-crop-stage">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            showGrid={false}
            objectFit="contain"
          />
        </div>
        <div className="s-crop-controls">
          <div className="s-seg" role="group" aria-label="Crop shape">
            {ASPECTS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`s-seg-btn${aspect === option.value ? " is-active" : ""}`}
                aria-pressed={aspect === option.value}
                onClick={() => {
                  setAspect(option.value);
                  setZoom(1);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
          <input
            className="s-range"
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            aria-label="Zoom"
          />
          <button
            type="button"
            className="s-btn s-btn-ghost s-btn-sm"
            onClick={() => {
              setZoom(1);
              setCrop({ x: 0, y: 0 });
            }}
          >
            <RotateCcw size={14} aria-hidden /> Reset
          </button>
        </div>
        <div className="s-crop-foot">
          <button type="button" className="s-btn s-btn-ghost" onClick={onCancel} disabled={working}>
            Cancel
          </button>
          <button type="button" className="s-btn s-btn-outline" onClick={useOriginal} disabled={working}>
            {working ? <Loader2 size={15} className="s-spin" aria-hidden /> : <ImageIcon size={15} aria-hidden />} Use original
          </button>
          <button type="button" className="s-btn s-btn-primary" onClick={confirmCrop} disabled={working || !area}>
            {working && <Loader2 size={15} className="s-spin" aria-hidden />} Add photo
          </button>
        </div>
      </div>
    </div>
  );
}
