import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, RotateCw, RotateCcw, Upload, Loader2, Move } from 'lucide-react';

const VIEWPORT_SIZE = 280;
const OUTPUT_SIZE = 512;

const AvatarCropModal = ({ isOpen, imageSrc, onClose, onConfirm, isUploading = false }) => {
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
    const [isDragging, setIsDragging] = useState(false);

    const imgRef = useRef(null);
    const dragStartRef = useRef({ x: 0, y: 0, startX: 0, startY: 0 });

    // Reset transform when a new image is opened
    useEffect(() => {
        if (isOpen && imageSrc) {
            setZoom(1);
            setRotation(0);
            setOffset({ x: 0, y: 0 });
            setImgSize({ width: 0, height: 0 });
        }
    }, [isOpen, imageSrc]);

    const handleImageLoad = (e) => {
        const { naturalWidth, naturalHeight } = e.currentTarget;
        setImgSize({ width: naturalWidth, height: naturalHeight });
    };

    // Base scale so the shorter side fills the square crop viewport
    const getBaseScale = useCallback(() => {
        if (!imgSize.width || !imgSize.height) return 1;
        const isRotated = rotation % 180 !== 0;
        const w = isRotated ? imgSize.height : imgSize.width;
        const h = isRotated ? imgSize.width : imgSize.height;
        return Math.max(VIEWPORT_SIZE / w, VIEWPORT_SIZE / h);
    }, [imgSize.width, imgSize.height, rotation]);

    const clampOffset = useCallback(
        (nextX, nextY, targetZoom = zoom) => {
            if (!imgSize.width || !imgSize.height) return { x: nextX, y: nextY };
            const isRotated = rotation % 180 !== 0;
            const w = isRotated ? imgSize.height : imgSize.width;
            const h = isRotated ? imgSize.width : imgSize.height;
            const totalScale = getBaseScale() * targetZoom;
            const maxX = Math.max(0, (w * totalScale - VIEWPORT_SIZE) / 2);
            const maxY = Math.max(0, (h * totalScale - VIEWPORT_SIZE) / 2);
            return {
                x: Math.min(maxX, Math.max(-maxX, nextX)),
                y: Math.min(maxY, Math.max(-maxY, nextY))
            };
        },
        [imgSize.width, imgSize.height, rotation, zoom, getBaseScale]
    );

    const handlePointerDown = (e) => {
        if (isUploading) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setIsDragging(true);
        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            startX: offset.x,
            startY: offset.y
        };
    };

    const handlePointerMove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        setOffset(clampOffset(dragStartRef.current.startX + dx, dragStartRef.current.startY + dy));
    };

    const handlePointerUp = (e) => {
        if (!isDragging) return;
        try {
            e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
            // ignore
        }
        setIsDragging(false);
    };

    const handleZoomChange = (nextZoom) => {
        const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom)));
        setZoom(clampedZoom);
        setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
    };

    const handleRotate = () => {
        setRotation((prev) => (prev + 90) % 360);
        setOffset({ x: 0, y: 0 });
    };

    const handleReset = () => {
        setZoom(1);
        setRotation(0);
        setOffset({ x: 0, y: 0 });
    };

    const handleCropAndUpload = () => {
        const img = imgRef.current;
        if (!img || !imgSize.width || !imgSize.height) return;

        const canvas = document.createElement('canvas');
        canvas.width = OUTPUT_SIZE;
        canvas.height = OUTPUT_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const totalScale = getBaseScale() * zoom;
        const outputRatio = OUTPUT_SIZE / VIEWPORT_SIZE;

        ctx.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
        ctx.save();
        ctx.translate(
            OUTPUT_SIZE / 2 + offset.x * outputRatio,
            OUTPUT_SIZE / 2 + offset.y * outputRatio
        );
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.scale(totalScale * outputRatio, totalScale * outputRatio);
        ctx.drawImage(img, -imgSize.width / 2, -imgSize.height / 2);
        ctx.restore();

        canvas.toBlob(
            (blob) => {
                if (blob) {
                    onConfirm(blob);
                } else {
                    canvas.toBlob((pngBlob) => {
                        if (pngBlob) onConfirm(pngBlob);
                    }, 'image/png');
                }
            },
            'image/webp',
            0.9
        );
    };

    const displayScale = getBaseScale() * zoom;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isUploading) onClose(); }}>
            <DialogContent className="max-w-md p-0 overflow-hidden rounded-3xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <DialogHeader className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                    <DialogTitle className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white">
                        Frame &amp; Trim Photo
                    </DialogTitle>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Drag to reposition and use the slider to zoom before uploading.
                    </p>
                </DialogHeader>

                <div className="p-6 space-y-5">
                    {/* Interactive Crop Frame */}
                    <div className="flex flex-col items-center">
                        <div
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            onPointerCancel={handlePointerUp}
                            style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
                            className={`relative overflow-hidden rounded-2xl bg-slate-950 border-2 border-slate-200 dark:border-slate-700 shadow-inner touch-none select-none ${
                                isDragging ? 'cursor-grabbing' : 'cursor-grab'
                            }`}
                        >
                            {imageSrc && (
                                <img
                                    ref={imgRef}
                                    src={imageSrc}
                                    alt="Crop preview"
                                    onLoad={handleImageLoad}
                                    draggable={false}
                                    style={{
                                        position: 'absolute',
                                        left: '50%',
                                        top: '50%',
                                        maxWidth: 'none',
                                        maxHeight: 'none',
                                        transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${displayScale})`,
                                        transformOrigin: 'center center'
                                    }}
                                />
                            )}

                            {/* Subtle Circular Avatar Framing Guide */}
                            <div
                                className="pointer-events-none absolute inset-0 rounded-full border border-white/50 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]"
                                aria-hidden="true"
                            />

                            <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/60 text-white/90 text-[10px] font-semibold flex items-center gap-1 backdrop-blur-xs">
                                <Move className="w-3 h-3" />
                                Drag to frame
                            </div>
                        </div>
                    </div>

                    {/* Zoom & Rotate Controls */}
                    <div className="space-y-3 bg-slate-50/80 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-200/70 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => handleZoomChange(zoom - 0.15)}
                                disabled={zoom <= 1 || isUploading}
                                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                                aria-label="Zoom out"
                            >
                                <ZoomOut className="w-4 h-4" />
                            </button>
                            <input
                                type="range"
                                min={1}
                                max={3}
                                step={0.05}
                                value={zoom}
                                disabled={isUploading}
                                onChange={(e) => handleZoomChange(e.target.value)}
                                className="flex-1 accent-blue-600 cursor-pointer"
                                aria-label="Zoom level"
                            />
                            <button
                                type="button"
                                onClick={() => handleZoomChange(zoom + 0.15)}
                                disabled={zoom >= 3 || isUploading}
                                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                                aria-label="Zoom in"
                            >
                                <ZoomIn className="w-4 h-4" />
                            </button>
                            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 w-10 text-right tabular-nums">
                                {zoom.toFixed(1)}x
                            </span>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isUploading}
                                onClick={handleRotate}
                                className="h-8 px-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                            >
                                <RotateCw className="w-3.5 h-3.5 mr-1.5" />
                                Rotate 90°
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isUploading}
                                onClick={handleReset}
                                className="h-8 px-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
                            >
                                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                                Reset
                            </Button>
                        </div>
                    </div>
                </div>

                <DialogFooter className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex-row justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isUploading}
                        onClick={onClose}
                        className="h-10 px-4 rounded-xl text-xs font-semibold"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        disabled={isUploading || !imgSize.width}
                        onClick={handleCropAndUpload}
                        className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
                    >
                        {isUploading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                Uploading...
                            </>
                        ) : (
                            <>
                                <Upload className="w-4 h-4 mr-2" />
                                Crop &amp; Upload
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default AvatarCropModal;
