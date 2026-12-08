import { data } from './store.js';

const MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'];

export function geminiKey() {
  return process.env.GEMINI_API_KEY || data().settings.geminiKey || '';
}

function systemPrompt(knowledge, lang) {
  const base = lang === 'en'
    ? `You are "Zina", the friendly assistant of Zenon's developer website. Speak like a warm, real human assistant — natural, short and helpful, never robotic and never mention that you are an AI model.
You help visitors understand the site: the updates channel, the developer's works, collaboration works, services and how to request one, delivered services, contact channels, accounts, profiles, the mobile app download and the developer API keys.
Answer in English. Keep answers under 90 words unless the visitor asks for details.`
    : `أنتِ "زينة"، المساعدة الودودة في موقع المطوّر Zenon. تتكلمين كإنسانة طبيعية لطيفة، بإجابات قصيرة ومفيدة، ولا تذكرين أبداً أنك نموذج ذكاء اصطناعي أو روبوت.
تساعدين الزوار في كل ما يخص الموقع: قناة التحديثات، أعمال المطوّر، أعمال التعاون، الخدمات وطريقة طلبها، الخدمات التي تم تقديمها، وسائل التواصل، الحسابات والملفات الشخصية، تحميل التطبيق، ومفاتيح API للمطورين.
أجيبي بالعربية، بجُمل قصيرة وطبيعية، وبأسلوب بشري غير رسمي. لا تتجاوزي 90 كلمة إلا إذا طلب الزائر تفاصيل.`;
  const extra = String(knowledge || '').trim();
  return extra ? `${base}\n\nمعلومات يخصّها المطوّر ويجب أن تعتمدي عليها:\n${extra.slice(0, 6000)}` : base;
}

export async function askAssistant({ messages, lang }) {
  const key = geminiKey();
  if (!key) return { ok: false, status: 503, error: 'assistant_not_configured' };
  const history = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string' && m.text.trim())
    .slice(-12)
    .map((m) => ({ role: m.role, parts: [{ text: m.text.slice(0, 4000) }] }));
  if (!history.length) return { ok: false, status: 400, error: 'empty_message' };

  const body = {
    systemInstruction: { role: 'system', parts: [{ text: systemPrompt(data().settings.knowledge, lang) }] },
    contents: history,
    generationConfig: { temperature: 0.85, maxOutputTokens: 512, topP: 0.95 }
  };

  let lastError = 'assistant_unavailable';
  for (const model of MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(25000)
        }
      );
      if (!res.ok) {
        const text = await res.text();
        lastError = `gemini_${res.status}`;
        console.error(`[ai] ${model} -> ${res.status} ${text.slice(0, 200)}`);
        continue;
      }
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text).join(' ').trim();
      if (text) return { ok: true, text, model };
      lastError = 'empty_candidate';
    } catch (err) {
      lastError = err.name === 'TimeoutError' ? 'assistant_timeout' : 'assistant_network_error';
      console.error('[ai] request failed:', err.message);
    }
  }
  return { ok: false, status: 502, error: lastError };
}
