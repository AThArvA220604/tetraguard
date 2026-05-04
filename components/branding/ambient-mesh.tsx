"use client";

import { motion } from "framer-motion";

/**
 * The single ambient effect in the platform — only on the public landing.
 * Soft conic gradient blobs that drift slowly. No particles, no canvas, GPU-cheap.
 */
export function AmbientMesh() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Gradient mesh — light + dark theme aware via opacity */}
      <motion.div
        className="absolute -top-1/4 -left-1/4 h-[800px] w-[800px] rounded-full blur-3xl opacity-20 dark:opacity-25"
        style={{ background: "radial-gradient(circle, rgb(var(--brand-500)) 0%, transparent 70%)" }}
        animate={{
          x: [0, 80, 0],
          y: [0, 40, 0],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-1/4 -right-1/4 h-[700px] w-[700px] rounded-full blur-3xl opacity-15 dark:opacity-20"
        style={{ background: "radial-gradient(circle, rgb(168 85 247) 0%, transparent 70%)" }}
        animate={{
          x: [0, -60, 0],
          y: [0, -40, 0],
        }}
        transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-1/3 right-1/4 h-[500px] w-[500px] rounded-full blur-3xl opacity-10 dark:opacity-15"
        style={{ background: "radial-gradient(circle, rgb(52 211 153) 0%, transparent 70%)" }}
        animate={{
          x: [0, 40, 0],
          y: [0, 60, 0],
        }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Subtle grid overlay — Linear/Vercel signature */}
      <div
        className="absolute inset-0 opacity-[0.015] dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(rgb(var(--fg-primary)) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--fg-primary)) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}
