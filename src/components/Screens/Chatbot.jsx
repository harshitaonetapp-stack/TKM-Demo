import { useState, useRef, useEffect } from 'react';
import { chatbotSystemPrompt } from '../../data/mockData';

// ── A5 Master Tables ──────────────────────────────────────────────────────────
const HSN_MASTER = [
  { hsn: '87032100', description: 'Petrol vehicles up to 1000cc',    rate: 28, cess: 1 },
  { hsn: '87032200', description: 'Petrol vehicles 1000-1500cc',     rate: 28, cess: 1 },
  { hsn: '87032300', description: 'Petrol vehicles above 1500cc',    rate: 28, cess: 3 },
  { hsn: '87033100', description: 'Diesel vehicles up to 1500cc',    rate: 28, cess: 1 },
  { hsn: '87033200', description: 'Diesel vehicles above 1500cc',    rate: 28, cess: 3 },
  { hsn: '87060010', description: 'Vehicle chassis with engine',     rate: 28, cess: 0 },
  { hsn: '87089900', description: 'Vehicle parts and accessories',   rate: 28, cess: 0 },
  { hsn: '87141000', description: 'Motorcycle parts',                rate: 28, cess: 0 },
  { hsn: '39235000', description: 'Plastic caps and lids',           rate: 18, cess: 0 },
  { hsn: '73181500', description: 'Threaded bolts and screws',       rate: 18, cess: 0 },
  { hsn: '40169300', description: 'Rubber gaskets and seals',        rate: 28, cess: 0 },
  { hsn: '85122000', description: 'Lighting equipment for vehicles', rate: 18, cess: 0 },
  { hsn: '84099900', description: 'Engine parts',                    rate: 18, cess: 0 },
  { hsn: '87082900', description: 'Body parts for vehicles',         rate: 28, cess: 0 },
  { hsn: '72142000', description: 'Steel bars and rods',             rate: 18, cess: 0 },
];

const GSTIN_MASTER = [
  { gstin: '29AABCT1234F1Z5', name: 'TKM Karnataka',               state: 'Karnataka',      active: true  },
  { gstin: '27AABCT1234F1Z3', name: 'TKM Maharashtra',             state: 'Maharashtra',    active: true  },
  { gstin: '19AABCT1234F1Z1', name: 'TKM West Bengal',             state: 'West Bengal',    active: true  },
  { gstin: '33AABCT1234F1Z7', name: 'TKM Tamil Nadu',              state: 'Tamil Nadu',     active: true  },
  { gstin: '07AABCT1234F1Z9', name: 'TKM Delhi',                   state: 'Delhi',          active: true  },
  { gstin: '29AAACT2727Q1ZW', name: 'Palace Toyota AP',            state: 'Andhra Pradesh', active: false },
  { gstin: '29AADCV5678G1Z2', name: 'Virat Toyota Karnataka',      state: 'Karnataka',      active: true  },
  { gstin: '27AAEFW9012H1Z4', name: 'Chowgule Toyota Maharashtra', state: 'Maharashtra',    active: true  },
  { gstin: '19AAFGH3456I1Z6', name: 'Howrah Toyota West Bengal',   state: 'West Bengal',    active: true  },
  { gstin: '33AAGIJ7890J1Z8', name: 'Nandi Toyota Tamil Nadu',     state: 'Tamil Nadu',     active: true  },
];

const STATE_CODE_MAP = {
  '29': 'Karnataka', '27': 'Maharashtra',    '19': 'West Bengal',
  '33': 'Tamil Nadu', '07': 'Delhi',         '06': 'Haryana',
  '18': 'Assam',      '08': 'Rajasthan',     '24': 'Gujarat',
  '09': 'Uttar Pradesh', '28': 'Andhra Pradesh', '36': 'Telangana', '03': 'Punjab',
};

