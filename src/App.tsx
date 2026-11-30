/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Book, 
  Users, 
  Sparkles, 
  Plus, 
  Trash2, 
  ChevronLeft, 
  Save, 
  Wand2, 
  Settings,
  Feather
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import axios from 'axios';
import { storage } from './services/storage';
import { aiService } from './services/aiService';
import { Character, WritingWork, AppState, WritingStyle } from './types';

type View = 'dashboard' | 'works' | 'characters' | 'ai-assistant' | 'work-edit' | 'char-edit' | 'settings';

// --- Sub-components to fix Rules of Hooks ---

const DashboardView = ({ state, setView, isGenerating, setIsGenerating, setAiOutput, aiOutput }: {
  state: AppState,
  setView: (v: View) => void,
  isGenerating: boolean,
  setIsGenerating: (v: boolean) => void,
  setAiOutput: (v: string) => void,
  aiOutput: string
}) => (
  <div className="space-y-12 animate-in fade-in duration-500">
    <header className="pt-8">
      <h2 className="text-4xl font-serif mb-4">墨魂</h2>
      <p className="text-ink-700 italic opacity-80">“笔尖流转的是魂魄，页间沉淀的是时光。”</p>
    </header>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="card-elegant p-6 flex flex-col justify-between h-40">
        <div>
          <h3 className="text-lg mb-1">最近创作</h3>
          <p className="text-ink-700 text-xs">{state.works.length} 篇墨迹</p>
        </div>
        <button onClick={() => setView('works')} className="text-ink-900 underline text-sm flex items-center gap-1 group w-fit">
          查看全部 <ChevronLeft size={14} className="rotate-180 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
      
      <div className="card-elegant p-6 flex flex-col justify-between h-40">
        <div>
          <h3 className="text-lg mb-1">角色图谱</h3>
          <p className="text-ink-700 text-xs">{state.characters.length} 位灵魂</p>
        </div>
        <button onClick={() => setView('characters')} className="text-ink-900 underline text-sm flex items-center gap-1 group w-fit">
          进入角色志 <ChevronLeft size={14} className="rotate-180 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>

    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-serif">灵感盒子</h3>
        <button 
          disabled={isGenerating}
          onClick={async () => {
            setIsGenerating(true);
            try {
              const output = await aiService.generateInspiration({ characters: state.characters });
              setAiOutput(output || '');
            } finally {
              setIsGenerating(false);
            }
          }}
          className="text-xs uppercase tracking-widest text-ink-900 border border-ink-900 px-4 py-2 rounded-full active:scale-95 transition-all"
        >
          {isGenerating ? '正在采撷...' : '捕捉灵感'}
        </button>
      </div>
      
      {aiOutput ? (
        <div className="markdown-body glass p-6 rounded-3xl border border-white/10 shadow-inner">
          <ReactMarkdown>{aiOutput}</ReactMarkdown>
        </div>
      ) : (
        <div className="text-center py-16 text-ink-700 italic opacity-60 border border-dashed border-paper-300 rounded-3xl">
          点击按钮，开启一次灵魂的邀约。
        </div>
      )}
    </section>
  </div>
);

const WorksView = ({ state, setView, setSelectedWorkId }: {
  state: AppState,
  setView: (v: View) => void,
  setSelectedWorkId: (id: string | null) => void
}) => (
  <div className="space-y-8 pt-4">
    <div className="flex items-center justify-between">
      <h2 className="text-3xl font-serif">作品集</h2>
      <button onClick={() => { setSelectedWorkId(null); setView('work-edit'); }} className="button-ink !px-4 !py-2"><Plus size={18} /> 新篇</button>
    </div>

    <div className="space-y-4">
      {state.works.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-paper-300 rounded-3xl opacity-50">尚未留下任何墨迹</div>
      ) : (
        state.works.slice().sort((a, b) => b.lastModified - a.lastModified).map(work => (
          <motion.div 
            key={work.id}
            onClick={() => { setSelectedWorkId(work.id); setView('work-edit'); }}
            className="card-elegant p-5 flex flex-col gap-2 cursor-pointer active:scale-[0.98] transition-transform"
          >
            <h3 className="text-xl font-serif line-clamp-1">{work.title || '无题'}</h3>
            <p className="text-ink-700 text-sm line-clamp-2 italic opacity-80">{work.content || '未命名内容...'}</p>
            <div className="flex justify-between items-center mt-2 text-[10px] uppercase tracking-widest opacity-50">
              <span>{new Date(work.lastModified).toLocaleDateString()}</span>
              <span>{work.content.length} 字</span>
            </div>
          </motion.div>
        ))
      )}
    </div>
  </div>
);

