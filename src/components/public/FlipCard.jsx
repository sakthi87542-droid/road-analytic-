import React from 'react';
import { motion } from 'framer-motion';
import { Building2, MapPin, RotateCw } from 'lucide-react';

export default function FlipCard({
  isFlipped,
  onToggle,
  frontTitle,
  backContent,
  accent = 'teal',
}) {
  const frontAccent =
    accent === 'teal'
      ? 'border-[#263D34] hover:border-[#00C99A]/80 bg-[#101C18]'
      : 'border-[#263D34] hover:border-[#A6FFE0]/70 bg-[#101C18]';
  const backBg =
    accent === 'teal'
      ? 'bg-gradient-to-br from-[#0B1713] via-[#101C18] to-[#08241C] text-[#F5F7F6] border-[#00C99A]/50'
      : 'bg-gradient-to-br from-[#0B1713] via-[#101C18] to-[#0A2019] text-[#F5F7F6] border-[#A6FFE0]/45';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.25 }}
      className="flip-card-perspective h-[255px] w-full"
    >
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isFlipped}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className={`flip-card-inner cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C99A] rounded-2xl ${
          isFlipped ? 'is-flipped' : ''
        }`}
      >
        {/* FRONT FACE */}
        <div
          className={`flip-card-face rounded-2xl border p-5 shadow-lg hover:shadow-[0_0_28px_-10px_rgba(0,201,154,0.38)] transition-all flex flex-col justify-between ${frontAccent}`}
        >
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-xl bg-[#0B1713] border border-[#263D34] flex items-center justify-center">
              {accent === 'teal' ? (
                <Building2 className="w-4 h-4 text-[#00C99A]" />
              ) : (
                <MapPin className="w-4 h-4 text-[#A6FFE0]" />
              )}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#A5B5AE]">
              <RotateCw className="w-3 h-3 text-[#00C99A]" />
              Tap to flip
            </span>
          </div>

          <div className="my-auto text-center px-1">
            <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#F5F7F6] leading-snug">
              {frontTitle}
            </h3>
          </div>

          <div className="pt-2.5 border-t border-[#263D34] flex items-center justify-center text-[11px] font-semibold">
            <span className={accent === 'teal' ? 'text-[#00C99A]' : 'text-[#A6FFE0]'}>
              {accent === 'teal' ? 'View Station Details' : 'View Basic Summary'} &rarr;
            </span>
          </div>
        </div>

        {/* BACK FACE (180° rotated) */}
        <div
          className={`flip-card-face flip-card-back rounded-2xl border p-4 shadow-[0_0_32px_-12px_rgba(0,201,154,0.4)] flex flex-col justify-between overflow-hidden ${backBg}`}
        >
          {backContent}
        </div>
      </div>
    </motion.div>
  );
}
