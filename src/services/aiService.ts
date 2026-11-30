import axios from "axios";
import { Character, WritingStyle } from "../types";

export const aiService = {
  async callProxy(prompt: string) {
    const response = await axios.post("/api/ai", {
      type: "generate",
      payload: { prompt }
    }, {
      timeout: 60000 // 60s timeout matching server's deepseek timeout
    });
    return response.data.text;
  },

  async generateContinuity(params: {
    character?: Character;
    context: string;
    scene: string;
    userStyle: WritingStyle;
    referenceTexts?: string[];
    isRoleplay?: boolean;
    roleplayPrompt?: string;
  }) {
    const { character, context, scene, userStyle, referenceTexts, isRoleplay, roleplayPrompt } = params;
    
    // Truncate to avoid exceeding token limits (rough approximation)
    const MAX_REF_LENGTH = 15000; 
    let currentLength = 0;
    const filteredRefs = (referenceTexts || []).filter(text => {
      if (currentLength + text.length > MAX_REF_LENGTH) return false;
      currentLength += text.length;
      return true;
    });

    const combinedSamples = [
      userStyle.sampleText,
      ...filteredRefs
    ].filter(Boolean).join("\n\n---\n\n");

    const prompt = isRoleplay ? `
      你正在进行一场即时角色扮演对话（语C）。
      
      【角色设定】
      ${character ? `
      角色：${character.name}
      核心特质：${character.personality || ""}
      谈吐：${character.speakingStyle || ""}
      ` : "角色未定义"}
      
      【对话规则】
      1. 必须使用第一人称叙事（“我”）。
      2. 必须严格契合上述角色性格与谈吐特点说话。
      3. 对话即时、自然，且禁止使用括号动作描写，仅允许直接对话。
      
      【对话历史/上下文】
      ${context}

      【当前对话输入】
      ${roleplayPrompt}
      
      请直接输出 ${character?.name || '角色'} 的回复。
    ` : `
      你是一个顶级的文学模仿与创作大师，擅长通过极少的线索还原角色的神韵与整体的文字氛围。
      
      ### 创作核心：风格与深度
      你的目标是基于提供的范本，进行【无缝续写】。创作必须在语感、节奏、隐喻偏好和句式结构上与范本保持绝对统一。
      
      ### 第一维度：语言风格与文学性 (Style Foundation)
      完全模仿以下范本的文字特质。如果范本不止一个，请提炼其共有的美学倾向（如：空灵、厚重、辛辣、意识流等）。
      
      【风格范本池】
      ${combinedSamples || "暂无具体范本。"}
      
      【风格辅助设定】
      核心描述: ${userStyle.description}
      主基调: ${userStyle.tone}
      
      ### 第二维度：角色神髓 (Character Soul)
      ${character ? `
      【角色：${character.name}】
      - 核心特质：${character.personality || "由上下文推断"}
      - 语言印记：${character.speakingStyle || "与其性格保持一致"}
      - 创作要求：角色的每一句对白、每一次心理活动都必须符合上述设定。如果范本池中有该角色的历史文字，请优先提取其用词习惯（如：特定的称谓、口头禅或思考逻辑）。
      ` : "基于上下文自然表现人物。"}
      
      ### 第三维度：时空与因果 (Context & Scene)
      - 当前篇章背景 (Context): ${context}
      - 待笔场景 (Scene): ${scene}
      
      ### 最终创作指令
      请生成约 500-800 字的续写。
      1. **严禁平庸**：拒绝陈词滥调，每一行文字都要有其文学价值。
      2. **无缝衔接**：文字必须像是由同一位作者在同一时刻写就。
      3. **留白与意境**：根据风格基调，适当运用留白或高密度描写。
      4. **纯粹输出**：直接输出故事内容，严禁包含任何评论、元数据或回复性语言。
    `;

    return this.callProxy(prompt);
  },

  async analyzeCharacter(params: {
    characterName: string;
    referenceTexts: string[];
  }) {
    const { characterName, referenceTexts } = params;
    if (referenceTexts.length === 0) return null;

    const prompt = `
      请分析以下文本中名为“${characterName}”的角色性格特质和谈吐风格。
      
      ### 参考文本
      ${referenceTexts.join("\n\n---\n\n")}
      
      ### 要求
      请提供以下两个维度的精炼描述（直接按格式输出）：
      性格底色：...
      谈吐风格：...
    `;

    const text = await this.callProxy(prompt);
    
    if (!text || typeof text !== "string") {
      return { personality: "", speakingStyle: "" };
    }

    const personality = text.match(/性格底色：(.*)/)?.[1] || "";
    const speakingStyle = text.match(/谈吐风格：(.*)/)?.[1] || "";

    return { personality, speakingStyle };
  },

  async generateInspiration(params: {
    characters?: Character[];
    category?: string;
  }) {
    const { characters, category } = params;
    const prompt = `
      作为一个能够洞察灵魂的创意导师，请为我提供一些碎片化的写作灵感。
      你可以提供以下几种形式（混合提供共4-5个）：
      1. 【剧情碎片】：一小段具有张力的情节描述。
      2. 【一句话文摘】：一句能够直击人心的孤绝金句。
      3. 【歌词意象】：几句具有画面感和韵律的歌词碎片。
      4. 【冲突引线】：一个复杂的矛盾点。
      
      ${category ? `偏好主题: ${category}` : ""}
      ${characters && characters.length > 0 ? `可选关联角色: ${characters.map(c => c.name).join(", ")}` : ""}
      
      请用富有文学性、高级感且略带破碎感的文字进行描述。格式清爽，适合手机阅读。
    `;

    return this.callProxy(prompt);
  }
};
