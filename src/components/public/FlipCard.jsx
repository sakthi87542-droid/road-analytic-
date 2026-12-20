import React from 'react';
import { motion } from 'framer-motion';
import { Building2, MapPin, RotateCw } from 'lucide-react';

export default function FlipCard({
  isFlipped,
  onToggle,
  frontTitle,
  backContent,
  accent = 'teal',
  index = 0,
}) {
  const frontAccent =
    accent === 'teal'
      ? 'border-teal-200/80 hover:border-[#0D9488] bg-white'
      : 'border-slate-200 hover:border-[#2563EB] bg-white';
  const backBg =
    accent === 'teal'
      ? 'bg-gradient-to-br from-[#071B36] to-[#0D5C54] text-white border-[#0D9488]'
      : 'bg-gradient-to-br from-[#071B36] to-[#123B70] text-white border-[#123B70]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.3) }}
      whileHover={{ y: -3 }}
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
        className={`flip-card-inner cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-2xl ${
          isFlipped ? 'is-flipped' : ''
        }`}
      >
        {/* FRONT FACE */}
        <div
          className={`flip-card-face rounded-2xl border p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between ${frontAccent}`}
        >
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-xl bg-[#F4F7FB] flex items-center justify-center text-[#123B70]">
              {accent === 'teal' ? (
                <Building2 className="w-4 h-4 text-[#0D9488]" />
              ) : (
                <MapPin className="w-4 h-4 text-[#2563EB]" />
              )}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              <RotateCw className="w-3 h-3" />
              Tap to flip
            </span>
          </div>

          <div className="my-auto text-center px-1">
            <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#071B36] leading-snug">
              {frontTitle}
            </h3>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-center text-[11px] font-semibold text-[#2563EB]">
            <span className={accent === 'teal' ? 'text-[#0D9488]' : 'text-[#2563EB]'}>
              {accent === 'teal' ? 'View Station Details' : 'View Basic Summary'} &rarr;
            </span>
          </div>
        </div>

        {/* BACK FACE (180° rotated) */}
        <div
          className={`flip-card-face flip-card-back rounded-2xl border p-4 shadow-md flex flex-col justify-between overflow-hidden ${backBg}`}
        >
          {backContent}
        </div>
      </div>
    </motion.div>
  );
}
