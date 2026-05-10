/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback } from 'react';
import { 
  Sparkles, 
  Send, 
  RefreshCw, 
  History, 
  BookOpen, 
  Code, 
  Edit3, 
  Megaphone, 
  Plus,
  ArrowRight,
  TestTube,
  Check,
  ChevronRight,
  Lightbulb,
  Trash2,
  Copy,
  Zap,
  Languages,
  Play
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { PromptVersion, PromptScenario, AppState, Language } from './types';
import { generatePrompts, testPrompt, getOptimizationSuggestions, refinePrompt, translatePrompt } from './lib/gemini';
import { translations } from './translations';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SCENARIOS: PromptScenario[] = [
  {
    id: 'general',
    name: 'General Purpose',
    icon: 'Sparkles',
    description: 'Helpful for any general inquiry or task.',
    example: 'Explain quantum physics to a 5-year-old.'
  },
  {
    id: 'writing',
    name: 'Creative Writing',
    icon: 'Edit3',
    description: 'Stories, poems, scripts, and more.',
    example: 'Write a detective story set in a cyberpunk city.'
  },
  {
    id: 'coding',
    name: 'Coding & Tech',
    icon: 'Code',
    description: 'Code snippets, debugging, and architecture.',
    example: 'Implement a React hook for dark mode.'
  },
  {
    id: 'marketing',
    name: 'Marketing Copy',
    icon: 'Megaphone',
    description: 'Ads, emails, and social media posts.',
    example: 'Write a persuasive email for a new SaaS product.'
  },
  {
    id: 'education',
    name: 'Academic Help',
    icon: 'BookOpen',
    description: 'Summaries, explanations, and quiz questions.',
    example: 'Summarize the causes of World War II.'
  }
];

export default function App() {
  const [scenario, setScenario] = useState<PromptScenario>(SCENARIOS[0]);
  const [userIntent, setUserIntent] = useState('');
  const [appState, setAppState] = useState<AppState>('IDLE');
  const [versions, setVersions] = useState<PromptVersion[]>([]);
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [lang, setLang] = useState<Language>('zh');
  const [round, setRound] = useState(0);
  const [evolutionFeedback, setEvolutionFeedback] = useState('');
  const [tournamentWinnerId, setTournamentWinnerId] = useState<string | null>(null);
  const [testContext, setTestContext] = useState('');

  const t = translations[lang];

  const handleReTestAll = async () => {
    setAppState('TESTING');
    try {
      const updatedVersions = [...versions];
      for (let i = 0; i < updatedVersions.length; i++) {
        const v = updatedVersions[i];
        const res = await testPrompt(v.text, lang, testContext);
        updatedVersions[i] = { ...v, testingResult: res };
      }
      setVersions(updatedVersions);
    } catch (error) {
      console.error(error);
    } finally {
      setAppState('IDLE');
    }
  };

  const handleTranslate = async (versionId: string) => {
    const version = versions.find(v => v.id === versionId);
    if (!version) return;

    setAppState('GENERATING');
    try {
      const translatedText = await translatePrompt(version.text, lang === 'en' ? 'zh' : 'en');
      const newVersion: PromptVersion = {
        id: crypto.randomUUID(),
        text: translatedText,
        timestamp: Date.now(),
        label: `${t.translated} (${lang === 'en' ? 'ZH' : 'EN'})`,
        suggestions: [],
        round: version.round || 0
      };
      setVersions(prev => [newVersion, ...prev]);
      setActiveVersionId(newVersion.id);
    } catch (error) {
      console.error(error);
    } finally {
      setAppState('IDLE');
    }
  };

  const activeVersion = versions.find(v => v.id === activeVersionId);

  const handleGenerate = async () => {
    if (!userIntent.trim()) return;
    setAppState('GENERATING');
    setVersions([]);
    setRound(1);
    setTournamentWinnerId(null);
    setEvolutionFeedback('');
    try {
      const { variations } = await generatePrompts(scenario.name, userIntent, lang);
      const newVersions: PromptVersion[] = [];
      for (let i = 0; i < variations.length; i++) {
        const v = variations[i];
        const id = crypto.randomUUID();
        // Auto-test for tournament mode sequentially to prevent 429 rate limits
        const testingResult = await testPrompt(v.text, lang, testContext);
        newVersions.push({
          id,
          text: v.text,
          timestamp: Date.now(),
          label: `${t.variation} ${String.fromCharCode(65 + i)}`,
          suggestions: [],
          score: v.score,
          round: 1,
          testingResult
        });
      }
      setVersions(newVersions);
      setActiveVersionId(newVersions[0].id);
    } catch (error) {
      console.error(error);
    } finally {
      setAppState('IDLE');
    }
  };

  const handleEvolve = async () => {
    if (!tournamentWinnerId) return;
    const winner = versions.find(v => v.id === tournamentWinnerId);
    if (!winner) return;

    setAppState('EVOLVING');
    try {
      const challengers = await refinePrompt(winner.text, evolutionFeedback, lang);
      const nextRound = round + 1;
      
      const newChallengers: PromptVersion[] = [];
      for (let i = 0; i < challengers.length; i++) {
        const c = challengers[i];
        const id = crypto.randomUUID();
        // Sequential to prevent rate limits
        const testingResult = await testPrompt(c.text, lang, testContext);
        newChallengers.push({
          id,
          text: c.text,
          timestamp: Date.now(),
          label: `${t.variation} ${String.fromCharCode(65 + i)}`,
          suggestions: [],
          score: c.score,
          round: nextRound,
          testingResult
        });
      }

      // Keep the champion and add new challengers
      const updatedWinner = { 
        ...winner, 
        round: nextRound, 
        score: (winner.score || 0) + 10,
        label: t.champion 
      };
      
      setVersions([updatedWinner, ...newChallengers]);
      setRound(nextRound);
      setTournamentWinnerId(null);
      setEvolutionFeedback('');
      setActiveVersionId(updatedWinner.id);
    } catch (error) {
      console.error(error);
    } finally {
      setAppState('IDLE');
    }
  };

  const handleTest = async (versionId: string) => {
    const version = versions.find(v => v.id === versionId);
    if (!version) return;

    setAppState('TESTING');
    try {
      const result = await testPrompt(version.text, lang, testContext);
      setVersions(prev => prev.map(v => 
        v.id === versionId ? { ...v, testingResult: result } : v
      ));
    } catch (error) {
      console.error(error);
    } finally {
      setAppState('IDLE');
    }
  };

  const handleOptimize = async (versionId: string) => {
    const version = versions.find(v => v.id === versionId);
    if (!version || (version.suggestions && version.suggestions.length > 0)) return;

    try {
      const suggestions = await getOptimizationSuggestions(version.text, lang);
      setVersions(prev => prev.map(v => 
        v.id === versionId ? { ...v, suggestions } : v
      ));
    } catch (error) {
      console.error(error);
    }
  };

  const handleRefine = async (versionId: string, feedback: string) => {
    const version = versions.find(v => v.id === versionId);
    if (!version || !feedback.trim()) return;

    setAppState('GENERATING');
    try {
      const refinedVariations = await refinePrompt(version.text, feedback, lang);
      const refinedVariation = refinedVariations[0]; // Take the first for simple refinement
      const newVersion: PromptVersion = {
        id: crypto.randomUUID(),
        text: refinedVariation.text,
        timestamp: Date.now(),
        label: `${t.refined} (${version.label})`,
        suggestions: [],
        round: (version.round || 0) + 1,
        score: refinedVariation.score
      };
      setVersions(prev => [newVersion, ...prev]);
      setActiveVersionId(newVersion.id);
    } catch (error) {
      console.error(error);
    } finally {
      setAppState('IDLE');
    }
  };

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const deleteVersion = (id: string) => {
    setVersions(prev => prev.filter(v => v.id !== id));
    if (activeVersionId === id) {
      setActiveVersionId(versions[0]?.id || null);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar - Scenario Selection */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className="bg-dark-bg border-r border-dark-border flex flex-col z-20"
      >
        <div className="p-4 border-b border-dark-border flex items-center justify-between bg-dark-header">
          <div className={cn("flex items-center gap-3 overflow-hidden", !isSidebarOpen && "justify-center")}>
            <div className="w-8 h-8 rounded-lg bg-dark-accent flex items-center justify-center text-black shrink-0">
              <Sparkles size={20} />
            </div>
            {isSidebarOpen && <span className="font-serif italic text-lg tracking-wider text-dark-accent">PromptWise</span>}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          <div className={cn("px-3 py-2 text-[10px] font-bold text-dark-dim uppercase tracking-[0.2em]", !isSidebarOpen && "text-center")}>
            {isSidebarOpen ? t.scenarios : '...'}
          </div>
          {SCENARIOS.map((s) => {
            const Icon = { Sparkles, Edit3, Code, Megaphone, BookOpen }[s.icon] || Sparkles;
            const localizedName = t.scenarioNames[s.id as keyof typeof t.scenarioNames] || s.name;
            return (
              <button
                key={s.id}
                onClick={() => setScenario(s)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-300 group text-left border border-transparent",
                  scenario.id === s.id 
                    ? "bg-dark-card border-dark-border text-dark-accent" 
                    : "text-dark-dim hover:text-dark-text hover:bg-white/5"
                )}
              >
                <Icon size={18} className={cn("shrink-0", scenario.id === s.id ? "text-dark-accent" : "group-hover:text-dark-accent")} />
                {isSidebarOpen && (
                  <div className="flex flex-col overflow-hidden">
                    <span className="font-medium text-sm tracking-wide">{localizedName}</span>
                    <span className="text-[9px] text-dark-dim/50 truncate">
                      {t.scenarioDescriptions[s.id as keyof typeof t.scenarioDescriptions] || s.description}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-dark-border">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="w-full h-10 flex items-center justify-center rounded-md border border-dark-border hover:bg-white/5 text-dark-dim transition-colors"
          >
            {isSidebarOpen ? <ArrowRight className="rotate-180" size={18} /> : <ArrowRight size={18} />}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-sophisticated-radial overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-dark-header border-b border-dark-border flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-dark-dim text-xs uppercase tracking-widest font-semibold">{t.presetLabel}</span>
            <div className="h-4 w-[1px] bg-dark-border" />
            <span className="font-serif italic text-dark-accent text-lg">
              {t.scenarioNames[scenario.id as keyof typeof t.scenarioNames] || scenario.name}
            </span>
          </div>
          <div className="flex items-center gap-6">
            {round > 0 && (
              <div className="flex items-center gap-3 px-4 py-1.5 bg-dark-accent/10 border border-dark-accent/30 rounded-full">
                <span className="text-[10px] font-black text-dark-accent uppercase tracking-widest">{t.round} {round}</span>
              </div>
            )}
            <nav className="hidden lg:flex items-center gap-8">
              <a href="#" className="text-dark-accent text-xs uppercase tracking-[0.2em] font-bold">{t.workspace}</a>
              <a href="#" className="text-dark-dim text-xs uppercase tracking-[0.2em] font-bold hover:text-dark-text transition-colors">{t.library}</a>
              <a href="#" className="text-dark-dim text-xs uppercase tracking-[0.2em] font-bold hover:text-dark-text transition-colors">{t.analytics}</a>
            </nav>
            <div className="flex items-center gap-2 border border-dark-border rounded-lg p-1 bg-black/20">
              <button 
                onClick={() => setLang('en')}
                className={cn(
                  "px-2 py-1 text-[10px] font-bold rounded transition-all",
                  lang === 'en' ? "bg-dark-accent text-black" : "text-dark-dim hover:text-dark-text"
                )}
              >
                EN
              </button>
              <button 
                onClick={() => setLang('zh')}
                className={cn(
                  "px-2 py-1 text-[10px] font-bold rounded transition-all",
                  lang === 'zh' ? "bg-dark-accent text-black" : "text-dark-dim hover:text-dark-text"
                )}
              >
                中文
              </button>
            </div>
            <button 
              className="text-dark-dim hover:text-dark-accent flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold transition-colors"
              onClick={() => {
                setUserIntent('');
                setVersions([]);
                setActiveVersionId(null);
              }}
            >
              <RefreshCw size={14} />
              {t.reset}
            </button>
          </div>
        </header>

        {/* Workspace */}
        <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-8">
          {/* Input Area */}
          {round === 0 && (
            <section className="max-w-4xl w-full mx-auto shrink-0">
              <div className="bg-dark-card rounded-lg border border-dark-border shadow-xl p-6">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase tracking-[0.2em] text-dark-dim font-bold">{t.intentLabel}</label>
                    <textarea
                      value={userIntent}
                      onChange={(e) => setUserIntent(e.target.value)}
                      placeholder={`${t.intentPlaceholder} (e.g., "${t.scenarioExamples[scenario.id as keyof typeof t.scenarioExamples] || scenario.example}")`}
                      className="w-full min-h-[80px] bg-transparent border-none focus:ring-0 text-xl font-serif italic text-dark-text resize-none py-2 placeholder:text-dark-dim/30"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-dark-border">
                    <div className="flex items-center gap-2 text-[10px] text-dark-dim font-bold uppercase tracking-widest">
                      <Zap size={14} className="text-dark-accent" />
                      {t.activeIntelligence}
                    </div>
                    <button 
                      onClick={handleGenerate}
                      disabled={appState !== 'IDLE' || !userIntent.trim()}
                      className={cn(
                        "flex items-center gap-3 px-8 py-3 rounded-md font-bold uppercase tracking-widest text-xs transition-all",
                        appState === 'GENERATING' 
                          ? "bg-dark-border text-dark-dim cursor-not-allowed" 
                          : "bg-dark-accent text-black hover:brightness-110 active:scale-95 shadow-lg shadow-dark-accent/10"
                      )}
                    >
                      {appState === 'GENERATING' ? (
                        <RefreshCw size={16} className="animate-spin" />
                      ) : (
                        <Sparkles size={16} />
                      )}
                      {t.generateBtn}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Tournament View */}
          {round > 0 && (versions.length > 0 || appState === 'GENERATING') && (
            <section className="max-w-7xl w-full mx-auto flex flex-col gap-10">
              <div className="flex flex-col gap-2 items-center text-center">
                <div className="flex items-center gap-4 mb-2">
                  <div className="h-[1px] w-12 bg-dark-accent/30" />
                  <span className="text-xs font-black text-dark-accent uppercase tracking-[0.4em]">
                    {(appState === 'GENERATING' || appState === 'EVOLVING') ? t.benchmarking : t.tournamentMode}
                  </span>
                  <div className="h-[1px] w-12 bg-dark-accent/30" />
                </div>
                <p className="text-dark-dim text-sm font-medium tracking-wide max-w-2xl">{t.evolutionDescription}</p>
              </div>

              {/* Test Context Section */}
              <div className="max-w-3xl w-full mx-auto bg-dark-card/50 border border-dark-border rounded-lg p-5 flex flex-col gap-3 backdrop-blur-sm -mt-2">
                <label className="text-[10px] uppercase tracking-widest text-dark-dim font-bold flex items-center gap-2">
                  <TestTube size={14} className="text-dark-accent" />
                  {t.testContextLabel}
                </label>
                <div className="flex gap-4">
                  <input
                    value={testContext}
                    onChange={(e) => setTestContext(e.target.value)}
                    placeholder={t.testContextPlaceholder}
                    className="flex-1 bg-black/40 border border-white/5 rounded-md px-4 py-3 text-sm focus:border-dark-accent/50 outline-none text-dark-text placeholder:text-dark-dim/30 font-serif italic transition-colors"
                  />
                  <button
                    onClick={handleReTestAll}
                    disabled={appState !== 'IDLE'}
                    className="px-6 py-3 bg-dark-border/50 hover:bg-dark-accent hover:text-black rounded-md text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-2 group disabled:opacity-50 disabled:hover:bg-dark-border/50 disabled:hover:text-current"
                  >
                    {appState === 'TESTING' ? (
                      <RefreshCw size={16} className="animate-spin text-dark-accent" />
                    ) : (
                      <Play size={16} className="text-dark-accent group-hover:text-black transition-colors" fill="currentColor" />
                    )}
                    {t.reRunSimulations}
                  </button>
                </div>
              </div>

              {appState === 'GENERATING' && versions.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-20 gap-6">
                  <RefreshCw size={40} className="animate-spin text-dark-accent" />
                  <p className="text-sm font-serif italic text-dark-dim animate-pulse">{t.benchmarking}</p>
                </div>
              ) : appState === 'EVOLVING' ? (
                <div className="flex flex-col items-center justify-center p-20 gap-6">
                  <RefreshCw size={40} className="animate-spin text-dark-accent" />
                  <p className="text-sm font-serif italic text-dark-dim animate-pulse">{t.benchmarking}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
                  {versions.map((v) => (
                    <motion.div
                      key={v.id}
                      layoutId={v.id}
                      className={cn(
                        "flex flex-col bg-dark-card border rounded-lg overflow-hidden transition-all duration-500 relative",
                        tournamentWinnerId === v.id 
                          ? "border-dark-accent shadow-[0_0_40px_rgba(201,165,92,0.15)] ring-1 ring-dark-accent" 
                          : "border-dark-border opacity-80 hover:opacity-100 hover:border-dark-dim"
                      )}
                    >
                      {/* Score Ribbon */}
                      <div className="absolute top-4 right-4 flex flex-col items-end gap-1">
                        <span className="text-[10px] font-black text-dark-dim uppercase tracking-widest opacity-50">{t.score}</span>
                        <span className="text-xl font-serif italic text-dark-accent">{v.score}</span>
                      </div>

                      <div className="p-6 border-b border-dark-border bg-black/20">
                        <div className="flex items-center gap-3 mb-4">
                          <div className={cn(
                            "px-3 py-1 rounded-sm text-[10px] font-black uppercase tracking-widest",
                            v.label === t.champion ? "bg-dark-accent text-black" : "bg-dark-border text-dark-dim"
                          )}>
                            {v.label}
                          </div>
                        </div>
                        <p className="text-sm font-serif italic text-dark-text/90 max-h-32 overflow-y-auto custom-scrollbar leading-relaxed bg-black/40 p-4 rounded border border-white/5">
                          {v.text}
                        </p>
                      </div>

                      <div className="flex-1 p-6 flex flex-col gap-6">
                        <div className="space-y-3 flex flex-col flex-1">
                          <h4 className="text-[10px] font-black text-dark-dim uppercase tracking-widest flex items-center gap-2 shrink-0">
                            <Check size={14} className="text-dark-accent" /> {t.simulatedExecution}
                          </h4>
                          <div className="bg-black/30 p-5 rounded border border-white/5 font-serif italic text-sm text-dark-dim leading-relaxed h-[400px] lg:h-[500px] overflow-y-auto custom-scrollbar resize-y whitespace-pre-wrap">
                            {v.testingResult || '...'}
                          </div>
                        </div>

                        <button
                          onClick={() => setTournamentWinnerId(v.id)}
                          className={cn(
                            "w-full py-4 rounded-md font-bold uppercase tracking-[0.2em] text-[10px] transition-all flex items-center justify-center gap-3",
                            tournamentWinnerId === v.id
                              ? "bg-dark-accent text-black shadow-lg shadow-dark-accent/20"
                              : "bg-white/5 text-dark-dim hover:bg-white/10 border border-dark-border"
                          )}
                        >
                          {tournamentWinnerId === v.id ? <Check size={16} /> : <Zap size={16} />}
                          {tournamentWinnerId === v.id ? t.winner : t.selectWinner}
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Evolution Control */}
              <AnimatePresence>
                {tournamentWinnerId && (
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 30 }}
                    className="flex flex-col items-center gap-8 mt-4 pt-12 border-t border-dark-border max-w-3xl mx-auto w-full"
                  >
                    <div className="w-full space-y-4">
                      <label className="text-[10px] font-black text-dark-accent uppercase tracking-[0.2em]">{t.feedbackPrompt}</label>
                      <textarea
                        value={evolutionFeedback}
                        onChange={(e) => setEvolutionFeedback(e.target.value)}
                        placeholder={t.feedbackPlaceholder}
                        className="w-full h-32 bg-dark-card border border-dark-accent/30 rounded-lg p-6 font-serif italic text-lg text-dark-text focus:border-dark-accent outline-none focus:ring-1 focus:ring-dark-accent/20 resize-none transition-all shadow-inner"
                      />
                    </div>

                    <button
                      onClick={handleEvolve}
                      disabled={appState === 'EVOLVING'}
                      className="group flex items-center gap-4 bg-dark-accent text-black px-12 py-5 rounded-full font-black uppercase tracking-[0.3em] text-xs hover:scale-105 active:scale-95 transition-all shadow-[0_20px_50px_rgba(201,165,92,0.15)] disabled:opacity-50"
                    >
                      {appState === 'EVOLVING' ? (
                        <RefreshCw size={18} className="animate-spin" />
                      ) : (
                        <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                      )}
                      {t.nextRound}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Exit Evolution */}
              <div className="flex justify-center pb-20">
                <button 
                  onClick={() => {
                    setRound(0);
                    setTournamentWinnerId(null);
                  }}
                  className="text-dark-dim hover:text-dark-text text-[10px] font-bold uppercase tracking-[0.3em] transition-colors border-b border-white/5 pb-1"
                >
                  {t.exitTournament}
                </button>
              </div>
            </section>
          )}

          {/* Original View (Fallback or when exited) */}
          {round === 0 && versions.length > 0 && (
            <section className="max-w-6xl w-full mx-auto flex flex-col md:flex-row gap-8 min-h-0 flex-1">
              {/* Variations History */}
              <div className="w-full md:w-80 flex flex-col gap-4 shrink-0">
                <h3 className="text-[10px] font-bold text-dark-dim uppercase tracking-[0.3em] flex items-center gap-2">
                  <History size={16} />
                  History
                </h3>
                <div className="space-y-4 overflow-y-auto max-h-full pb-8">
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      onClick={() => setActiveVersionId(v.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveVersionId(v.id);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      className={cn(
                        "w-full p-5 rounded-lg border text-left transition-all group relative break-words cursor-pointer outline-none",
                        activeVersionId === v.id 
                          ? "bg-dark-card border-dark-accent shadow-lg shadow-dark-accent/5 ring-1 ring-dark-accent ring-opacity-20" 
                          : "bg-dark-card/50 border-dark-border hover:border-dark-dim/50 focus:border-dark-dim/50"
                      )}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className={cn(
                          "text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-sm",
                          activeVersionId === v.id ? "bg-dark-accent/20 text-dark-accent" : "bg-dark-border text-dark-dim"
                        )}>
                          {v.label}
                        </span>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleTranslate(v.id); }}
                            className="p-1 text-dark-dim hover:text-dark-accent transition-colors"
                            title={t.translate}
                          >
                            <Languages size={14} />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); deleteVersion(v.id); }}
                            className="p-1 text-dark-dim hover:text-red-400 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-dark-text/80 line-clamp-2 leading-relaxed font-serif italic">{v.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active Prompt Details */}
              <div className="flex-1 flex flex-col gap-8 min-w-0">
                {activeVersion ? (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeVersion.id}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      className="flex flex-col gap-8"
                    >
                      {/* Prompt Content */}
                      <div className="bg-dark-card rounded-lg border border-dark-border shadow-2xl p-8 relative">
                        {activeVersion.testingResult && (
                          <div className="absolute top-[-12px] right-8 bg-dark-accent text-black text-[10px] font-black px-3 py-1 rounded-sm uppercase tracking-widest shadow-lg">
                            {t.optimizedValidated}
                          </div>
                        )}
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-2xl font-serif italic text-dark-text">
                              {activeVersion.label}
                            </h2>
                            <div className="flex items-center gap-3">
                              <button 
                                onClick={() => handleOptimize(activeVersion.id)}
                                className="flex items-center gap-2 px-4 py-2 text-[10px] font-bold text-dark-accent uppercase tracking-widest border border-dark-accent/30 rounded-md hover:bg-dark-accent/10 transition-colors"
                              >
                                <Lightbulb size={14} />
                                {t.auditLogic}
                              </button>
                              <button 
                                onClick={() => copyToClipboard(activeVersion.text, activeVersion.id)}
                                className={cn(
                                  "p-2.5 border rounded-md transition-all flex items-center gap-2",
                                  copiedId === activeVersion.id ? "bg-dark-accent text-black border-dark-accent" : "border-dark-border hover:bg-white/5 text-dark-dim"
                                )}
                                title="Copy to clipboard"
                                disabled={copiedId === activeVersion.id}
                              >
                                {copiedId === activeVersion.id ? <Check size={18} /> : <Copy size={18} />}
                              </button>
                            </div>
                        </div>

                        <div className="group relative mb-8">
                          <textarea
                            readOnly
                            className="w-full font-serif italic text-lg leading-relaxed p-6 bg-black/30 rounded-lg border border-dark-border focus:border-dark-accent/50 outline-none h-64 resize-none text-dark-text selection:bg-dark-accent/30"
                            value={activeVersion.text}
                          />
                        </div>

                        {/* Suggestions */}
                        {activeVersion.suggestions && activeVersion.suggestions.length > 0 && (
                          <div className="mb-8 p-6 bg-dark-accent/5 rounded-lg border border-dark-accent/20">
                             <h4 className="text-[10px] font-black text-dark-accent uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                               <Lightbulb size={14} /> {t.auditTitle}
                             </h4>
                             <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
                               {activeVersion.suggestions.map((s, i) => (
                                 <li key={i} className="text-xs text-dark-dim bg-black/20 p-4 rounded-md border border-dark-border font-medium italic">
                                   "{s}"
                                 </li>
                               ))}
                             </ul>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-4">
                          <button 
                            onClick={() => handleTest(activeVersion.id)}
                            disabled={appState === 'TESTING'}
                            className="flex items-center gap-3 px-8 py-3 bg-dark-accent text-black rounded-md font-bold uppercase tracking-widest text-xs hover:brightness-110 transition-all shadow-lg shadow-dark-accent/10 active:scale-95"
                          >
                            {appState === 'TESTING' ? <RefreshCw size={16} className="animate-spin" /> : <TestTube size={16} />}
                            {t.simulateOutput}
                          </button>
                          
                          <div className="flex-1" />

                          <div className="flex items-center gap-3 border border-dark-border rounded-md p-1 bg-black/20 focus-within:border-dark-accent/50 transition-colors">
                              <input 
                                id="refine-input"
                                type="text" 
                                placeholder={t.feedbackPlaceholder}
                                className="bg-transparent border-none text-sm px-4 focus:ring-0 w-72 text-dark-text italic font-serif"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleRefine(activeVersion.id, e.currentTarget.value);
                                    e.currentTarget.value = '';
                                  }
                                }}
                              />
                              <button 
                                onClick={() => {
                                  const input = document.getElementById('refine-input') as HTMLInputElement;
                                  handleRefine(activeVersion.id, input.value);
                                  input.value = '';
                                }}
                                className="p-2.5 bg-dark-card rounded-sm border border-dark-border hover:text-dark-accent transition-all"
                              >
                                <ArrowRight size={18} />
                              </button>
                          </div>
                        </div>
                      </div>

                      {/* Test Results */}
                      {activeVersion.testingResult && (
                        <div className="bg-dark-card rounded-lg border border-dark-border shadow-2xl overflow-hidden flex flex-col">
                          <div className="px-8 py-5 border-b border-dark-border bg-black/40 flex items-center justify-between">
                            <h3 className="text-[10px] font-black text-dark-dim uppercase tracking-[0.3em] flex items-center gap-2">
                              <Sparkles size={16} className="text-dark-accent" />
                              {t.simulatedExecution}
                            </h3>
                            <span className="text-[9px] font-black text-dark-accent/60 bg-dark-accent/10 px-3 py-1 rounded-full uppercase tracking-widest">
                              {t.geminiEngine}
                            </span>
                          </div>
                          <div className="p-8 overflow-y-auto max-h-[500px] bg-black/20">
                            <div className="prose prose-invert prose-sm max-w-none">
                              <pre className="whitespace-pre-wrap font-serif italic text-base leading-relaxed text-dark-dim">
                                {activeVersion.testingResult}
                              </pre>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                    <div className="w-24 h-24 rounded-full border border-dark-border flex items-center justify-center mb-6 bg-dark-card shadow-inner">
                      <Sparkles size={40} className="text-dark-accent/30" />
                    </div>
                    <h3 className="text-2xl font-serif italic text-dark-text mb-3">{t.architectTomorrow}</h3>
                    <p className="text-dark-dim max-w-sm text-sm tracking-wide leading-relaxed font-medium">
                      {t.readyDescription}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Empty State */}
          {versions.length === 0 && (
            <section className="flex-1 flex flex-col items-center justify-center max-w-3xl mx-auto text-center gap-12 py-12">
               <div className="space-y-6">
                 <h1 className="text-5xl md:text-7xl font-serif italic tracking-tight leading-tight text-dark-text">
                   {t.heroTitle.split('|')[0]} <span className="text-dark-accent">{t.heroTitle.split('|')[1]}</span>
                 </h1>
                 <p className="text-dark-dim text-xl max-w-2xl mx-auto font-medium tracking-wide">
                   {t.heroDescription}
                 </p>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                 {SCENARIOS.slice(1, 5).map((s) => {
                    const Icon = { Sparkles, Edit3, Code, Megaphone, BookOpen }[s.icon] || Sparkles;
                    const localizedName = t.scenarioNames[s.id as keyof typeof t.scenarioNames] || s.name;
                    const localizedExample = t.scenarioExamples[s.id as keyof typeof t.scenarioExamples] || s.example;
                    return (
                      <button 
                        key={s.id}
                        onClick={() => {
                          setScenario(s);
                          setUserIntent(localizedExample);
                        }}
                        className="p-8 bg-dark-card rounded-lg border border-dark-border hover:border-dark-accent transition-all text-left flex gap-6 group shadow-lg"
                      >
                        <div className="w-16 h-16 rounded-md border border-dark-border flex items-center justify-center text-dark-dim group-hover:text-dark-accent group-hover:border-dark-accent/50 transition-all shrink-0 bg-black/20">
                          <Icon size={28} />
                        </div>
                        <div className="flex flex-col justify-center">
                          <h4 className="text-lg font-serif italic mb-2 text-dark-text">{localizedName}</h4>
                          <p className="text-xs text-dark-dim font-bold uppercase tracking-widest leading-loose">{t.presetLabel}: {localizedExample}</p>
                        </div>
                      </button>
                    )
                 })}
               </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