const WorkEditView = ({ state, selectedWork, selectedWorkId, setView, setSelectedWorkId, refreshState }: {
  state: AppState,
  selectedWork?: WritingWork,
  selectedWorkId: string | null,
  setView: (v: View) => void,
  setSelectedWorkId: (id: string | null) => void,
  refreshState: () => void
}) => {
  const [title, setTitle] = useState(selectedWork?.title || '');
  const [content, setContent] = useState(selectedWork?.content || '');
  const [associatedChars, setAssociatedChars] = useState<string[]>(selectedWork?.characterIds || []);

  const handleSave = () => {
    if (selectedWorkId) {
      storage.updateWork({ ...selectedWork!, title, content, characterIds: associatedChars });
    } else {
      const newWork = storage.addWork({ title, content, characterIds: associatedChars, tags: [] });
      setSelectedWorkId(newWork.id);
    }
    refreshState();
  };

  return (
    <div className="space-y-6 pt-4 pb-20">
      <div className="flex items-center justify-between sticky top-4 z-40 bg-paper-100/60 backdrop-blur-md p-2 rounded-full border border-white/5">
        <button onClick={() => setView('works')} className="p-2 text-ink-700"><ChevronLeft size={24} /></button>
        <div className="flex gap-2">
          <button onClick={() => { if (window.confirm('彻底抹去这段墨迹？')) { storage.deleteWork(selectedWorkId!); setView('works'); } }} className="p-3 text-red-400"><Trash2 size={20} /></button>
          <button onClick={handleSave} className="bg-ink-900 text-paper-200 px-6 py-2 rounded-full font-serif text-sm">保存</button>
        </div>
      </div>

      <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="名为..." className="text-3xl font-serif w-full bg-transparent border-none focus:outline-none placeholder:text-paper-300 px-2" />

      <div className="flex flex-wrap gap-2 px-2">
        {state.characters.map(char => (
          <button key={char.id} onClick={() => setAssociatedChars(prev => prev.includes(char.id) ? prev.filter(p => p !== char.id) : [...prev, char.id])} className={`text-[10px] uppercase tracking-widest px-3 py-1 rounded-full border transition-all ${associatedChars.includes(char.id) ? 'bg-ink-900 border-ink-900 text-paper-200' : 'border-paper-300 text-ink-700 opacity-60'}`}>
            {char.name}
          </button>
        ))}
      </div>

      <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="笔尖沙沙作响..." className="w-full min-h-[60vh] bg-transparent font-serif text-xl leading-relaxed resize-none focus:outline-none placeholder:text-paper-300 px-2" />
    </div>
  );
};

const CharactersView = ({ state, setView, setSelectedCharId }: {
  state: AppState,
  setView: (v: View) => void,
  setSelectedCharId: (id: string | null) => void
}) => (
  <div className="space-y-8 pt-4">
    <div className="flex items-center justify-between">
      <h2 className="text-3xl font-serif">角色志</h2>
      <button onClick={() => { setSelectedCharId(null); setView('char-edit'); }} className="button-ink !px-4 !py-2"><Plus size={18} /> 塑造</button>
    </div>

    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {state.characters.map(char => (
        <div key={char.id} onClick={() => { setSelectedCharId(char.id); setView('char-edit'); }} className="card-elegant p-4 text-center cursor-pointer active:scale-95">
          <div className="w-16 h-16 bg-paper-300 rounded-full mx-auto mb-3 flex items-center justify-center text-ink-700"><Users size={24} /></div>
          <h3 className="text-lg font-serif">{char.name}</h3>
          <p className="text-[10px] uppercase tracking-widest opacity-50 mt-1 line-clamp-1">{char.personality}</p>
        </div>
      ))}
    </div>
  </div>
);

