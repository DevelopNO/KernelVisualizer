/**
 * ControlBar - Global simulation controls
 *
 * Provides play/pause/step controls, speed adjustment,
 * timeline scrubber, and scenario selection.
 */

import React from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  ChevronDown,
  Zap,
  Clock
} from 'lucide-react';
import { useKernel } from '../../store/kernelStore';
import { scenarios, getScenario } from '../../scenarios';

const ControlBar = () => {
  const {
    isPlaying,
    playSpeed,
    currentEventIndex,
    totalEvents,
    scenarioName,
    currentEvent,
    step,
    play,
    pause,
    reset,
    seek,
    setSpeed,
    loadScenario,
  } = useKernel();

  const [showScenarioMenu, setShowScenarioMenu] = React.useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = React.useState(false);

  const speeds = [0.25, 0.5, 1, 2, 4];
  const progress = totalEvents > 0 ? ((currentEventIndex + 1) / totalEvents) * 100 : 0;

  const handleScenarioSelect = (scenarioId) => {
    const scenario = getScenario(scenarioId);
    if (scenario) {
      loadScenario(scenario);
    }
    setShowScenarioMenu(false);
  };

  return (
    <div className="h-14 bg-zinc-950 border-b border-zinc-800 flex items-center px-4 gap-4 sticky top-0 z-50">
      {/* Scenario Selector */}
      <div className="relative">
        <button
          onClick={() => setShowScenarioMenu(!showScenarioMenu)}
          className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg text-sm transition-colors"
        >
          <Zap className="w-4 h-4 text-amber-400" />
          <span className="text-zinc-300 font-medium max-w-[160px] truncate">
            {scenarioName || 'Select Scenario'}
          </span>
          <ChevronDown className="w-4 h-4 text-zinc-500" />
        </button>

        {showScenarioMenu && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowScenarioMenu(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-full left-0 mt-2 w-72 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl z-50 overflow-hidden"
            >
              <div className="p-2 border-b border-zinc-800">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-2">
                  Available Scenarios
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {scenarios.map((scenario) => (
                  <button
                    key={scenario.id}
                    onClick={() => handleScenarioSelect(scenario.id)}
                    className="w-full px-4 py-3 text-left hover:bg-zinc-800 transition-colors border-b border-zinc-800/50 last:border-0"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-white">
                        {scenario.name}
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                        scenario.difficulty === 'beginner'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : scenario.difficulty === 'intermediate'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}>
                        {scenario.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 line-clamp-2">
                      {scenario.description}
                    </p>
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {scenario.concepts.slice(0, 3).map((concept, i) => (
                        <span
                          key={i}
                          className="text-[9px] px-1.5 py-0.5 bg-zinc-800 text-zinc-400 rounded"
                        >
                          {concept}
                        </span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </div>

      <div className="h-6 w-px bg-zinc-800" />

      {/* Playback Controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={reset}
          className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white"
          title="Reset"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={() => currentEventIndex > 0 && seek(currentEventIndex - 1)}
          disabled={currentEventIndex <= 0}
          className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          title="Step Back"
        >
          <SkipBack className="w-4 h-4" />
        </button>

        <button
          onClick={() => isPlaying ? pause() : play(playSpeed)}
          className={`p-2.5 rounded-lg transition-colors ${
            isPlaying
              ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30'
              : 'bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30'
          }`}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>

        <button
          onClick={step}
          disabled={currentEventIndex >= totalEvents - 1}
          className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          title="Step Forward"
        >
          <SkipForward className="w-4 h-4" />
        </button>
      </div>

      {/* Speed Control */}
      <div className="relative">
        <button
          onClick={() => setShowSpeedMenu(!showSpeedMenu)}
          className="flex items-center gap-1.5 px-2 py-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-xs transition-colors"
        >
          <Clock className="w-3 h-3 text-zinc-500" />
          <span className="text-zinc-400 font-mono">{playSpeed}x</span>
        </button>

        {showSpeedMenu && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowSpeedMenu(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-full left-0 mt-2 bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl z-50 overflow-hidden"
            >
              {speeds.map((speed) => (
                <button
                  key={speed}
                  onClick={() => {
                    setSpeed(speed);
                    setShowSpeedMenu(false);
                  }}
                  className={`w-full px-4 py-2 text-left text-sm font-mono transition-colors ${
                    playSpeed === speed
                      ? 'bg-indigo-500/20 text-indigo-400'
                      : 'text-zinc-400 hover:bg-zinc-800'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </motion.div>
          </>
        )}
      </div>

      <div className="h-6 w-px bg-zinc-800" />

      {/* Timeline Scrubber */}
      <div className="flex-grow flex items-center gap-3">
        <span className="text-[10px] font-mono text-zinc-500 min-w-[50px]">
          {currentEventIndex + 1} / {totalEvents}
        </span>

        <div className="flex-grow relative h-6 flex items-center">
          {/* Background track */}
          <div className="absolute inset-x-0 h-1.5 bg-zinc-800 rounded-full" />

          {/* Progress fill */}
          <motion.div
            className="absolute h-1.5 left-0 bg-gradient-to-r from-indigo-600 to-indigo-400 rounded-full"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.1 }}
          />

          {/* Clickable event markers */}
          <div className="absolute inset-x-0 flex items-center justify-between px-0.5">
            {Array.from({ length: totalEvents }).map((_, i) => {
              const isCompleted = i <= currentEventIndex;
              const isCurrent = i === currentEventIndex;
              return (
                <button
                  key={i}
                  onClick={() => seek(i)}
                  className={`relative group flex-1 h-6 flex items-center justify-center transition-all ${
                    totalEvents <= 20 ? 'min-w-[12px]' : ''
                  }`}
                  title={`Event ${i + 1}`}
                >
                  {/* Step marker dot */}
                  <div
                    className={`w-2.5 h-2.5 rounded-full border-2 transition-all ${
                      isCurrent
                        ? 'bg-indigo-400 border-indigo-300 scale-125 shadow-lg shadow-indigo-500/50'
                        : isCompleted
                        ? 'bg-indigo-500 border-indigo-400'
                        : 'bg-zinc-700 border-zinc-600 group-hover:bg-zinc-600 group-hover:border-zinc-500'
                    }`}
                  />
                  {/* Hover tooltip */}
                  <div className="absolute bottom-full mb-2 px-2 py-1 bg-zinc-800 text-zinc-200 text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                    Event {i + 1}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Current Event Indicator */}
      <div className="flex items-center gap-2 text-xs shrink-0 max-w-[250px]">
        <div className={`w-2 h-2 rounded-full shrink-0 ${isPlaying ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-600'}`} />
        {currentEvent ? (
          <div className="flex flex-col min-w-0">
            <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider truncate">
              {currentEvent.type?.replace(/_/g, ' ')}
            </span>
            <span className="text-[10px] text-zinc-400 truncate" title={currentEvent.description}>
              {currentEvent.description || 'No description'}
            </span>
          </div>
        ) : (
          <span className="text-zinc-500 italic">
            No events yet
          </span>
        )}
      </div>
    </div>
  );
};

export default ControlBar;

