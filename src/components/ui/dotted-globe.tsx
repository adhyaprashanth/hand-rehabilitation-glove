import { useEffect, useRef } from "react";
import createGlobe from "cobe";

const REHAB_MARKERS = [
  { location: [12.9716, 77.5946], size: 0.08 }, // Bengaluru
  { location: [19.076, 72.8777], size: 0.06 },  // Mumbai
  { location: [22.5726, 88.3639], size: 0.05 }, // Kolkata
  { location: [35.6762, 139.6503], size: 0.06 }, // Tokyo
  { location: [31.2304, 121.4737], size: 0.07 }, // Shanghai
  { location: [1.3521, 103.8198], size: 0.05 }, // Singapore
  { location: [51.5074, -0.1278], size: 0.05 }, // London
  { location: [40.7128, -74.006], size: 0.06 }, // New York
];

export default function DottedGlobe({
  auto = true,
  reduced = false,
  onReady,
  onDragChange,
}: {
  auto?: boolean;
  reduced?: boolean;
  onReady?: (ready: boolean) => void;
  onDragChange?: (dragging: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerInteracting = useRef<{ x: number; y: number } | null>(null);
  const phiRef = useRef(4.15);
  const thetaRef = useRef(0.28);
  const autoRef = useRef(auto);
  const reducedRef = useRef(reduced);

  useEffect(() => {
    autoRef.current = auto;
  }, [auto]);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let width = canvas.offsetWidth || 680;
    const onResize = () => {
      if (canvas) {
        width = canvas.offsetWidth || 680;
      }
    };
    window.addEventListener("resize", onResize);

    const globe = createGlobe(canvas, {
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      width: width * 2,
      height: width * 2,
      phi: phiRef.current,
      theta: thetaRef.current,
      dark: 0,
      diffuse: 1.25,
      mapSamples: 16000,
      mapBrightness: 6,
      baseColor: [1, 1, 1],
      markerColor: [0.98, 0.38, 0.14],
      glowColor: [0.85, 0.9, 1],
      markers: REHAB_MARKERS,
      onRender: () => {},
    });

    onReady?.(true);

    let rafId = 0;
    const tick = () => {
      if (autoRef.current && !reducedRef.current && !pointerInteracting.current) {
        phiRef.current += 0.0045;
      }
      globe.update({
        phi: phiRef.current,
        theta: thetaRef.current,
        width: width * 2,
        height: width * 2,
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      globe.destroy();
    };
  }, [onReady]);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "visible",
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label="Interactive dotted 3D globe"
        style={{
          position: "absolute",
          right: "4%",
          bottom: "-24%",
          width: "clamp(520px, 54vw, 860px)",
          height: "clamp(520px, 54vw, 860px)",
          aspectRatio: "1 / 1",
          cursor: "grab",
          touchAction: "none",
        }}
        onPointerDown={(e) => {
          pointerInteracting.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.style.cursor = "grabbing";
          e.currentTarget.setPointerCapture(e.pointerId);
          onDragChange?.(true);
        }}
        onPointerMove={(e) => {
          if (!pointerInteracting.current) return;
          const dx = e.clientX - pointerInteracting.current.x;
          const dy = e.clientY - pointerInteracting.current.y;
          pointerInteracting.current = { x: e.clientX, y: e.clientY };
          phiRef.current += dx * 0.008;
          thetaRef.current = Math.max(-1.1, Math.min(1.1, thetaRef.current + dy * 0.006));
        }}
        onPointerUp={(e) => {
          pointerInteracting.current = null;
          e.currentTarget.style.cursor = "grab";
          onDragChange?.(false);
        }}
        onPointerCancel={(e) => {
          pointerInteracting.current = null;
          e.currentTarget.style.cursor = "grab";
          onDragChange?.(false);
        }}
      />
    </div>
  );
}
