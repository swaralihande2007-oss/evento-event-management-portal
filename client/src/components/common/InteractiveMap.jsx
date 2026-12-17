import { useState } from 'react';
import { Compass, Copy, ExternalLink, MapPin, Minus, Plus, RotateCcw } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export default function InteractiveMap({ venue, address, city, coordinates = { lat: 40.7421, lng: -74.0094 } }) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const toast = useToast();

  const lat = Number(coordinates?.lat ?? 40.7421).toFixed(4);
  const lng = Number(coordinates?.lng ?? -74.0094).toFixed(4);

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${venue}, ${address || ''} ${city}`
  )}`;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(`${venue}, ${address ? `${address}, ` : ''}${city}`);
      toast.success('Venue address copied.');
    } catch {
      toast.info(`${venue}, ${city}`);
    }
  };

  const handlePointerDown = (e) => {
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    setOffset({
      x: Math.max(-120, Math.min(120, e.clientX - dragStart.x)),
      y: Math.max(-90, Math.min(90, e.clientY - dragStart.y)),
    });
  };

  const handlePointerUp = () => setDragging(false);

  return (
    <div className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lavender-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lavender text-plum">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-plum">Venue Location</h3>
            <p className="text-xs text-plum-500">
              {lat}° N, {lng}° E · Drag to explore
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={handleCopyAddress} className="btn-secondary px-3 py-1.5 text-xs">
            <Copy className="h-3.5 w-3.5" />
            Copy
          </button>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary px-3 py-1.5 text-xs"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Directions
          </a>
        </div>
      </div>

      {/* Light Lavender Stylized Map */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative h-64 w-full select-none overflow-hidden bg-offwhite ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className="absolute inset-0 transition-transform duration-150 ease-out"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          }}
        >
          <svg viewBox="0 0 800 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
            <defs>
              <pattern id="light-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="rgba(185, 154, 239, 0.2)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            <rect width="800" height="400" fill="#F8F6FF" />
            <rect width="800" height="400" fill="url(#light-grid)" />

            <path
              d="M -40 310 Q 220 270, 430 330 T 860 280 L 860 420 L -40 420 Z"
              fill="#E9DFFF"
              opacity="0.7"
            />
            <path
              d="M 40 80 L 760 220 M 150 10 L 290 390 M 540 10 L 420 390 M 20 200 L 780 120"
              stroke="#D7C4FA"
              strokeWidth="2.5"
              fill="none"
            />
            <path
              d="M 320 0 L 470 400 M 0 155 L 800 245"
              stroke="#B99AEF"
              strokeWidth="4"
              fill="none"
              opacity="0.7"
            />

            <rect x="240" y="95" width="70" height="44" rx="8" fill="#FFFFFF" stroke="#E9DFFF" />
            <rect x="440" y="110" width="85" height="50" rx="8" fill="#FFFFFF" stroke="#E9DFFF" />
            <rect x="330" y="220" width="90" height="48" rx="8" fill="#FFFFFF" stroke="#E9DFFF" />
          </svg>

          <div className="pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2">
            <div className="relative flex flex-col items-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-plum text-white shadow-soft">
                <MapPin className="h-5 w-5" />
              </div>
              <div className="mt-2 whitespace-nowrap rounded-2xl border border-lavender-300 bg-white/95 px-3.5 py-1.5 text-center shadow-card">
                <p className="text-xs font-bold text-plum">{venue}</p>
                <p className="text-[11px] text-plum-500">{address ? `${address}, ${city}` : city}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in map"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-lavender-300 bg-white text-plum shadow-sm hover:bg-lavender"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out map"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-lavender-300 bg-white text-plum shadow-sm hover:bg-lavender"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            aria-label="Reset map view"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-lavender-300 bg-white text-plum shadow-sm hover:bg-lavender"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
