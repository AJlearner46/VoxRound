"use client";
import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/utils";

/** Scroll-reveal: fade + 8px rise, 40ms stagger via `index`, 240ms, brand easing. */
export function Reveal({
  children,
  index = 0,
  className,
}: {
  children: React.ReactNode;
  index?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.24, ease: EASE, delay: index * 0.04 }}
    >
      {children}
    </motion.div>
  );
}
