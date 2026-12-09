import { useEffect, useRef, useState } from 'react';
import {
  CropIcon,
  RefreshIcon,
  RotateClockwiseIcon,
  Tick02Icon,
  ZoomInIcon,
  ZoomOutIcon,
} from '@hugeicons/core-free-icons';
import { Button, CenteredModal } from '../../../components/ui';
import { AlertBox } from '../../../components/shared/AlertBox';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const VIEWPORT_PX = 288;
const EXPORT_PX = 512;

function clampOffset(offset, imgMeta, zoom, rotationDeg) {
  if (!imgMeta?.w || !imgMeta?.h) return { x: 0, y: 0 };
  const rot = ((rotationDeg % 360) + 360) % 360;
  const swapped = rot === 90 || rot === 270;
  const rotW = swapped ? imgMeta.h : imgMeta.w;
  const rotH = swapped ? imgMeta.w : imgMeta.h;
  const baseScale = VIEWPORT_PX / Math.min(rotW, rotH);
  const dispW = rotW * baseScale * zoom;
  const dispH = rotH * baseScale * zoom;
  const maxX = Math.max(0, (dispW - VIEWPORT_PX) / 2);
  const maxY = Math.max(0, (dispH - VIEWPORT_PX) / 2);
  return {
    x: Math.max(-maxX, Math.min(maxX, offset.x)),
    y: Math.max(-maxY, Math.min(maxY, offset.y)),
  };
}

function drawCroppedAvatar(canvas, img, outputSize, zoom, offset, rotationDeg) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !img || !img.naturalWidth) return;

  canvas.width = outputSize;
  canvas.height = outputSize;
  ctx.clearRect(0, 0, outputSize, outputSize);

  const rot = ((rotationDeg % 360) + 360) % 360;
  const swapped = rot === 90 || rot === 270;
  const rotW = swapped ? img.naturalHeight : img.naturalWidth;
  const rotH = swapped ? img.naturalWidth : img.naturalHeight;

  const baseScale = outputSize / Math.min(rotW, rotH);
  const totalScale = baseScale * zoom;
  const ratio = outputSize / VIEWPORT_PX;

  ctx.save();
  ctx.translate(outputSize / 2 + offset.x * ratio, outputSize / 2 + offset.y * ratio);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(
    img,
    (-img.naturalWidth * totalScale) / 2,
    (-img.naturalHeight * totalScale) / 2,
    img.naturalWidth * totalScale,
    img.naturalHeight * totalScale
  );
  ctx.restore();
}

/**
 * Interactive Circular Avatar Cropper Modal (Canvas-based: Pan, Zoom, Rotate, Live Preview)
 */