const CharEditView = ({ state, selectedChar, selectedCharId, setView, refreshState }: {
  state: AppState,
  selectedChar?: Character,
  selectedCharId: string | null,
  setView: (v: View) => void,
  refreshState: () => void
}) => {
  const [name, setName] = useState(selectedChar?.name || '');
  const [personality, setPersonality] = useState(selectedChar?.personality || '');
  const [background, setBackground] = useState(selectedChar?.background || '');
  const [speakingStyle, setSpeakingStyle] = useState(selectedChar?.speakingStyle || '');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleSave = () => {
    const charData = { name, personality, background, speakingStyle };
    if (selectedCharId) storage.updateCharacter({ ...selectedChar!, ...charData });
    else storage.addCharacter(charData);
    setView('characters');
    refreshState();
  };

  const handleAutoAnalyze = async () => {
    if (!name) { alert('请先输入名称'); return; }
    const associatedWorks = state.works.filter(w => w.characterIds.includes(selectedCharId || ''));
    if (associatedWorks.length === 0) {
      alert('请先在作品中关联此角色，以便 AI 分析。');
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await aiService.analyzeCharacter({
        characterName: name,
        referenceTexts: associatedWorks.map(w => w.content)
      });
      if (result) {
        setPersonality(result.personality);
        setSpeakingStyle(result.speakingStyle);
      }
    } catch (err) {
      console.error(err);
      alert('分析失败，请检查网络或稍后重试。');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8 pt-4 max-w-xl mx-auto">
      <div className="flex items-center justify-between">
        <button onClick={() => setView('characters')} className="text-ink-700"><ChevronLeft size={28} /></button>
        <div className="flex gap-2">
          <button 
            disabled={isAnalyzing}
            onClick={handleAutoAnalyze} 
            className="text-xs border border-ink-900 px-4 py-2 rounded-full font-serif flex items-center gap-1 active:scale-95 transition-all"
          >
            <Sparkles size={14} className={isAnalyzing ? 'animate-spin' : ''} />
            {isAnalyzing ? '正在参悟...' : 'AI 分析'}
          </button>
          <button onClick={handleSave} className="bg-ink-900 text-paper-200 px-8 py-2 rounded-full font-serif">铭刻</button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-[0.2em] opacity-50 block">灵魂之名</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-elegant text-2xl" placeholder="例如：沈吟..." />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-[0.2em] opacity-50 block">性格底色</label>
          <textarea value={personality} onChange={(e) => setPersonality(e.target.value)} className="input-elegant h-24 text-base leading-relaxed" placeholder="描述其内在..." />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-[0.2em] opacity-50 block">其谈吐</label>
          <textarea value={speakingStyle} onChange={(e) => setSpeakingStyle(e.target.value)} className="input-elegant h-24 text-base leading-relaxed" placeholder="..." />
        </div>
      </div>
    </div>
  );
};



const RoleplayChatView = ({ state, isGenerating, setIsGenerating }: {
  state: AppState,
  isGenerating: boolean,
  setIsGenerating: (v: boolean) => void
}) => {
  const [userCharId, setUserCharId] = useState('');
  const [aiCharId, setAiaCharId] = useState('');
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'ai', content: string}[]>([]);
  const [input, setInput] = useState('');
  const userChar = state.characters.find(c => c.id === userCharId);
  const aiChar = state.characters.find(c => c.id === aiCharId);

  const resetChat = () => {
    if (confirm('确认要重置对话吗？')) {
      setChatMessages([]);
    }
  };

  const generateOpening = async () => {
    if (!aiChar) { alert('请先选择 AI 角色'); return; }
    setIsGenerating(true);
    try {
      const output = await aiService.generateContinuity({
        character: aiChar,
        context: "对话开场",
        scene: 'Roleplay Chat Opening',
        userStyle: state.userStyle,
        isRoleplay: true,
        roleplayPrompt: '生成一段引人入胜的对话开场白，直接以角色口吻开始。'
      });
      if (output) {
        setChatMessages([{ role: 'ai', content: output }]);
      }
    } catch (err) {
      console.error(err);
      alert('生成开场白发生错误');
    } finally {
      setIsGenerating(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !aiChar) return;
    const userMessage = { role: 'user' as const, content: input };
    const newMessages = [...chatMessages, userMessage];
    setChatMessages(newMessages);
    setInput('');
    setIsGenerating(true);
    
    try {
      const output = await aiService.generateContinuity({
        character: aiChar,
        context: newMessages.map(m => m.content).join('\n'), // Simplified for this example
        scene: 'Roleplay Chat',
        userStyle: state.userStyle,
        isRoleplay: true,
        roleplayPrompt: input
      });
      setChatMessages(prev => [...prev, { role: 'ai', content: output || '' }]);
    } catch (err) {
      console.error(err);
      alert('对话发生错误');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <select value={userCharId} onChange={(e) => setUserCharId(e.target.value)} className="bg-paper-200 p-2 rounded-xl border border-paper-300 text-sm">
           <option value="">选择你的角色</option>
           {state.characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={aiCharId} onChange={(e) => setAiaCharId(e.target.value)} className="bg-paper-200 p-2 rounded-xl border border-paper-300 text-sm">
           <option value="">选择 AI 角色</option>
           {state.characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div className="card-elegant h-96 overflow-y-auto p-4 space-y-4">
        {chatMessages.map((m, i) => (
          <div key={i} className={`p-3 rounded-xl max-w-[80%] ${m.role === 'user' ? 'bg-ink-900 text-paper-200 ml-auto' : 'bg-paper-300 text-ink-900'}`}>
             {m.content}
          </div>
        ))}
      </div>
      
      <div className="flex gap-2">
        <button onClick={resetChat} className="px-4 py-2 bg-paper-300 text-ink-900 rounded-xl text-sm">重置</button>
        <button onClick={generateOpening} disabled={isGenerating} className="px-4 py-2 bg-paper-300 text-ink-900 rounded-xl text-sm">生成开场白</button>
        <input value={input} onChange={(e) => setInput(e.target.value)} className="flex-1 input-elegant" placeholder="输入对话..." />
        <button onClick={sendMessage} disabled={isGenerating} className="button-ink">发送</button>
      </div>
    </div>
  );
};

const AIAssistantView
 = ({ state, setView, setSelectedWorkId, isGenerating, setIsGenerating }: {
  state: AppState,
  setView: (v: View) => void,
  setSelectedWorkId: (id: string | null) => void,
  isGenerating: boolean,
  setIsGenerating: (v: boolean) => void
}) => {
  const [isRoleplayMode, setIsRoleplayMode] = useState(false);
  const [scene, setScene] = useState('');
  const [selectedCharIdLocal, setSelectedCharIdLocal] = useState('');
  const [selectedWorkIdsLocal, setSelectedWorkIdsLocal] = useState<string[]>([]);
  const [result, setResult] = useState('');

  const handleGenerate = async () => {
    if (!scene) { alert('请输入场景描述'); return; }
    setIsGenerating(true);
    try {
      const char = state.characters.find(c => c.id === selectedCharIdLocal);
      
      // Manual selections
      const manualTexts = state.works
        .filter(w => selectedWorkIdsLocal.includes(w.id))
        .map(w => w.content);
        
      // Character associated works
      const charTexts = char 
        ? state.works.filter(w => w.characterIds.includes(char.id)).map(w => w.content)
        : [];

      // Combine and unique
      const referenceTexts = Array.from(new Set([...manualTexts, ...charTexts]));

      const output = await aiService.generateContinuity({
        character: char,
        context: manualTexts[0] || '暂无明确上下文',
        scene,
        userStyle: state.userStyle,
        referenceTexts
      });
      setResult(output || '');
    } catch (err: any) {
      console.error('Generation Error Detail:', err);
      const msg = err.response?.data?.error || err.message || '未知错误';
      alert(`创作中断: ${msg}\n如果是网络错误，请稍后刷新重试。`);
    } finally {
      setIsGenerating(false);
    }
  };

  const getWorkLabel = (work: WritingWork) => {
    if (work.title) return work.title;
    const snippet = work.content.substring(0, 10).trim();
    return snippet ? `“${snippet}...”` : `未命名墨迹 (${new Date(work.lastModified).toLocaleDateString()})`;
  };

  const toggleWork = (id: string) => {
    setSelectedWorkIdsLocal(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6 pt-4">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-serif">AI 创作</h2>
          <p className="text-ink-700 italic text-sm">“基于你的笔法，描摹新的可能。”</p>
        </div>
        <div className="flex gap-4">
          <button onClick={() => setView('dashboard')} className="text-sm underline">返回首页</button>
          <button onClick={() => setIsRoleplayMode(!isRoleplayMode)} className="text-sm underline">
            {isRoleplayMode ? '切换标准模式' : '开启语C对话'}
          </button>
        </div>
      </header>

      {isRoleplayMode ? (
        <RoleplayChatView state={state} isGenerating={isGenerating} setIsGenerating={setIsGenerating} />
      ) : (
        <div className="space-y-4">
          <div className="card-elegant p-4 space-y-4">
            <div className="space-y-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase tracking-widest opacity-50">角色指引</label>
                <select value={selectedCharIdLocal} onChange={(e) => setSelectedCharIdLocal(e.target.value)} className="bg-paper-200 p-3 rounded-xl border border-paper-300 text-sm focus:outline-none w-full">
                  <option value="">(无特定角色)</option>
                  {state.characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[10px] uppercase tracking-widest opacity-50">参考范本 (多选)</label>
                  <button 
                    onClick={() => setSelectedWorkIdsLocal(selectedWorkIdsLocal.length === state.works.length ? [] : state.works.map(w => w.id))}
                    className="text-[10px] text-ink-900 underline underline-offset-2"
                  >
                    {selectedWorkIdsLocal.length === state.works.length ? '取消全选' : '全选所有作品'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-1">
                  {state.works.length === 0 && <div className="text-xs text-ink-700 opacity-40 py-2">尚未留下墨迹供参考</div>}
                  {state.works.map(w => (
                    <button
                      key={w.id}
                      onClick={() => toggleWork(w.id)}
                      className={`text-[10px] px-3 py-2 rounded-xl border transition-all truncate max-w-[200px] ${
                        selectedWorkIdsLocal.includes(w.id) 
                          ? 'bg-ink-900 border-ink-900 text-paper-200' 
                          : 'border-paper-300 text-ink-700 opacity-60 bg-white/30'
                      }`}
                    >
                      {getWorkLabel(w)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <textarea value={scene} onChange={(e) => setScene(e.target.value)} placeholder="输入一个场景或剧情火花..." className="w-full h-28 bg-paper-200 p-4 rounded-2xl border border-paper-300 text-lg font-serif focus:outline-none" />
            <button onClick={handleGenerate} disabled={isGenerating} className="button-ink w-full py-4 text-lg">
              {isGenerating ? <Wand2 className="animate-spin" /> : <Sparkles />}
              {isGenerating ? '挥洒墨迹' : '开始合成'}
            </button>
          </div>

          <div className="card-elegant min-h-[400px] p-6 relative">
            <div className="flex justify-between items-center mb-4 border-b border-paper-300 pb-2">
              <span className="text-[10px] uppercase tracking-widest opacity-50">文之余晖</span>
              {result && (
                <div className="flex gap-2">
                   <button onClick={async () => {
                     try {
                       await navigator.clipboard.writeText(result);
                       alert('已复制');
                     } catch (e) {
                       alert('复制失败，请手动选择文字进行复制。');
                     }
                   }} className="text-xs border border-paper-300 px-3 py-1 rounded-full text-ink-900 border-ink-900">复制</button>
                   <button onClick={() => {
                      const charSelection = selectedCharIdLocal ? [selectedCharIdLocal] : [];
                      const newWork = storage.addWork({ 
                        title: 'AI 续写 ' + new Date().toLocaleTimeString(), 
                        content: result, 
                        characterIds: charSelection, 
                        tags: [] 
                      });
                      setSelectedWorkId(newWork.id); 
                      setView('work-edit');
                   }} className="text-xs bg-ink-900 text-paper-100 px-3 py-1 rounded-full">保存</button>
                </div>
              )}
            </div>
            <div className="markdown-body font-serif">
              {isGenerating ? <div className="text-center italic opacity-50 py-20">正在研墨...</div> : <ReactMarkdown>{result}</ReactMarkdown>}
              {!result && !isGenerating && <div className="text-center italic opacity-30 py-20">静候墨染</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SettingsView = ({ state, refreshState }: { state: AppState, refreshState: () => void }) => {
  const [styleDesc, setStyleDesc] = useState(state.userStyle.description);
  const [tone, setTone] = useState(state.userStyle.tone);
  const [sampleText, setSampleText] = useState(state.userStyle.sampleText || '');
  const [keyStatus, setKeyStatus] = useState<{deepseek: {configured: boolean}, gemini: {configured: boolean}} | null>(null);

  useEffect(() => {
    axios.get('/api/check-keys').then(res => setKeyStatus(res.data)).catch(console.error);
  }, []);

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "mohun_export.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleSave = () => {
    storage.updateStyle({ description: styleDesc, tone, sampleText, examples: [] });
    refreshState();
    alert('设定已铭刻');
  };

  return (
    <div className="space-y-8 pt-4 pb-12 max-w-xl mx-auto">
      <header>
        <h2 className="text-3xl font-serif">笔法设置</h2>
        <p className="text-ink-700 opacity-60 text-sm">定义你的专属文字印记。</p>
      </header>

      {keyStatus && (
        <div className="card-elegant p-4 text-xs space-y-2">
          <h3 className="font-bold uppercase tracking-widest opacity-70">API 状态检查</h3>
          <div className="flex gap-4">
            <span className={keyStatus.deepseek.configured ? 'text-green-700' : 'text-red-700'}>
              DeepSeek: {keyStatus.deepseek.configured ? '已配置' : '未配置'}
            </span>
            <span className={keyStatus.gemini.configured ? 'text-green-700' : 'text-red-700'}>
              Gemini: {keyStatus.gemini.configured ? '已配置' : '未配置'}
            </span>
          </div>
          <p className="text-ink-700 opacity-50 italic">如果显示“未配置”，请在环境设置中添加对应的 API 密钥。</p>
        </div>
      )}
      
      <div className="space-y-8">
         <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-70">风格范本 (AI 将深度学习此段文字)</label>
          <textarea value={sampleText} onChange={(e) => setSampleText(e.target.value)} placeholder="粘贴一段你认为最能代表你风格的文字..." className="input-elegant h-48 text-base border-paper-300 bg-paper-50 px-2 leading-relaxed" />
        </div>
        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-70">风格描述词</label>
          <input type="text" value={styleDesc} onChange={(e) => setStyleDesc(e.target.value)} className="input-elegant" placeholder="清冷、跳跃、意识流..." />
        </div>
        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-70">主语调</label>
          <input type="text" value={tone} onChange={(e) => setTone(e.target.value)} className="input-elegant" placeholder="悲悯、戏谑、客观..." />
        </div>
        <button onClick={handleSave} className="button-ink w-full py-4 text-xl">保存设定</button>
        <button onClick={handleExport} className="w-full py-4 text-xl border border-ink-900 text-ink-900 rounded-2xl hover:bg-paper-200 transition-all">导出所有数据</button>
      </div>
    </div>
  );
};

// --- Main App Component ---

export default function App() {
  const [view, setView] = useState<View>('dashboard');
  const [state, setState] = useState<AppState>(storage.load());
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiOutput, setAiOutput] = useState('');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'ok' | 'fail'>('checking');
  
  const refreshState = () => setState(storage.load());

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await axios.get('/api/health');
        if (res.data.status === 'ok') setBackendStatus('ok');
        else setBackendStatus('fail');
      } catch (err) {
        console.error('Backend health check skipped or failed:', err);
        setBackendStatus('fail');
      }
    };
    checkHealth();
  }, []);

  useEffect(() => { refreshState(); }, [view]);

  const selectedWork = useMemo(() => state.works.find(w => w.id === selectedWorkId), [state.works, selectedWorkId]);
  const selectedChar = useMemo(() => state.characters.find(c => c.id === selectedCharId), [state.characters, selectedCharId]);

  return (
    <div className="min-h-screen pb-32">
      {/* Sidebar (Desktop) */}
      <nav className="fixed left-0 top-0 h-full w-64 bg-paper-200 border-r border-paper-300 sidebar-hidden flex flex-col py-8 px-4 z-50">
        <div className="flex items-center gap-3 mb-12 px-2">
          <div className="bg-ink-900 p-2 rounded-lg">
            <Feather className="text-paper-100" size={24} />
          </div>
          <h1 className="text-2xl font-serif tracking-tighter">墨魂</h1>
        </div>
        <div className="flex-1 w-full space-y-2">
          <SidebarItem icon={<Book size={20} />} label="作品集" active={view === 'works' || view === 'work-edit'} onClick={() => setView('works')} />
          <SidebarItem icon={<Users size={20} />} label="角色志" active={view === 'characters' || view === 'char-edit'} onClick={() => setView('characters')} />
          <SidebarItem icon={<Sparkles size={20} />} label="AI 创作" active={view === 'ai-assistant'} onClick={() => setView('ai-assistant')} />
        </div>
        <div className="w-full mt-auto">
          <SidebarItem icon={<Settings size={20} />} label="设置" active={view === 'settings'} onClick={() => setView('settings')} />
        </div>
      </nav>

      {/* Mobile Bottom Nav */}
      <div className="mobile-nav">
        <MobileNavItem icon={<Book size={24} />} active={view === 'works' || view === 'work-edit'} onClick={() => setView('works')} />
        <MobileNavItem icon={<Users size={24} />} active={view === 'characters' || view === 'char-edit'} onClick={() => setView('characters')} />
        <MobileNavItem icon={<Sparkles size={24} />} active={view === 'ai-assistant'} onClick={() => setView('ai-assistant')} />
        <MobileNavItem icon={<Settings size={24} />} active={view === 'settings'} onClick={() => setView('settings')} />
      </div>
      
      <main className="md:ml-64 px-4 py-4 max-w-4xl mx-auto">
        {backendStatus === 'fail' && (
          <div className="bg-red-100 border border-red-200 text-red-800 px-4 py-2 rounded-xl mb-4 text-xs flex justify-between items-center">
            <span>警告: 无法连接至后端服务。AI 功能可能无法正常运作。</span>
            <button onClick={() => window.location.reload()} className="underline">刷新重试</button>
          </div>
        )}
        <AnimatePresence mode="wait">
           <motion.div
            key={view}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
           >
              {view === 'dashboard' && <DashboardView state={state} setView={setView} isGenerating={isGenerating} setIsGenerating={setIsGenerating} aiOutput={aiOutput} setAiOutput={setAiOutput} />}
              {view === 'works' && <WorksView state={state} setView={setView} setSelectedWorkId={setSelectedWorkId} />}
              {view === 'characters' && <CharactersView state={state} setView={setView} setSelectedCharId={setSelectedCharId} />}
              {view === 'ai-assistant' && <AIAssistantView state={state} setView={setView} setSelectedWorkId={setSelectedWorkId} isGenerating={isGenerating} setIsGenerating={setIsGenerating} />}
              {view === 'work-edit' && <WorkEditView state={state} selectedWork={selectedWork} selectedWorkId={selectedWorkId} setView={setView} setSelectedWorkId={setSelectedWorkId} refreshState={refreshState} />}
              {view === 'char-edit' && <CharEditView state={state} selectedChar={selectedChar} selectedCharId={selectedCharId} setView={setView} refreshState={refreshState} />}
              {view === 'settings' && <SettingsView state={state} refreshState={refreshState} />}
           </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button onClick={onClick} className={`relative w-full flex items-center gap-4 px-4 py-3 rounded-2xl transition-all duration-300 ${active ? 'bg-ink-900 text-paper-200' : 'text-ink-700 hover:bg-paper-300'}`}>
      {icon}
      <span className="font-serif text-lg">{label}</span>
      {active && <motion.div layoutId="nav-bg" className="absolute left-0 w-1 h-2/3 bg-ink-900 rounded-r-full" />}
    </button>
  );
}

function MobileNavItem({ icon, active, onClick }: { icon: React.ReactNode, active: boolean, onClick: () => void }) {
  return (
    <button onClick={onClick} className={`p-3 rounded-full transition-all duration-300 ${active ? 'text-ink-900 scale-110' : 'text-ink-700 opacity-40'}`}>
      {icon}
    </button>
  );
}
