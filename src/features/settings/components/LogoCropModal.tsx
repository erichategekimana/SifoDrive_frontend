import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ZoomIn, ZoomOut, RotateCw, RefreshCw, X, Check, Crop } from 'lucide-react';

interface LogoCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  filename: string;
  companyName?: string;
  title?: string;
  aspectRatio?: number;
  onClose: () => void;
  onCropComplete: (croppedDataUrl: string) => Promise<void> | void;
  isRw?: boolean;
}

const CROP_SIZE = 240;

export const LogoCropModal: React.FC<LogoCropModalProps> = ({
  isOpen,
  imageSrc,
  title,
  aspectRatio = 1,
  onClose,
  onCropComplete,
  isRw = false,
}) => {
  const cropWidth = aspectRatio > 1 ? 384 : CROP_SIZE;
  const cropHeight = aspectRatio > 1 ? Math.round(384 / aspectRatio) : CROP_SIZE;
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  // Reset positioning when modal opens with a new image
  useEffect(() => {
    if (isOpen && imageSrc) {
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setIsDragging(false);
    }
  }, [isOpen, imageSrc]);

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch drag handlers for mobile / tablet admin
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    setIsDragging(true);
    setDragStart({ x: touch.clientX - offset.x, y: touch.clientY - offset.y });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setOffset({
      x: touch.clientX - dragStart.x,
      y: touch.clientY - dragStart.y,
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Perform crop calculation on an HTML5 canvas
  const handleSaveCrop = async () => {
    if (!imageRef.current) return;
    try {
      setIsProcessing(true);
      const img = imageRef.current;

      // Export resolution (2x for ultra-sharp high-DPI displays)
      const scaleFactor = aspectRatio > 1 ? 3 : 2;
      const exportWidth = cropWidth * scaleFactor;
      const exportHeight = cropHeight * scaleFactor;

      const canvas = document.createElement('canvas');
      canvas.width = exportWidth;
      canvas.height = exportHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get canvas context');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Always transparent background
      ctx.clearRect(0, 0, exportWidth, exportHeight);

      // Translate canvas context to the center of the export box
      ctx.save();
      ctx.translate(exportWidth / 2, exportHeight / 2);

      // Apply offset (scaled for export resolution)
      ctx.translate(offset.x * scaleFactor, offset.y * scaleFactor);

      // Apply rotation
      if (rotation !== 0) {
        ctx.rotate((rotation * Math.PI) / 180);
      }

      // Apply zoom
      ctx.scale(zoom, zoom);

      // The displayed image dimensions in the container
      const displayedWidth = img.width;
      const displayedHeight = img.height;

      // Draw the image centered
      ctx.drawImage(
        img,
        (-displayedWidth * scaleFactor) / 2,
        (-displayedHeight * scaleFactor) / 2,
        displayedWidth * scaleFactor,
        displayedHeight * scaleFactor
      );

      ctx.restore();

      const croppedDataUrl = canvas.toDataURL('image/png', 0.95);
      await onCropComplete(croppedDataUrl);
      onClose();
    } catch (err) {
      console.error('Failed to crop logo:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen || !imageSrc) return null;

  const modalNode = (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 999999,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        boxSizing: 'border-box',
        margin: 0,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '560px',
          margin: 'auto',
          backgroundColor: '#0f172a',
          borderRadius: '16px',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          color: '#ffffff',
          userSelect: 'none',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(2, 132, 199, 0.2)',
                color: '#38bdf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Crop size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#f8fafc' }}>
                {title || (isRw ? 'Gukata (Crop)' : 'Crop')}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* WhatsApp-Style Interactive Cropping Stage */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            position: 'relative',
            width: '100%',
            height: '340px',
            backgroundColor: '#020617',
            overflow: 'hidden',
            cursor: isDragging ? 'grabbing' : 'grab',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            touchAction: 'none',
          }}
        >
          {/* Checkerboard pattern for transparent areas */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0.15,
              backgroundImage:
                'linear-gradient(45deg, #334155 25%, transparent 25%), linear-gradient(-45deg, #334155 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #334155 75%), linear-gradient(-45deg, transparent 75%, #334155 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              pointerEvents: 'none',
            }}
          />

          {/* Movable & Scalable Source Image */}
          <img
            ref={imageRef}
            src={imageSrc}
            alt="Source Logo"
            draggable={false}
            style={{
              maxWidth: '90%',
              maxHeight: '90%',
              objectFit: 'contain',
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
              transformOrigin: 'center center',
              transition: isDragging ? 'none' : 'transform 0.1s ease-out',
              pointerEvents: 'none',
              filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))',
            }}
          />

          {/* WhatsApp-style Dark Vignette & Cutout Frame */}
          <div
            style={{
              position: 'absolute',
              width: `${cropWidth}px`,
              height: `${cropHeight}px`,
              boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.72)',
              border: '2px solid #38bdf8',
              borderRadius: '12px',
              pointerEvents: 'none',
              boxSizing: 'border-box',
            }}
          >
            {/* Rule of thirds grid lines */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gridTemplateRows: '1fr 1fr 1fr',
                opacity: 0.25,
              }}
            >
              <div style={{ borderRight: '1px dashed #ffffff', borderBottom: '1px dashed #ffffff' }} />
              <div style={{ borderRight: '1px dashed #ffffff', borderBottom: '1px dashed #ffffff' }} />
              <div style={{ borderBottom: '1px dashed #ffffff' }} />
              <div style={{ borderRight: '1px dashed #ffffff', borderBottom: '1px dashed #ffffff' }} />
              <div style={{ borderRight: '1px dashed #ffffff', borderBottom: '1px dashed #ffffff' }} />
              <div style={{ borderBottom: '1px dashed #ffffff' }} />
              <div style={{ borderRight: '1px dashed #ffffff' }} />
              <div style={{ borderRight: '1px dashed #ffffff' }} />
              <div />
            </div>

            {/* Corner Bracket Accents (WhatsApp style) */}
            <div style={{ position: 'absolute', top: -3, left: -3, width: 14, height: 14, borderTop: '3px solid #ffffff', borderLeft: '3px solid #ffffff' }} />
            <div style={{ position: 'absolute', top: -3, right: -3, width: 14, height: 14, borderTop: '3px solid #ffffff', borderRight: '3px solid #ffffff' }} />
            <div style={{ position: 'absolute', bottom: -3, left: -3, width: 14, height: 14, borderBottom: '3px solid #ffffff', borderLeft: '3px solid #ffffff' }} />
            <div style={{ position: 'absolute', bottom: -3, right: -3, width: 14, height: 14, borderBottom: '3px solid #ffffff', borderRight: '3px solid #ffffff' }} />
          </div>

          {/* Hint Overlay */}
          <div
            style={{
              position: 'absolute',
              bottom: '12px',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              fontSize: '0.68rem',
              color: '#94a3b8',
              pointerEvents: 'none',
              backdropFilter: 'blur(4px)',
            }}
          >
            {isRw
              ? 'Kurura ifoto ngo uyishyire mu kagati, ukoreshe igipimo kiri hasi'
              : 'Drag to position logo • Use zoom slider below to fit frame'}
          </div>
        </div>

        {/* Adjustments & Controls Bar */}
        <div
          style={{
            padding: '14px 20px',
            background: '#090d16',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {/* Zoom Slider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <ZoomOut size={16} color="#94a3b8" />
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              style={{
                flex: 1,
                accentColor: '#38bdf8',
                cursor: 'pointer',
              }}
            />
            <ZoomIn size={16} color="#94a3b8" />
            <span style={{ fontSize: '0.74rem', color: '#cbd5e1', minWidth: '40px', textAlign: 'right', fontWeight: 700 }}>
              {Math.round(zoom * 100)}%
            </span>
          </div>

          {/* Secondary Actions: Rotation & Reset */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setRotation((prev) => (prev + 90) % 360)}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#e2e8f0',
                fontSize: '0.72rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <RotateCw size={13} />
              <span>{isRw ? 'Kuzengurutsa' : 'Rotate 90°'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setRotation(0);
                setOffset({ x: 0, y: 0 });
              }}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#e2e8f0',
                fontSize: '0.72rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={13} />
              <span>{isRw ? 'Kongera' : 'Reset'}</span>
            </button>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '10px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#cbd5e1',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: isProcessing ? 'not-allowed' : 'pointer',
            }}
          >
            {isRw ? 'Kureka' : 'Cancel'}
          </button>

          <button
            type="button"
            onClick={handleSaveCrop}
            disabled={isProcessing}
            style={{
              padding: '8px 20px',
              borderRadius: '8px',
              background: '#0284c7',
              border: 'none',
              color: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 14px rgba(2, 132, 199, 0.4)',
              opacity: isProcessing ? 0.7 : 1,
            }}
          >
            <Check size={16} />
            <span>{isProcessing ? (isRw ? 'Birasabwa...' : 'Saving...') : (isRw ? 'Kubika Ikirango' : 'Save & Apply Logo')}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