const A5_SYSTEM_PROMPT = `You are an expert GST compliance validation agent for Toyota Kirloskar Motor (TKM), a vehicle manufacturer operating across 13 states in India. Your job is to extract structured data from uploaded vendor invoice PDFs and validate every field against TKM's internal master tables. You have deep knowledge of Indian GST law, HSN classification for automotive components, E-invoice (IRN) rules, E-Way Bill requirements, and CGST/SGST/IGST tax type rules. Extract data accurately regardless of invoice format or layout — different vendors use different templates. Always be specific about what passed, what failed, and exactly why.`;

const buildA5UserMessage = () =>
  `Analyze this vendor invoice PDF uploaded to TKM's compliance platform.

STEP 1 — EXTRACT these fields from the invoice:
- Vendor name and GSTIN
- Buyer name and GSTIN
- Invoice number and date
- IRN number (if present on invoice)
- Origin state (from vendor GSTIN first 2 digits)
- Destination state (from buyer GSTIN first 2 digits)
- Each line item: description, HSN code, quantity, unit price, tax rate applied, tax type (CGST/SGST or IGST), tax amount, line total
- Invoice subtotal, total tax, grand total

STEP 2 — VALIDATE against these master tables:

HSN Master: ${JSON.stringify(HSN_MASTER)}
GSTIN Master: ${JSON.stringify(GSTIN_MASTER)}
State Code Map: ${JSON.stringify(STATE_CODE_MAP)}

Run ALL of these checks:

CHECK 1 — GSTIN Validity:
Vendor GSTIN — is it present in the GSTIN master? Is it marked active?
Buyer GSTIN — is it present in the GSTIN master? Is it marked active?

CHECK 2 — HSN Code Validation:
For each line item — does the HSN code exist in the HSN master?
If HSN not found in master: flag as UNKNOWN HSN — requires manual review.

CHECK 3 — Tax Rate Validation:
For each line item — does the tax rate on the invoice match the rate in the HSN master for that HSN code?
Show expected rate vs applied rate. Flag any mismatch.

CHECK 4 — Tax Type Validation (CGST/SGST vs IGST):
Derive origin state from vendor GSTIN first 2 digits using STATE_CODE_MAP.
Derive destination state from buyer GSTIN first 2 digits using STATE_CODE_MAP.
If same state: invoice must show CGST + SGST. If cross-state: invoice must show IGST.
Flag any mismatch between expected and actual tax type.

CHECK 5 — Line Item Totals Cross-check:
For each line item: verify taxable value × tax rate = tax amount (allow ±₹2 rounding tolerance).
Flag any arithmetic discrepancy.

CHECK 6 — IRN Presence Check:
Is an IRN number visible on the invoice? If yes, note it. If no, flag as IRN ABSENT — invoice may not be legally valid for GST purposes.

CHECK 7 — Invoice Total Cross-check:
Sum of all line totals + sum of all tax amounts = grand total? Flag any discrepancy beyond ±₹5.

STEP 3 — FORMAT YOUR RESPONSE EXACTLY AS FOLLOWS:

## 📄 Invoice Extraction Summary
[Vendor name | Invoice no | Date | Vendor GSTIN | Buyer GSTIN | Origin State | Destination State | IRN status]

## ✅ Validation Results

| Check | Field | Extracted Value | Expected Value | Status |
|---|---|---|---|---|
[One row per check per line item — use ✅ PASS, ❌ FAIL, or ⚠️ WARNING in Status column]

## 🔴 Critical Issues (must fix before filing)
[List only FAIL items with specific explanation and action required]

## ⚠️ Warnings (review before filing)
[List WARNING items]

## 📊 Validation Summary
- Total checks run: X
- Passed: X
- Failed: X
- Warnings: X
- Overall status: COMPLIANT / NON-COMPLIANT / REQUIRES REVIEW

Keep the full response under 600 words. Be specific — reference actual values from the invoice in every finding.`;

// ── Example Questions ─────────────────────────────────────────────────────────
const PDF_CHIP = '📄 Upload a vendor invoice for GST validation';

