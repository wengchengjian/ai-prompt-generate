/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Language } from './types';

export const translations = {
  en: {
    scenarios: 'Scenarios',
    history: 'History',
    reset: 'Reset',
    workspace: 'Workspace',
    library: 'Library',
    analytics: 'Analytics',
    intentLabel: 'Initial Context / Intent',
    intentPlaceholder: 'Describe your vision...',
    generateBtn: 'Generate Refinements',
    activeIntelligence: 'PromptWise Intelligence Activated',
    auditLogic: 'Audit Logic',
    simulateOutput: 'Simulate Output',
    feedbackPlaceholder: 'Submit feedback for refinement...',
    simulatedExecution: 'Simulated Execution',
    geminiEngine: 'GEMINI THOUGHT ENGINE',
    architectTomorrow: 'Architect Tomorrow',
    readyDescription: 'Select a strategic scenario from the sidebar and define your vision to commence high-grade prompt synthesis.',
    heroTitle: 'Refining the Art of | Thought.',
    heroDescription: 'Craft deterministic pathways for AI models. Transform ambiguity into precision through our high-fidelity engineering workspace.',
    presetLabel: 'Preset',
    translate: 'Translate',
    translated: 'Translated',
    auditTitle: 'Strategic Audit',
    optimizedValidated: 'Optimized & Validated',
    variation: 'Variation',
    refined: 'Refined',
    tournamentMode: 'Tournament Mode',
    score: 'Score',
    preliminaryScore: 'Initial AI Score',
    selectWinner: 'Select as Winner',
    winner: 'Winner',
    nextRound: 'Eliminate & Evolve',
    champion: 'Current Champion',
    challengers: 'New Challengers',
    evolutionDescription: 'Test results will be generated for all active variations. Select the most effective prompt to proceed to the next iteration.',
    round: 'Iteration',
    feedbackPrompt: 'How can this champion be further optimized in the next round?',
    benchmarking: 'Benchmarking & Scoring Variations...',
    exitTournament: 'Exit Tournament & View Final Versions',
    testContextLabel: 'Simulation Variables (Optional)',
    testContextPlaceholder: 'e.g., Topic: Quantum Physics...',
    reRunSimulations: 'Re-run Tests',
    scenarioNames: {
      general: 'General Purpose',
      writing: 'Creative Writing',
      coding: 'Coding & Tech',
      marketing: 'Marketing Copy',
      education: 'Academic Help'
    },
    scenarioDescriptions: {
      general: 'Helpful for any general inquiry or task.',
      writing: 'Stories, poems, scripts, and more.',
      coding: 'Code snippets, debugging, and architecture.',
      marketing: 'Ads, emails, and social media posts.',
      education: 'Summaries, explanations, and quiz questions.'
    },
    scenarioExamples: {
      general: 'Explain quantum physics to a 5-year-old.',
      writing: 'Write a detective story set in a cyberpunk city.',
      coding: 'Implement a React hook for dark mode.',
      marketing: 'Write a persuasive email for a new SaaS product.',
      education: 'Summarize the causes of World War II.'
    }
  },
  zh: {
    scenarios: '应用场景',
    history: '历史记录',
    reset: '重置',
    workspace: '工作台',
    library: '提示词库',
    analytics: '数据分析',
    intentLabel: '初始上下文 / 意图',
    intentPlaceholder: '描述您的愿景或目标...',
    generateBtn: '生成优化建议',
    activeIntelligence: 'PromptWise 智能已激活',
    auditLogic: '逻辑审计',
    simulateOutput: '模拟输出',
    feedbackPlaceholder: '提交反馈以进一步精炼...',
    simulatedExecution: '模拟执行结果',
    geminiEngine: 'Gemini 思维引擎',
    architectTomorrow: '构建未来',
    readyDescription: '从侧边栏选择一个战略场景并定义您的愿景，开始高保真提示词合成。',
    heroTitle: '精炼思维的 | 艺术',
    heroDescription: '为 AI 模型构建确定性路径。通过我们的高保真工程工作区，将模糊性转化为精确性。',
    presetLabel: '预设',
    translate: '翻译',
    translated: '已翻译',
    auditTitle: '战略审计',
    optimizedValidated: '已优化并验证',
    variation: '版本',
    refined: '精炼版',
    tournamentMode: '淘汰进化模式',
    score: '得分',
    preliminaryScore: 'AI 初步评分',
    selectWinner: '设为优胜者',
    winner: '优胜者',
    nextRound: '淘汰并进化',
    champion: '当前冠军',
    challengers: '新挑战者',
    evolutionDescription: '所有当前版本均已生成模拟输出。请选择效果最佳的提示词以进入下一轮迭代。',
    round: '迭代轮次',
    feedbackPrompt: '在下一轮迭代中，如何进一步优化这个冠军提示词？',
    benchmarking: '正在对各版本进行基准测试与评分...',
    exitTournament: '退出淘汰赛并查看最终版本',
    testContextLabel: '模拟测试变量 (可选)',
    testContextPlaceholder: '例如：用户输入：“帮我写一封辞职信”...',
    reRunSimulations: '重新模拟测试',
    scenarioNames: {
      general: '通用助手',
      writing: '创意写作',
      coding: '编程与技术',
      marketing: '营销文案',
      education: '学术辅助'
    },
    scenarioDescriptions: {
      general: '适用于任何通用咨询或任务。',
      writing: '故事、诗歌、脚本等创作。',
      coding: '代码片段、调试和架构设计。',
      marketing: '广告、邮件和社交媒体帖子。',
      education: '摘要、解释和问答练习。'
    },
    scenarioExamples: {
      general: '向5岁孩子解释量子物理学。',
      writing: '写一个设定在赛博朋克城市的侦探故事。',
      coding: '实现一个用于深色模式的 React Hook。',
      marketing: '为一款新的 SaaS 产品写一封极具说服力的推销邮件。',
      education: '总结第二次世界大战爆发的原因。'
    }
  }
};

export type TranslationKey = keyof typeof translations.en;