export default function AvatarCropModal({
  open = false,
  imageSrc = '',
  onClose,
  onConfirm,
  saving = false,
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [imgMeta, setImgMeta] = useState({ src: '', w: 0, h: 0, error: null });

  const imgRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const thumbCanvasRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    if (!open || !imageSrc) return undefined;
    let cancelled = false;
    const img = new Image();
    if (/^https?:/i.test(imageSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setImgMeta({ src: imageSrc, w: img.naturalWidth, h: img.naturalHeight, error: null });
    };
    img.onerror = () => {
      if (cancelled) return;
      imgRef.current = null;
      setImgMeta({
        src: imageSrc,
        w: 0,
        h: 0,
        error: 'Could not load image for cropping. Please upload a local file instead.',
      });
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [open, imageSrc]);

  const isReady = Boolean(open && imgMeta.src === imageSrc && imgMeta.w > 0 && !imgMeta.error);

  useEffect(() => {
    if (!isReady || !imgRef.current) return;
    drawCroppedAvatar(previewCanvasRef.current, imgRef.current, VIEWPORT_PX, zoom, offset, rotation);
    drawCroppedAvatar(thumbCanvasRef.current, imgRef.current, 96, zoom, offset, rotation);
  }, [isReady, zoom, offset, rotation]);

  const handlePointerDown = (e) => {
    if (!isReady || saving) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current || !isReady) return;
    const next = {
      x: dragRef.current.originX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (e.clientY - dragRef.current.startY),
    };
    setOffset(clampOffset(next, imgMeta, zoom, rotation));
  };

  const handlePointerUp = (e) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const updateZoom = (nextZoom) => {
    const clamped = Math.max(1, Math.min(3, Number(nextZoom) || 1));
    setZoom(clamped);
    setOffset((prev) => clampOffset(prev, imgMeta, clamped, rotation));
  };

  const handleRotate = () => {
    const nextRot = (rotation + 90) % 360;
    setRotation(nextRot);
    setOffset((prev) => clampOffset(prev, imgMeta, zoom, nextRot));
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleApplyCrop = () => {
    if (!isReady || !imgRef.current || saving) return;
    const outCanvas = document.createElement('canvas');
    drawCroppedAvatar(outCanvas, imgRef.current, EXPORT_PX, zoom, offset, rotation);
    try {
      outCanvas.toBlob(
        (blob) => {
          if (!blob) {
            setImgMeta((prev) => ({
              ...prev,
              error: 'Unable to export cropped image. Please upload a fresh image file.',
            }));
            return;
          }
          const file = new File([blob], `profile-${Date.now()}.jpg`, { type: 'image/jpeg' });
          onConfirm?.(file);
        },
        'image/jpeg',
        0.92
      );
    } catch {
      setImgMeta((prev) => ({
        ...prev,
        error: 'Browser blocked cropping remote image (CORS). Please choose an image from your device.',
      }));
    }
  };

  return (
    <CenteredModal
      open={open}
      onClose={saving ? undefined : onClose}
      title="Crop Profile Picture"
      subtitle="Drag to reposition, zoom to frame, or rotate before saving"
      icon={CropIcon}
      maxWidth="max-w-lg"
      footer={
        <>
          <Button type="button" variant="stroke" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            icon={Tick02Icon}
            loading={saving}
            disabled={!isReady || saving}
            onClick={handleApplyCrop}
          >
            {saving ? 'Uploading...' : 'Save Photo'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {imgMeta.error && (
          <AlertBox variant="danger" title="Crop Unavailable" description={imgMeta.error} />
        )}

        {/* Interactive Circular Crop Viewport */}
        <div className="flex flex-col items-center gap-3">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={(e) => {
              e.preventDefault();
              updateZoom(zoom + (e.deltaY < 0 ? 0.1 : -0.1));
            }}
            className="relative size-72 max-w-full aspect-square rounded-3xl overflow-hidden bg-b-depth2 border border-s-stroke2 select-none touch-none cursor-grab active:cursor-grabbing"
          >
            <canvas ref={previewCanvasRef} className="size-full block" />
            {/* Circular Focus Mask Overlay */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at center, transparent 48%, rgba(8, 12, 20, 0.56) 48.5%)',
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-2 rounded-full border-2 border-white/75"
              aria-hidden="true"
            />
          </div>

          <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-b-surface1 border border-s-subtle">
            <canvas ref={thumbCanvasRef} className="size-10 rounded-full border border-s-stroke2 shrink-0" />
            <div className="text-left">
              <p className="text-caption font-semibold text-t-primary">Header Avatar Preview</p>
              <p className="text-[11px] text-t-tertiary">Saved as 512×512 square portrait</p>
            </div>
          </div>
        </div>

        {/* Zoom & Rotate Controls */}
        <div className="space-y-3 p-3.5 rounded-3xl bg-b-surface1 border border-s-subtle">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => updateZoom(zoom - 0.15)}
              disabled={!isReady || zoom <= 1}
              aria-label="Zoom out"
              className="flex items-center justify-center size-9 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary disabled:opacity-40 cursor-pointer shrink-0"
            >
              <HugeIcon icon={ZoomOutIcon} size={16} />
            </button>

            <input
              type="range"
              min="1"
              max="3"
              step="0.02"
              value={zoom}
              onChange={(e) => updateZoom(parseFloat(e.target.value))}
              disabled={!isReady}
              aria-label="Zoom level"
              className="w-full accent-[var(--primary-01)] cursor-pointer"
            />

            <button
              type="button"
              onClick={() => updateZoom(zoom + 0.15)}
              disabled={!isReady || zoom >= 3}
              aria-label="Zoom in"
              className="flex items-center justify-center size-9 rounded-full bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary disabled:opacity-40 cursor-pointer shrink-0"
            >
              <HugeIcon icon={ZoomInIcon} size={16} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-caption font-mono text-t-secondary tabular-nums">
              {Math.round(zoom * 100)}% zoom • {rotation}°
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="stroke"
                size="xs"
                icon={RotateClockwiseIcon}
                disabled={!isReady}
                onClick={handleRotate}
              >
                Rotate 90°
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                icon={RefreshIcon}
                disabled={!isReady}
                onClick={handleReset}
              >
                Reset
              </Button>
            </div>
          </div>
        </div>
      </div>
    </CenteredModal>
  );
}