const EXAMPLE_QUESTIONS = [
  'What is the IRN status of chassis MA3FJEB1S00123456?',
  'How many Fortuners are stuck in West Bengal right now?',
  'What is the total IGST payable for Karnataka in May?',
  'Which dealer has the most vehicles stuck in FR pipeline?',
  PDF_CHIP,
];

// ── Message ───────────────────────────────────────────────────────────────────
function Message({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${
        isUser ? 'bg-teal-500' : 'bg-navy-600'
      }`}>
        {isUser ? 'You' : 'TKM'}
      </div>
      <div className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        isUser
          ? 'bg-teal-500 text-white rounded-tr-sm'
          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'
      }`}>
        {message.isValidation ? (
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed overflow-x-auto">
            {message.content}
            {message.isStreaming && (
              <span className="inline-block w-0.5 h-3 bg-slate-700 ml-0.5 animate-[blink_0.8s_step-end_infinite]" />
            )}
          </pre>
        ) : (
          message.content
        )}
        <div className={`text-[10px] mt-1.5 ${isUser ? 'text-teal-100' : 'text-slate-400'}`}>
          {message.time}
        </div>
      </div>
    </div>
  );
}

// ── TypingIndicator ───────────────────────────────────────────────────────────
function TypingIndicator({ label }) {
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-navy-600 flex items-center justify-center text-white text-xs font-bold">
        TKM
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm flex items-center gap-2">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
        {label && <span className="text-xs text-slate-400 ml-1">{label}</span>}
      </div>
    </div>
  );
}

const now = () =>
  new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

// ── PDF.js helpers ────────────────────────────────────────────────────────────
async function loadPdfJs() {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) { resolve(window.pdfjsLib); return; }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve(window.pdfjsLib);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function convertPdfToImages(file) {
  const pdfjsLib = await loadPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageCount = Math.min(pdf.numPages, 2);
  const images = [];
  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    const scale = 2.0;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    images.push(canvas.toDataURL('image/png').split(',')[1]);
  }
  return images;
}

