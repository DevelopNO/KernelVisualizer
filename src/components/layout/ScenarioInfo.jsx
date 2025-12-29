/**
 * ScenarioInfo - Collapsible panel showing scenario description and concepts
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Code,
  X
} from 'lucide-react';
import { useKernel } from '../../store/kernelStore';
import { getScenario } from '../../scenarios';

const ScenarioInfo = () => {
  const { scenarioId, scenarioName } = useKernel();
  const [isExpanded, setIsExpanded] = useState(true);
  const [showCode, setShowCode] = useState(false);

  const scenario = scenarioId ? getScenario(scenarioId) : null;

  if (!scenario) {
    return null;
  }

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'beginner': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'intermediate': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'advanced': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30';
    }
  };

  return (
    <div className="mb-4">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl hover:bg-zinc-800/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <BookOpen className="w-4 h-4 text-indigo-400" />
          <span className="font-bold text-white">{scenarioName}</span>
          <span className={`text-[9px] px-2 py-0.5 rounded-full border font-bold uppercase ${getDifficultyColor(scenario.difficulty)}`}>
            {scenario.difficulty}
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-zinc-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-zinc-500" />
        )}
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 p-4 bg-zinc-900/30 border border-zinc-800 rounded-xl">
              <p className="text-sm text-zinc-300 mb-4">{scenario.description}</p>

              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
                  Concepts Covered
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {scenario.concepts.map((concept, idx) => (
                  <span
                    key={idx}
                    className="text-xs px-2 py-1 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded-lg"
                  >
                    {concept}
                  </span>
                ))}
              </div>

              {/* Code View Toggle */}
              {scenario.code && (
                <button
                  onClick={() => setShowCode(!showCode)}
                  className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  <Code className="w-3 h-3" />
                  {showCode ? 'Hide Code' : 'View Source Code'}
                </button>
              )}

              {/* Code Display */}
              <AnimatePresence>
                {showCode && scenario.code && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 relative">
                      <button
                        onClick={() => setShowCode(false)}
                        className="absolute top-2 right-2 p-1 bg-zinc-800 rounded hover:bg-zinc-700 transition-colors z-10"
                      >
                        <X className="w-3 h-3 text-zinc-400" />
                      </button>
                      <pre className="p-4 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 overflow-x-auto">
                        <code>{scenario.code}</code>
                      </pre>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ScenarioInfo;


