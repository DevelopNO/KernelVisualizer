/**
 * StructCard - Displays a kernel struct with its fields
 *
 * Reusable component for visualizing kernel data structures
 * like task_struct, mm_struct, vm_area_struct, etc.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, ChevronDown, Box } from 'lucide-react';

const StructCard = ({
  name,
  type,
  fields,
  expanded = true,
  onToggle,
  highlight = false,
  onClick,
  className = '',
}) => {
  const [isExpanded, setIsExpanded] = React.useState(expanded);

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
    onToggle?.(!isExpanded);
  };

  const formatValue = (value) => {
    if (value === null || value === undefined) {
      return <span className="text-zinc-600 italic">null</span>;
    }
    if (typeof value === 'bigint') {
      return <span className="text-amber-400 font-mono">0x{value.toString(16)}</span>;
    }
    if (typeof value === 'number') {
      if (Number.isInteger(value) && value > 255) {
        return <span className="text-amber-400 font-mono">0x{value.toString(16)}</span>;
      }
      return <span className="text-cyan-400 font-mono">{value}</span>;
    }
    if (typeof value === 'string') {
      return <span className="text-emerald-400">"{value}"</span>;
    }
    if (typeof value === 'boolean') {
      return <span className={value ? 'text-emerald-400' : 'text-red-400'}>{value.toString()}</span>;
    }
    if (Array.isArray(value)) {
      return <span className="text-zinc-400 font-mono">[{value.length} items]</span>;
    }
    if (value instanceof Map) {
      return <span className="text-zinc-400 font-mono">Map({value.size})</span>;
    }
    if (typeof value === 'object') {
      return <span className="text-zinc-400 font-mono">{'{...}'}</span>;
    }
    return <span className="text-zinc-300">{String(value)}</span>;
  };

  return (
    <motion.div
      layout
      className={`bg-zinc-900/80 border rounded-xl overflow-hidden ${
        highlight ? 'border-indigo-500/50 shadow-lg shadow-indigo-500/10' : 'border-zinc-800'
      } ${className}`}
      onClick={onClick}
    >
      {/* Header */}
      <button
        onClick={handleToggle}
        className="w-full flex items-center gap-2 p-3 bg-zinc-900 hover:bg-zinc-800 transition-colors text-left"
      >
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-zinc-500" />
        ) : (
          <ChevronRight className="w-4 h-4 text-zinc-500" />
        )}
        <Box className="w-4 h-4 text-indigo-400" />
        <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
          {type}
        </span>
        {name && (
          <span className="text-xs text-zinc-400 font-mono ml-1">
            {name}
          </span>
        )}
      </button>

      {/* Fields */}
      {isExpanded && fields && (
        <div className="p-3 space-y-1.5 border-t border-zinc-800/50">
          {fields.map((field, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-2 py-1 px-2 rounded ${
                field.highlight ? 'bg-indigo-500/10 border-l-2 border-indigo-500' : ''
              }`}
            >
              <span className="text-[10px] text-zinc-500 font-mono w-24 shrink-0">
                {field.name}
              </span>
              <span className="text-[10px] text-zinc-600 shrink-0">
                {field.type && <span className="italic">{field.type}</span>}
              </span>
              <span className="text-xs ml-auto">
                {formatValue(field.value)}
              </span>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default StructCard;


