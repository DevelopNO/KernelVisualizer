/**
 * EventLog - Displays the stream of kernel events
 *
 * Shows real-time event log with type, description, and details.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Terminal, Cpu, HardDrive, Clock, Maximize2, X } from 'lucide-react';
import { useEventLog } from '../../store/kernelStore';
import * as Events from '../../engine/events';

const EventLog = ({ maxHeight = '300px', isFocused = false, onFocusToggle }) => {
  const events = useEventLog();

  const getEventIcon = (type) => {
    if (type.includes('PROCESS')) return <Cpu className="w-3 h-3" />;
    if (type.includes('PAGE') || type.includes('MMAP') || type.includes('BRK')) return <HardDrive className="w-3 h-3" />;
    if (type.includes('SYSCALL')) return <Terminal className="w-3 h-3" />;
    if (type.includes('TIMER') || type.includes('CONTEXT')) return <Clock className="w-3 h-3" />;
    return <Activity className="w-3 h-3" />;
  };

  const getEventColor = (type) => {
    if (type.includes('FAULT')) return 'border-red-500/30 bg-red-500/5';
    if (type.includes('PROCESS_CREATE')) return 'border-emerald-500/30 bg-emerald-500/5';
    if (type.includes('PROCESS_EXIT')) return 'border-orange-500/30 bg-orange-500/5';
    if (type.includes('CONTEXT_SWITCH')) return 'border-purple-500/30 bg-purple-500/5';
    if (type.includes('SYSCALL')) return 'border-blue-500/30 bg-blue-500/5';
    if (type.includes('PAGE')) return 'border-amber-500/30 bg-amber-500/5';
    return 'border-zinc-700 bg-zinc-900/50';
  };

  const formatEventType = (type) => {
    return type.replace(/_/g, ' ');
  };

  // Focused (fullscreen) mode
  if (isFocused) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-zinc-950/95 backdrop-blur-sm overflow-auto p-6"
      >
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-bold text-white">Kernel Events</h2>
              <span className="text-sm text-zinc-500 ml-2">
                {events.length} events
              </span>
            </div>
            <button
              onClick={onFocusToggle}
              className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white"
              title="Exit fullscreen"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
            {events.map((event) => (
              <div
                key={event.id}
                className={`border-l-4 p-4 rounded-r-lg ${getEventColor(event.type)}`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-indigo-400">
                    {getEventIcon(event.type)}
                  </span>
                  <span className="text-sm font-bold text-zinc-200 uppercase tracking-wide">
                    {formatEventType(event.type)}
                  </span>
                </div>

                {event.description && (
                  <p className="text-sm text-zinc-300 mb-3 pl-5">
                    {event.description}
                  </p>
                )}

                {event.payload && Object.keys(event.payload).length > 0 && (
                  <div className="pl-5 grid grid-cols-2 md:grid-cols-3 gap-2">
                    {Object.entries(event.payload).map(([key, value]) => {
                      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                        return null;
                      }
                      return (
                        <div key={key} className="text-xs">
                          <span className="text-zinc-500">{key}: </span>
                          <span className="text-zinc-300 font-mono">
                            {typeof value === 'bigint'
                              ? `0x${value.toString(16)}`
                              : String(value)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-800">
        <Activity className="w-4 h-4 text-indigo-400" />
        <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
          Kernel Events
        </span>
        <span className="text-[10px] text-zinc-600 ml-auto">
          {events.length} events
        </span>
        {onFocusToggle && (
          <button
            onClick={onFocusToggle}
            className="p-1 hover:bg-zinc-800 rounded transition-colors text-zinc-500 hover:text-white"
            title="Expand to fullscreen"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div
        className="flex-grow overflow-y-auto custom-scrollbar"
        style={{ maxHeight }}
      >
        <AnimatePresence mode="popLayout">
          {events.length === 0 ? (
            <div className="p-4 text-center text-zinc-600 text-sm italic">
              No events yet. Load a scenario to begin.
            </div>
          ) : (
            events.map((event) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className={`border-l-2 p-3 ${getEventColor(event.type)}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-indigo-400">
                    {getEventIcon(event.type)}
                  </span>
                  <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-wide">
                    {formatEventType(event.type)}
                  </span>
                </div>

                {event.description && (
                  <p className="text-xs text-zinc-400 mb-2 pl-5">
                    {event.description}
                  </p>
                )}

                {event.payload && Object.keys(event.payload).length > 0 && (
                  <div className="pl-5 space-y-0.5">
                    {Object.entries(event.payload).slice(0, 4).map(([key, value]) => {
                      // Skip complex nested objects
                      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                        return null;
                      }
                      return (
                        <div key={key} className="flex gap-2 text-[10px]">
                          <span className="text-zinc-600">{key}:</span>
                          <span className="text-zinc-400 font-mono">
                            {typeof value === 'bigint'
                              ? `0x${value.toString(16)}`
                              : String(value)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default EventLog;

