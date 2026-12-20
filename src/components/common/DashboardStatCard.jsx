import React from 'react';
import { motion } from 'framer-motion';
import { TrendingDown, TrendingUp } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter';

/**
 * Reusable KPI statistic card with animated value counter and trend badge.
 */
export default function DashboardStatCard({
  title,
  value,
  desc,
  delta = null,
  icon: Icon,
  iconBg = 'bg-blue-50 text-[#2563EB]',
  range = '',
  index = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
      whileHover={{ y: -3 }}
      className="bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-lg hover:border-slate-300 transition-shadow"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">{title}</p>
        {Icon && (
          <div className={`p-2 rounded-xl shrink-0 ${iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <p className="mt-2 text-3xl font-display font-extrabold text-[#071B36]">
        <AnimatedCounter value={value} />
      </p>

      {desc && <p className="mt-1 text-xs text-[#64748B]">{desc}</p>}

      {(range || delta !== null) && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
          <span className="text-slate-400 truncate">{range}</span>
          {delta !== null && (
            <span
              className={`inline-flex items-center gap-0.5 font-semibold shrink-0 ${
                delta > 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'
              }`}
            >
              {delta > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {delta > 0 ? `+${delta}%` : `${delta}%`}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}