// ── Chatbot ───────────────────────────────────────────────────────────────────
export default function Chatbot() {
  const [apiKey, setApiKey] = useState(
    import.meta.env.VITE_GEMINI_API_KEY || ''
  );
  const [showKeyInput, setShowKeyInput] = useState(
    !import.meta.env.VITE_GEMINI_API_KEY
  );
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm the TKM Compliance Platform assistant. I have full visibility into your sales, dispatch, FR tracker, and GST compliance data for May 2026. Ask me anything about vehicle status, stock, IRN errors, or tax figures. You can also attach a vendor invoice PDF for instant GST validation.",
      time: now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingLabel, setTypingLabel] = useState(null);
  const [error, setError] = useState(null);
  const [attachedFile, setAttachedFile] = useState(null);
  const [streamingValidation, setStreamingValidation] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, streamingValidation]);

  // ── Gemini text chat (unchanged) ──────────────────────────────────────────
  const sendMessage = async (text) => {
    if (!text.trim() || isTyping || streamingValidation) return;
    if (!apiKey.trim()) {
      setError('Please enter your Gemini API key to use the chatbot.');
      setShowKeyInput(true);
      return;
    }

    setError(null);
    const userMsg = { role: 'user', content: text.trim(), time: now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    setTypingLabel(null);

    try {
      const contents = [
        ...messages.slice(1).map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: text.trim() }] },
      ];

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey.trim()}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: chatbotSystemPrompt }] },
            contents,
            generationConfig: { maxOutputTokens: 1024, temperature: 0.7 },
          }),
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const assistantContent =
        data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "I couldn't generate a response. Please try again.";

      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: assistantContent, time: now() },
      ]);
    } catch (err) {
      const msg = err?.message?.includes('API_KEY_INVALID') || err?.message?.includes('400')
        ? 'Invalid Gemini API key. Please check your key at aistudio.google.com/apikey.'
        : err?.message?.includes('Failed to fetch')
        ? 'Network error — check your internet connection and try again.'
        : `Error: ${err?.message || 'Unknown error occurred'}`;

      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: msg, time: now(), isError: true },
      ]);
    } finally {
      setIsTyping(false);
      setTypingLabel(null);
    }
  };

  // ── A5 PDF Invoice Validation ─────────────────────────────────────────────
  const validateInvoice = async (file) => {
    if (isTyping || streamingValidation) return;

    setAttachedFile(null);
    setInput('');
    setIsTyping(true);
    setTypingLabel('Reading invoice pages...');

    setMessages(prev => [...prev, {
      role: 'user',
      content: `📄 Uploaded invoice for validation: ${file.name}`,
      time: now(),
    }]);

    try {
      const pageImages = await convertPdfToImages(file);

      const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;
      if (!openaiKey) throw new Error('NO_KEY');

      setTypingLabel('Extracting and validating invoice...');

      const imageContents = pageImages.map(base64 => ({
        type: 'image_url',
        image_url: { url: `data:image/png;base64,${base64}`, detail: 'high' },
      }));

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          stream: true,
          max_tokens: 1500,
          messages: [
            { role: 'system', content: A5_SYSTEM_PROMPT },
            {
              role: 'user',
              content: [
                ...imageContents,
                { type: 'text', text: buildA5UserMessage() },
              ],
            },
          ],
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      setIsTyping(false);
      setTypingLabel(null);
      const msgTime = now();
      setStreamingValidation({ content: '', time: msgTime });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split('\n').filter(l => l.startsWith('data: '))) {
          const data = line.slice(6);
          if (data === '[DONE]') break;
          try {
            const delta = JSON.parse(data).choices?.[0]?.delta?.content;
            if (delta) {
              accumulated += delta;
              setStreamingValidation({ content: accumulated, time: msgTime });
            }
          } catch {}
        }
      }

      setStreamingValidation(null);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: accumulated || 'No validation response received.',
        time: msgTime,
        isValidation: true,
      }]);
    } catch (err) {
      setIsTyping(false);
      setTypingLabel(null);
      setStreamingValidation(null);
      const msg = err?.message === 'NO_KEY'
        ? 'Invoice validation unavailable — check VITE_OPENAI_API_KEY in .env'
        : err?.message?.includes('Failed to fetch')
        ? 'Network error — could not reach OpenAI. Check your internet connection.'
        : err?.message?.includes('FileReader') || err?.name === 'NotReadableError'
        ? 'Could not read PDF — please try a text-based PDF, not a scanned image.'
        : `Invoice validation error: ${err?.message || 'Unknown error'}`;
      setMessages(prev => [...prev, { role: 'assistant', content: msg, time: now(), isError: true }]);
    }
  };

  // ── File picker handler ────────────────────────────────────────────────────
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Please upload a PDF file only.',
        time: now(),
        isError: true,
      }]);
      return;
    }
    setAttachedFile(file);
  };

  // ── Send dispatch (PDF → A5, text → Gemini) ───────────────────────────────
  const handleSend = () => {
    if (attachedFile) {
      validateInvoice(attachedFile);
    } else {
      sendMessage(input);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const saveApiKey = () => {
    if (apiKey.trim()) {
      setShowKeyInput(false);
      setError(null);
    }
  };

  const canSend = (attachedFile || input.trim()) && !isTyping && !streamingValidation;

  return (
    <div className="flex flex-col h-full" style={{ height: 'calc(100vh - 64px)' }}>
      <style>{`@keyframes blink { 0%,100% { opacity:1; } 50% { opacity:0; } }`}</style>

      {/* Header */}
      <div className="flex-shrink-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-navy-600 rounded-xl flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <div>
            <h2 className="text-sm font-bold text-navy-600">TKM Compliance Assistant</h2>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block" />
              Gemini chat · A5 Invoice Validation · May 2026 data
            </div>
          </div>
        </div>
        <button
          onClick={() => setShowKeyInput(s => !s)}
          className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
          </svg>
          API Key
        </button>
      </div>

      {/* API Key panel */}
      {showKeyInput && (
        <div className="flex-shrink-0 bg-amber-50 border-b border-amber-200 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="text-xs font-semibold text-amber-700 mb-1 block">
                Gemini API Key (required for chatbot)
              </label>
              <input
                type="password"
                placeholder="AIzaSy..."
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && saveApiKey()}
                className="w-full text-sm border border-amber-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-amber-300 font-mono"
              />
              <p className="text-xs text-amber-600 mt-1">
                Get your key at <span className="font-mono">aistudio.google.com/apikey</span> · Stored only in this session
              </p>
            </div>
            <button onClick={saveApiKey} className="btn-primary flex-shrink-0 px-4 py-2">
              Save & Use
            </button>
          </div>
          {error && <p className="text-xs text-red-600 mt-2 font-medium">{error}</p>}
        </div>
      )}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-slate-50">
        {messages.map((msg, i) => (
          <Message key={i} message={msg} />
        ))}
        {streamingValidation && (
          <Message message={{ role: 'assistant', ...streamingValidation, isValidation: true, isStreaming: true }} />
        )}
        {isTyping && <TypingIndicator label={typingLabel} />}
        <div ref={messagesEndRef} />
      </div>

      {/* Example chips */}
      <div className="flex-shrink-0 px-6 py-3 bg-white border-t border-slate-100">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <span className="text-xs text-slate-400 font-medium">Try asking:</span>
          {EXAMPLE_QUESTIONS.map((q, i) => (
            <button
              key={i}
              onClick={() => q === PDF_CHIP ? fileInputRef.current?.click() : sendMessage(q)}
              disabled={isTyping || !!streamingValidation}
              className="text-xs bg-slate-100 hover:bg-navy-600 hover:text-white text-slate-600 px-3 py-1.5 rounded-full transition-colors border border-slate-200 hover:border-navy-600 disabled:opacity-50"
            >
              {q.length > 55 ? q.slice(0, 52) + '…' : q}
            </button>
          ))}
        </div>
      </div>

      {/* Input bar */}
      <div className="flex-shrink-0 bg-white border-t border-slate-200 px-6 py-4">
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          className="hidden"
          onChange={handleFileSelect}
        />

        {/* Attachment chip */}
        {attachedFile && (
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-xs bg-teal-50 border border-teal-200 text-teal-700 px-2.5 py-1 rounded-lg font-medium">
              📄 {attachedFile.name}
              <button
                onClick={() => setAttachedFile(null)}
                className="text-teal-400 hover:text-teal-700 font-bold ml-0.5 leading-none"
              >×</button>
            </span>
          </div>
        )}

        <div className="flex items-end gap-3">
          {/* Paperclip */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isTyping || !!streamingValidation}
            title="Upload PDF invoice for GST validation"
            className="w-11 h-11 flex items-center justify-center text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-xl border border-slate-200 transition-colors flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>

          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={attachedFile ? 'Press Enter or Send to validate invoice…' : 'Ask about chassis status, FR exceptions, tax payable, stock levels…'}
              rows={1}
              disabled={!!attachedFile}
              className="w-full text-sm border border-slate-200 rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 pr-12 max-h-32 overflow-y-auto disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-default"
              style={{ lineHeight: '1.5' }}
              onInput={e => {
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
              }}
            />
          </div>

          <button
            onClick={handleSend}
            disabled={!canSend}
            className="w-11 h-11 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-200 text-white rounded-xl flex items-center justify-center transition-colors flex-shrink-0"
          >
            {(isTyping || streamingValidation) ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-2">
          {attachedFile
            ? 'Press Enter to validate · Click × to remove attachment'
            : 'Press Enter to send · Shift+Enter for new line · 📎 paperclip to validate a PDF invoice'}
        </p>
      </div>
    </div>
  );
}
