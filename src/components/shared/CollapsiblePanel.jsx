/**
 * CollapsiblePanel - Wrapper for collapsible/expandable content sections
 *
 * Provides collapse/expand and focus (fullscreen) modes for any component.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  ChevronRight,
  Maximize2,
  Minimize2,
  X
} from 'lucide-react';

const CollapsiblePanel = ({
  title,
  icon: Icon,
  children,
  defaultExpanded = true,
  accentColor = 'indigo',
  onFocus,
  isFocused = false,
  className = ''
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const colorClasses = {
    indigo: 'text-indigo-400 border-indigo-500/30',
    emerald: 'text-emerald-400 border-emerald-500/30',
    amber: 'text-amber-400 border-amber-500/30',
    purple: 'text-purple-400 border-purple-500/30',
    cyan: 'text-cyan-400 border-cyan-500/30',
  };

  const accent = colorClasses[accentColor] || colorClasses.indigo;

  // If focused (fullscreen mode), render with special styling
  if (isFocused) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-zinc-950/95 backdrop-blur-sm overflow-auto"
      >
        <div className="min-h-full p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {Icon && <Icon className={`w-5 h-5 ${accent.split(' ')[0]}`} />}
              <h2 className="text-lg font-bold text-white">{title}</h2>
            </div>
            <button
              onClick={onFocus}
              className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white"
              title="Exit fullscreen"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="h-[calc(100vh-100px)] overflow-auto">
            {children}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className={`border border-zinc-800 rounded-xl overflow-hidden ${className}`}>
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 bg-zinc-900/50 cursor-pointer select-none"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-zinc-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-zinc-500" />
          )}
          {Icon && <Icon className={`w-4 h-4 ${accent.split(' ')[0]}`} />}
          <span className="text-sm font-semibold text-white">{title}</span>
        </div>

        <div className="flex items-center gap-1">
          {onFocus && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFocus();
              }}
              className="p-1.5 hover:bg-zinc-800 rounded transition-colors text-zinc-500 hover:text-white"
              title="Focus / Expand"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="p-4 bg-zinc-900/20">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CollapsiblePanel;


