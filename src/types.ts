/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PromptVersion {
  id: string;
  text: string;
  timestamp: number;
  label: string;
  testingResult?: string;
  suggestions?: string[];
  score?: number;
  round: number;
}

export interface PromptScenario {
  id: string;
  name: string;
  icon: string;
  description: string;
  example: string;
}

export type AppState = 'GENERATING' | 'TESTING' | 'IDLE' | 'EVOLVING';

export type Language = 'en' | 'zh';

