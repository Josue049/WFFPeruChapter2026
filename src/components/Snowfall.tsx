import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number; alpha: number };

/**
 * Nieve cayendo sobre toda la página (modo Navidad).
 * Es un canvas fijo con pointer-events: none: no tapa ni bloquea ningún toque o clic.
 * Se detiene si el usuario prefiere menos movimiento o si la pestaña no está visible.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    const flakes: Flake[] = [];
    let frame = 0;
    let last = 0;

    const makeFlake = (anywhere: boolean): Flake => {
      const r = 1.2 + Math.random() * 2.8;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -r * 2,
        r,
        speed: 25 + r * 14 + Math.random() * 20, // px por segundo: las grandes caen más rápido
        drift: 8 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.55 + Math.random() * 0.4,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Menos copos en celular para cuidar la batería.
      const count = Math.round(Math.min(width < 576 ? 45 : width < 992 ? 70 : 110, (width * height) / 9000));
      while (flakes.length < count) flakes.push(makeFlake(true));
      flakes.length = count;
    };

    const draw = (time: number) => {
      const dt = Math.min((time - (last || time)) / 1000, 0.05);
      last = time;
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.phase += dt * 0.9;
        f.x += Math.sin(f.phase) * f.drift * dt;
        if (f.y - f.r > height) Object.assign(f, makeFlake(false));
        if (f.x < -10) f.x = width + 10;
        else if (f.x > width + 10) f.x = -10;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        // Blanco con un halo gris azulado muy tenue para que también se vea sobre fondos claros.
        ctx.shadowColor = "rgba(90, 120, 160, 0.55)";
        ctx.shadowBlur = 3;
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) {
        last = 0;
        frame = requestAnimationFrame(draw);
      }
    };

    resize();
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, zIndex: 1200, pointerEvents: "none" }}
    />
  );
}
