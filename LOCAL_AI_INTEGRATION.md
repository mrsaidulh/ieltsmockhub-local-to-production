# Local AI Integration Guide for IELTS Practice Platform

This guide explains how to connect your **locally hosted AI models** (e.g., Ollama, vLLM, LM Studio, or local vGPU servers) to power real-time IELTS Speaking & Writing evaluations without incurring external API or SaaS costs.

---

## 1. Overview & Architecture

Currently, the application routes AI diagnostic requests through the Express backend endpoints:
- `POST /api/ai/evaluate-writing` (Writing Task 1 & 2 Scoring)
- `POST /api/ai/evaluate-speaking` (Speaking Band Descriptors & Feedback)
- `POST /api/ai/speaking-examiner` (Live 1-on-1 IELTS Speaking Chatbot)

By replacing or augmenting the backend client in `server.ts`, you can direct these AI prompts to a **zero-cost local LLM server** running on your own hardware or dedicated physical server.

```
┌─────────────────────────┐         ┌─────────────────────────┐         ┌─────────────────────────────────┐
│   React Frontend UI     │  HTTP   │   Node/Express Backend  │  HTTP   │   Local AI Engine               │
│ (Speaking & Scorecards) ├────────►│     (`server.ts`)       ├────────►│  (Ollama / vLLM / LM Studio)    │
└─────────────────────────┘         └─────────────────────────┘         │  `http://localhost:11434`       │
                                                                        └─────────────────────────────────┘
```

---

## 2. Recommended Open-Source Models for IELTS

| Task | Recommended Model | Model Size | VRAM / RAM Required |
| :--- | :--- | :--- | :--- |
| **Writing Assessment** | `qwen2.5:7b-instruct` or `llama3.1:8b` | 7B - 8B | 8 GB VRAM / 16 GB RAM |
| **Speaking Diagnostic** | `deepseek-r1:8b` or `qwen2.5:14b` | 8B - 14B | 12 GB VRAM / 24 GB RAM |
| **Live Conversational Examiner** | `qwen2.5:3b-instruct` or `phi3:mini` | 3B - 4B | 4 GB VRAM / 8 GB RAM (Fast Latency) |

---

## 3. Step-by-Step Setup Guide

### Step A: Install Ollama on your Local Machine or Physical Server
1. Download Ollama from [ollama.com](https://ollama.com/).
2. Pull your chosen instruction-tuned models:
   ```bash
   ollama run qwen2.5:7b-instruct
   ollama run llama3.1:8b
   ```
3. Verify Ollama is running locally on port `11434`:
   ```bash
   curl http://localhost:11434/api/generate -d '{
     "model": "qwen2.5:7b-instruct",
     "prompt": "Hello",
     "stream": false
   }'
   ```

---

### Step B: Code Modification in `server.ts`

To switch from Gemini API to your local Ollama server, update `server.ts` to call Ollama's OpenAI-compatible endpoint or native JSON API:

```typescript
// Example: Connecting Express backend to local Ollama instance
import axios from 'axios';

const OLLAMA_URL = process.env.LOCAL_AI_URL || 'http://localhost:11434/v1/chat/completions';
const LOCAL_MODEL_NAME = process.env.LOCAL_AI_MODEL || 'qwen2.5:7b-instruct';

app.post('/api/ai/evaluate-writing', async (req, res) => {
  try {
    const { prompt, essay, taskType } = req.body || {};

    const systemInstruction = `You are an official IELTS Writing Examiner. Evaluate the essay against Task Response, Coherence & Cohesion, Lexical Resource, and Grammatical Range & Accuracy. Return strict JSON format with band scores (0.0 - 9.0) and feedback.`;

    // Send request to local Ollama server
    const response = await axios.post(OLLAMA_URL, {
      model: LOCAL_MODEL_NAME,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: `Prompt: ${prompt}\n\nEssay:\n${essay}` }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2
    });

    const parsedData = JSON.parse(response.data.choices[0].message.content);

    return res.json({
      success: true,
      data: {
        ...parsedData,
        evaluatorType: 'Local AI Server',
        evaluatorName: `Local ${LOCAL_MODEL_NAME} Engine`,
        evaluatedAt: new Date().toISOString().split('T')[0]
      }
    });
  } catch (err: any) {
    console.error('Local AI Evaluation Error:', err.message);
    return res.status(500).json({ success: false, error: 'Local AI processing failed.' });
  }
});
```

---

## 4. Hardware Requirements for Self-Hosting

### Option 1: Local PC / Workstation (Zero Monthly Cost)
- **CPU**: AMD Ryzen 5/7 or Intel i5/i7 (10th Gen+)
- **GPU**: NVIDIA RTX 3060 (12GB VRAM) or RTX 4060 Ti (16GB VRAM)
- **RAM**: 32 GB DDR4/DDR5
- **Storage**: 500 GB NVMe SSD

### Option 2: Apple Silicon Mac
- **Mac Mini / MacBook Pro** with M1/M2/M3 Chip
- **Unified Memory**: 16 GB - 36 GB (Shared CPU/GPU memory provides excellent local LLM speed)

---

## 5. Exposing Local AI to Remote Web Traffic

If your web application is hosted on Cloud Run or a VPS while your AI engine runs on a local PC in Bangladesh:

1. **Cloudflare Tunnel (Recommended)**: Free, secure HTTPS tunnel exposing `localhost:11434`.
   ```bash
   cloudflared tunnel --url http://localhost:11434
   ```
2. **Tailscale**: Private mesh VPN connecting your web server directly to your local PC.
3. **Environment Variable Configuration**: Set `LOCAL_AI_URL` in your `.env` file to your Cloudflare tunnel domain:
   ```env
   LOCAL_AI_URL=https://your-custom-tunnel.trycloudflare.com/v1/chat/completions
   ```

---

## 6. Summary Checklist

- [x] Web Speech API integrated in client browser for zero-cost speech-to-text.
- [x] SpeechSynthesis API integrated for zero-cost text-to-speech audio examiner responses.
- [x] Express backend structured with `/api/ai/*` endpoints ready for API proxying or local model swapping.
- [ ] Install Ollama / LM Studio on local hardware.
- [ ] Configure `LOCAL_AI_URL` environment variable.
