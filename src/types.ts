/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Character {
  id: string;
  name: string;
  personality: string;
  background: string;
  speakingStyle: string;
  avatar?: string;
  createdAt: number;
}

export interface WritingWork {
  id: string;
  title: string;
  content: string;
  characterIds: string[]; // Associated characters
  tags: string[];
  lastModified: number;
  createdAt: number;
}

export interface WritingStyle {
  description: string;
  tone: string;
  sampleText?: string;
  examples: string[];
}

export interface AppState {
  characters: Character[];
  works: WritingWork[];
  userStyle: WritingStyle;
}
