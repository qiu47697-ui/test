import { Character, WritingWork, AppState, WritingStyle } from "../types";

const STORAGE_KEY = "mohun_app_state";

const initialStyle: WritingStyle = {
  description: "优雅、细腻、充满画面感",
  tone: "感性且沉稳",
  examples: []
};

export const storage = {
  load(): AppState {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      return {
        characters: [],
        works: [],
        userStyle: initialStyle
      };
    }
    try {
      return JSON.parse(data);
    } catch (e) {
      console.error("Failed to parse storage data", e);
      return {
        characters: [],
        works: [],
        userStyle: initialStyle
      };
    }
  },

  save(state: AppState) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  },

  addCharacter(char: Omit<Character, "id" | "createdAt">): Character {
    const state = this.load();
    const newChar: Character = {
      ...char,
      id: Math.random().toString(36).substring(2, 9),
      createdAt: Date.now()
    };
    state.characters.push(newChar);
    this.save(state);
    return newChar;
  },

  updateCharacter(char: Character) {
    const state = this.load();
    const index = state.characters.findIndex(c => c.id === char.id);
    if (index !== -1) {
      state.characters[index] = char;
      this.save(state);
    }
  },

  deleteCharacter(id: string) {
    const state = this.load();
    state.characters = state.characters.filter(c => c.id !== id);
    this.save(state);
  },

  addWork(work: Omit<WritingWork, "id" | "createdAt" | "lastModified">): WritingWork {
    const state = this.load();
    const newWork: WritingWork = {
      ...work,
      id: Math.random().toString(36).substring(2, 9),
      createdAt: Date.now(),
      lastModified: Date.now()
    };
    state.works.push(newWork);
    this.save(state);
    return newWork;
  },

  updateWork(work: WritingWork) {
    const state = this.load();
    const index = state.works.findIndex(w => w.id === work.id);
    if (index !== -1) {
      state.works[index] = { ...work, lastModified: Date.now() };
      this.save(state);
    }
  },

  deleteWork(id: string) {
    const state = this.load();
    state.works = state.works.filter(w => w.id !== id);
    this.save(state);
  },

  updateStyle(style: WritingStyle) {
    const state = this.load();
    state.userStyle = style;
    this.save(state);
  }
};
