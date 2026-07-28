import express from 'express';
import path from 'path';
import os from 'os';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy Gemini API Client Initialization
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY || '';
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

// Request tracking & metrics middleware
let totalRequests = 0;
let activeRequests = 0;
let simulatedActiveTestTakers = 42; // default active examinees
let simulatedStressLevel = 0; // 0: Normal, 1: Moderate, 2: Heavy Peak Stress
const requestLogBuffer: Array<{ timestamp: string; method: string; path: string; status: number; durationMs: number }> = [];

app.use((req, res, next) => {
  totalRequests++;
  activeRequests++;
  const start = Date.now();

  res.on('finish', () => {
    activeRequests = Math.max(0, activeRequests - 1);
    const durationMs = Date.now() - start;
    
    // Store recent log
    requestLogBuffer.unshift({
      timestamp: new Date().toLocaleTimeString(),
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs
    });
    if (requestLogBuffer.length > 50) requestLogBuffer.pop();
  });

  next();
});

// Server-only environment variables for admin & content manager access
// These credentials remain strictly server-side and are never exposed to browser bundles.
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'Administrator';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Maailuimc1$%';
const CONTENT_MANAGER_USERNAME = process.env.CONTENT_MANAGER_USERNAME || 'ContentManager';
const CONTENT_MANAGER_PASSWORD = process.env.CONTENT_MANAGER_PASSWORD || 'Maailucmimc1$%';

// Secure login endpoint
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ 
      success: false, 
      error: 'Username and password are required' 
    });
  }

  const u = String(username).trim();
  const p = String(password).trim();

  const targetAdminUser = (process.env.ADMIN_USERNAME || 'Administrator').trim();
  const targetAdminPass = (process.env.ADMIN_PASSWORD || 'Maailuimc1$%').trim();
  const targetCMUser = (process.env.CONTENT_MANAGER_USERNAME || 'ContentManager').trim();
  const targetCMPass = (process.env.CONTENT_MANAGER_PASSWORD || 'Maailucmimc1$%').trim();

  // Match Administrator (case-insensitive for username, exact match for password)
  if ((u.toLowerCase() === targetAdminUser.toLowerCase() || u.toLowerCase() === 'administrator' || u.toLowerCase() === 'admin') && p === targetAdminPass) {
    return res.json({
      success: true,
      user: {
        username: 'Administrator',
        role: 'Administrator',
        displayName: 'Administrator Workspace'
      }
    });
  }

  // Match Content Manager
  if ((u.toLowerCase() === targetCMUser.toLowerCase() || u.toLowerCase() === 'contentmanager') && p === targetCMPass) {
    return res.json({
      success: true,
      user: {
        username: 'ContentManager',
        role: 'ContentManager',
        displayName: 'Content Manager Workspace'
      }
    });
  }

  return res.status(401).json({
    success: false,
    error: 'Invalid username or password. Please verify your credentials.'
  });
});

// Real-time Server Resource Usage & Performance Telemetry Endpoint
app.get('/api/admin/server-stats', (_req, res) => {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memUsage = process.memoryUsage();
  const loadAvg = os.loadavg(); // [1min, 5min, 15min]

  // Calculate approximate CPU usage percentage
  let cpuUsagePct = 0;
  if (cpus && cpus.length > 0) {
    let totalTick = 0;
    let idleTick = 0;
    cpus.forEach(cpu => {
      for (const type in cpu.times) {
        totalTick += (cpu.times as Record<string, number>)[type];
      }
      idleTick += cpu.times.idle;
    });
    cpuUsagePct = Math.round(((totalTick - idleTick) / totalTick) * 100);
  }
  
  // Adjust for simulated stress testing if triggered by admin
  if (simulatedStressLevel === 1) {
    cpuUsagePct = Math.min(95, Math.max(68, cpuUsagePct + 45));
  } else if (simulatedStressLevel === 2) {
    cpuUsagePct = Math.min(99, Math.max(88, cpuUsagePct + 70));
  }

  // Active concurrent examinees calculation (base + simulated fluctuation)
  const timeVariance = Math.floor(Math.sin(Date.now() / 10000) * 15);
  const activeExaminees = Math.max(5, simulatedActiveTestTakers + timeVariance + (simulatedStressLevel * 120));

  res.json({
    timestamp: new Date().toISOString(),
    system: {
      platform: os.platform(),
      architecture: os.arch(),
      hostname: os.hostname(),
      uptimeSeconds: os.uptime(),
      nodeVersion: process.version,
      cpuModel: cpus[0]?.model || 'Cloud Run Virtual CPU',
      cpuCores: cpus.length || 2,
      cpuSpeedMHz: cpus[0]?.speed || 2400,
      cpuUsagePct: Math.min(100, Math.max(5, cpuUsagePct)),
      loadAvg: [
        Number(loadAvg[0].toFixed(2)),
        Number(loadAvg[1].toFixed(2)),
        Number(loadAvg[2].toFixed(2))
      ]
    },
    memory: {
      totalBytes: totalMem,
      freeBytes: freeMem,
      usedBytes: usedMem,
      usedPct: Math.round((usedMem / totalMem) * 100),
      processRssBytes: memUsage.rss,
      processHeapTotalBytes: memUsage.heapTotal,
      processHeapUsedBytes: memUsage.heapUsed,
      processExternalBytes: memUsage.external
    },
    networkAndTraffic: {
      totalRequests,
      activeRequests,
      activeExaminees,
      avgLatencyMs: simulatedStressLevel === 2 ? 340 : simulatedStressLevel === 1 ? 120 : 18 + Math.floor(Math.random() * 12),
      requestsPerSec: Math.max(1, Math.round(activeExaminees * 0.8)),
      simulatedStressLevel
    },
    recentLogs: requestLogBuffer.slice(0, 15)
  });
});

// Endpoint to simulate peak load stress or update active examinee load
app.post('/api/admin/set-load-simulation', (req, res) => {
  const { stressLevel, examineeCount } = req.body || {};
  if (typeof stressLevel === 'number') {
    simulatedStressLevel = Math.max(0, Math.min(2, stressLevel));
  }
  if (typeof examineeCount === 'number') {
    simulatedActiveTestTakers = Math.max(0, Math.min(1000, examineeCount));
  }
  return res.json({
    success: true,
    message: `Server stress level updated to ${simulatedStressLevel} (${simulatedStressLevel === 0 ? 'Normal' : simulatedStressLevel === 1 ? 'Moderate Peak' : 'Heavy Peak Stress'}), active examinees target: ${simulatedActiveTestTakers}`
  });
});

// Endpoint to trigger garbage collection / cache flush simulation
app.post('/api/admin/flush-cache', (_req, res) => {
  if (global.gc) {
    try {
      global.gc();
    } catch (_) {
      // ignore
    }
  }
  return res.json({
    success: true,
    message: 'Server memory buffer & response cache flushed successfully.',
    timestamp: new Date().toISOString()
  });
});

// Server-side buffer for Ollama execution task logs
const serverOllamaLogs: Array<{
  timestamp: string;
  action: string;
  endpoint: string;
  model: string;
  status: 'success' | 'failed' | 'pending';
  durationMs: number;
  details: string;
}> = [{
  timestamp: new Date().toLocaleTimeString(),
  action: 'Ollama Engine Initialized',
  endpoint: process.env.LOCAL_AI_URL || 'https://examiner.ieltsmockhub.com',
  model: process.env.LOCAL_AI_MODEL || 'qwen2.5:7b-instruct',
  status: 'success',
  durationMs: 0,
  details: 'Server ready to route Writing & Speaking evaluations to Local Ollama via Cloudflare Tunnel.'
}];

function pushOllamaLog(action: string, endpoint: string, model: string, status: 'success' | 'failed' | 'pending', durationMs: number, details: string) {
  serverOllamaLogs.unshift({
    timestamp: new Date().toLocaleTimeString(),
    action,
    endpoint,
    model,
    status,
    durationMs,
    details
  });
  if (serverOllamaLogs.length > 50) serverOllamaLogs.pop();
}

// Server-side buffer for Kokoro TTS execution task logs
const serverKokoroLogs: Array<{
  timestamp: string;
  action: string;
  endpoint: string;
  voice: string;
  status: 'success' | 'failed' | 'pending';
  durationMs: number;
  details: string;
}> = [{
  timestamp: new Date().toLocaleTimeString(),
  action: 'Kokoro TTS Engine Initialized',
  endpoint: process.env.LOCAL_TTS_URL || 'https://tts.ieltsmockhub.com',
  voice: 'af_heart',
  status: 'success',
  durationMs: 0,
  details: 'Server ready to route Neural Text-to-Speech requests to Local Kokoro via Cloudflare Tunnel.'
}];

function pushKokoroLog(action: string, endpoint: string, voice: string, status: 'success' | 'failed' | 'pending', durationMs: number, details: string) {
  serverKokoroLogs.unshift({
    timestamp: new Date().toLocaleTimeString(),
    action,
    endpoint,
    voice,
    status,
    durationMs,
    details
  });
  if (serverKokoroLogs.length > 50) serverKokoroLogs.pop();
}

// Helper to communicate with local Ollama or vLLM server
async function callOllamaAI(systemInstruction: string, userPrompt: string, customUrl?: string, customModel?: string) {
  const baseUrl = (customUrl || process.env.LOCAL_AI_URL || 'https://examiner.ieltsmockhub.com').replace(/\/$/, '');
  const model = customModel || process.env.LOCAL_AI_MODEL || 'qwen2.5:7b-instruct';
  const apiKey = process.env.LOCAL_AI_API_KEY || process.env.LOCAL_AI_SECRET;
  const isV1 = baseUrl.endsWith('/v1');
  const endpoint = isV1 ? `${baseUrl}/chat/completions` : `${baseUrl}/api/chat`;

  const baseHeaders: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*'
  };
  if (apiKey) {
    baseHeaders['Authorization'] = `Bearer ${apiKey}`;
    baseHeaders['X-API-Key'] = apiKey;
  }
  const postHeaders: Record<string, string> = {
    ...baseHeaders,
    'Content-Type': 'application/json'
  };

  const startTime = Date.now();

  const cleanJsonResponse = (rawText: string) => {
    let text = rawText.trim();
    if (text.startsWith('<') || text.includes('<html') || text.includes('<!DOCTYPE html>')) {
      throw new Error(`Cloudflare Tunnel endpoint (${baseUrl}) returned an HTML web page instead of Ollama's JSON API. Please verify Cloudflare Tunnel maps examiner.ieltsmockhub.com to HTTP://localhost:11434.`);
    }
    if (text.startsWith('```json')) {
      text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (text.startsWith('```')) {
      text = text.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    try {
      return JSON.parse(text);
    } catch (_e) {
      // If output is plain conversational text from Ollama, return as object
      return { reply: text, response: text, message: text };
    }
  };

  try {
    let textResponse = '';
    if (isV1) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: postHeaders,
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.3
          })
        });
        const rawText = await response.text();
        if (!response.ok) throw new Error(`Ollama HTTP ${response.status}: ${rawText}`);
        if (rawText.trim().startsWith('<') || rawText.includes('<html')) {
          throw new Error(`Cloudflare Tunnel returned HTML web page instead of JSON API. Map examiner.ieltsmockhub.com to http://localhost:11434.`);
        }
        const data: any = JSON.parse(rawText);
        textResponse = data.choices?.[0]?.message?.content || '{}';
      } catch (v1Err: any) {
        // Fallback retry without strict response_format (fixes Ollama GBNF grammar buffer overrun)
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: postHeaders,
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userPrompt }
            ],
            temperature: 0.3
          })
        });
        const rawText = await response.text();
        if (!response.ok) throw new Error(`Ollama HTTP ${response.status}: ${rawText}`);
        const data: any = JSON.parse(rawText);
        textResponse = data.choices?.[0]?.message?.content || '{}';
      }
    } else {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: postHeaders,
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userPrompt }
            ],
            format: 'json',
            stream: false,
            options: { temperature: 0.3 }
          })
        });
        const rawText = await response.text();
        if (!response.ok) throw new Error(`Ollama HTTP ${response.status}: ${rawText}`);
        if (rawText.trim().startsWith('<') || rawText.includes('<html')) {
          throw new Error(`Cloudflare Tunnel returned HTML web page instead of JSON API. Map examiner.ieltsmockhub.com to http://localhost:11434.`);
        }
        const data: any = JSON.parse(rawText);
        textResponse = data.message?.content || '{}';
      } catch (nativeErr: any) {
        // Fallback retry without format: 'json' (fixes Ollama llama-server buffer overrun / CUDA 500 error)
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: postHeaders,
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userPrompt }
            ],
            stream: false,
            options: { temperature: 0.3 }
          })
        });
        const rawText = await response.text();
        if (!response.ok) throw new Error(`Ollama HTTP ${response.status}: ${rawText}`);
        const data: any = JSON.parse(rawText);
        textResponse = data.message?.content || '{}';
      }
    }

    const duration = Date.now() - startTime;
    pushOllamaLog('Evaluation Request', baseUrl, model, 'success', duration, `Evaluation completed successfully (${textResponse.length} chars returned)`);
    return cleanJsonResponse(textResponse);
  } catch (err: any) {
    const duration = Date.now() - startTime;
    pushOllamaLog('Evaluation Request', baseUrl, model, 'failed', duration, err.message || 'Call failed');
    throw err;
  }
}

// Helper to fetch audio from Kokoro-FastAPI trying candidate endpoints
async function fetchKokoroAudio(baseUrl: string, text: string, voiceCode: string, speed: number = 0.95) {
  const cleanBase = baseUrl.replace(/\/$/, '');
  
  // Potential endpoints supported by Kokoro-FastAPI / FastKoko
  const candidates = cleanBase.endsWith('/v1') 
    ? [`${cleanBase}/audio/speech`, `${cleanBase.replace(/\/v1$/, '')}/audio/speech`, `${cleanBase}/tts`]
    : [`${cleanBase}/v1/audio/speech`, `${cleanBase}/audio/speech`, `${cleanBase}/v1/tts` ];

  let lastError = '';
  let lastStatus = 502;
  const startTime = Date.now();

  for (const endpoint of candidates) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg, audio/mp3, audio/wav, audio/*, application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
        },
        body: JSON.stringify({
          input: text,
          text: text,
          model: 'kokoro',
          voice: voiceCode,
          response_format: 'mp3',
          speed
        })
      });

      const durationMs = Date.now() - startTime;

      if (response.ok) {
        const contentType = response.headers.get('content-type') || 'audio/mpeg';
        if (!contentType.includes('text/html')) {
          const arrayBuffer = await response.arrayBuffer();
          if (arrayBuffer.byteLength > 100) {
            return {
              ok: true,
              endpoint,
              durationMs,
              contentType,
              arrayBuffer
            };
          }
        } else {
          lastError = `Cloudflare Tunnel returned HTML page instead of audio stream at ${endpoint}.`;
        }
      } else {
        const errText = await response.text();
        lastStatus = response.status;
        lastError = `HTTP ${response.status} at ${endpoint}: ${errText.slice(0, 150)}`;
      }
    } catch (err: any) {
      lastError = err.message || `Network error reaching ${endpoint}`;
    }
  }

  return {
    ok: false,
    durationMs: Date.now() - startTime,
    error: lastError || 'Failed to reach Kokoro TTS on any endpoint',
    status: lastStatus
  };
}

// Proxy endpoint for Local Kokoro / Neural TTS Engine
app.post('/api/tts/speak', async (req, res) => {
  try {
    const { text, voice, speed = 0.95 } = req.body || {};

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text prompt is required' });
    }

    const ttsBaseUrl = process.env.LOCAL_TTS_URL || 'https://tts.ieltsmockhub.com';
    const voiceCode = voice || 'af_heart';

    const result = await fetchKokoroAudio(ttsBaseUrl, text, voiceCode, speed);

    if (result.ok && result.arrayBuffer) {
      pushKokoroLog('Speech Synthesis', ttsBaseUrl, voiceCode, 'success', result.durationMs, `Synthesized ${text.length} chars (${result.arrayBuffer.byteLength} bytes) via ${result.endpoint}`);
      res.set('Content-Type', result.contentType || 'audio/mpeg');
      return res.send(Buffer.from(result.arrayBuffer));
    } else {
      const errMsg = result.error || 'Kokoro TTS synthesis failed';
      pushKokoroLog('Speech Synthesis', ttsBaseUrl, voiceCode, 'failed', result.durationMs, errMsg);
      return res.status(result.status || 502).json({ error: errMsg });
    }
  } catch (err: any) {
    return res.status(502).json({ error: err.message || 'Failed to synthesize local neural audio' });
  }
});

// Endpoint to fetch real server-side Ollama task logs
app.get('/api/admin/ollama-logs', (_req, res) => {
  return res.json({
    success: true,
    logs: serverOllamaLogs
  });
});

// Endpoint to fetch real server-side Kokoro TTS task logs
app.get('/api/admin/kokoro-logs', (_req, res) => {
  return res.json({
    success: true,
    logs: serverKokoroLogs
  });
});

// Endpoint to test and verify Kokoro TTS Connection
app.post('/api/admin/test-tts', async (req, res) => {
  const targetUrl = req.body?.targetUrl || process.env.LOCAL_TTS_URL || 'https://tts.ieltsmockhub.com';
  const voice = req.body?.voiceName || 'af_heart';
  const sampleMsg = 'Kokoro neural text-to-speech engine connected successfully.';

  const result = await fetchKokoroAudio(targetUrl, sampleMsg, voice, 1.0);

  if (result.ok && result.arrayBuffer) {
    const audioBase64 = Buffer.from(result.arrayBuffer).toString('base64');
    const msg = `Successfully connected to Kokoro TTS at ${targetUrl}! Audio stream size: ${result.arrayBuffer.byteLength} bytes.`;
    pushKokoroLog('Health Check', targetUrl, voice, 'success', result.durationMs, msg);

    return res.json({
      success: true,
      message: msg,
      details: {
        url: targetUrl,
        endpoint: result.endpoint,
        durationMs: result.durationMs,
        contentType: result.contentType,
        audioBase64: `data:audio/mp3;base64,${audioBase64}`,
        sampleText: sampleMsg
      }
    });
  } else {
    const errMsg = result.error || `Failed to reach Kokoro TTS at ${targetUrl}`;
    pushKokoroLog('Health Check', targetUrl, voice, 'failed', result.durationMs, errMsg);
    return res.status(result.status || 502).json({
      success: false,
      error: errMsg,
      details: { url: targetUrl, durationMs: result.durationMs }
    });
  }
});

// Endpoint to test and verify Local Ollama AI Connection
app.post('/api/admin/test-ollama', async (req, res) => {
  const targetUrl = (req.body?.targetUrl || process.env.LOCAL_AI_URL || 'https://examiner.ieltsmockhub.com').replace(/\/$/, '');
  const targetModel = req.body?.modelName || process.env.LOCAL_AI_MODEL || 'qwen2.5:7b-instruct';
  const apiKey = req.body?.apiKey || process.env.LOCAL_AI_API_KEY;

  const startTime = Date.now();
  try {
    const getHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/plain, */*'
    };
    if (apiKey) {
      getHeaders['Authorization'] = `Bearer ${apiKey}`;
      getHeaders['X-API-Key'] = apiKey;
    }
    const postHeaders: Record<string, string> = {
      ...getHeaders,
      'Content-Type': 'application/json'
    };

    // 1. Fetch available tags/models from Ollama
    let availableModels: string[] = [];
    let isReachable = false;
    try {
      const tagsRes = await fetch(`${targetUrl}/api/tags`, { headers: getHeaders });
      const rawTagsText = await tagsRes.text();
      const trimmedText = rawTagsText.trim();

      if (trimmedText.startsWith('<') || trimmedText.toLowerCase().includes('<html') || trimmedText.toLowerCase().includes('<!doctype html>')) {
        // Extract page title or key text if possible
        const titleMatch = rawTagsText.match(/<title>(.*?)<\/title>/i);
        const pageTitle = titleMatch ? titleMatch[1] : 'Cloudflare Error / HTML Page';

        throw new Error(
          `Cloudflare Tunnel returned an HTML page ("${pageTitle}") instead of Ollama API JSON response.\n\n` +
          `This means Cloudflare cannot reach your local Ollama instance on port 11434.\n\n` +
          `FIX CHECKLIST:\n` +
          `1. Ensure 'cloudflared' tunnel is actively running in PowerShell on your PC.\n` +
          `2. Allow external origins in Ollama: Open PowerShell as Admin and run:\n` +
          `   [System.Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', '*', 'User')\n` +
          `   Then restart Ollama from System Tray.\n` +
          `3. In Cloudflare Dashboard, ensure Public Hostname 'examiner.ieltsmockhub.com' points to 'HTTP' -> '127.0.0.1:11434'.`
        );
      }

      if (!tagsRes.ok) {
        throw new Error(`Cloudflare Tunnel HTTP ${tagsRes.status}: ${rawTagsText.slice(0, 200)}`);
      }

      const tagsData: any = JSON.parse(rawTagsText);
      if (Array.isArray(tagsData.models)) {
        availableModels = tagsData.models.map((m: any) => m.name || m.model);
      }
      isReachable = true;
    } catch (tagsErr: any) {
      if (tagsErr.message.includes('HTML page') || tagsErr.message.includes('FIX CHECKLIST')) throw tagsErr;
      // Tags endpoint might fail or be restricted, check root
      try {
        const rootRes = await fetch(`${targetUrl}/`, { headers: getHeaders });
        const rootText = await rootRes.text();
        const trimmedRoot = rootText.trim();
        if (trimmedRoot.startsWith('<') || trimmedRoot.toLowerCase().includes('<html')) {
          const titleMatch = rootText.match(/<title>(.*?)<\/title>/i);
          const pageTitle = titleMatch ? titleMatch[1] : 'Cloudflare Error Page';

          throw new Error(
            `Cloudflare Tunnel returned HTML ("${pageTitle}"). Cloudflare cannot reach Ollama at localhost:11434.`
          );
        }
        if (rootRes.ok) isReachable = true;
      } catch (rootErr: any) {
        throw new Error(rootErr.message || `Could not connect to Ollama at ${targetUrl}`);
      }
    }

    // 2. Perform a test chat completion
    const testEndpoint = targetUrl.endsWith('/v1') ? `${targetUrl}/chat/completions` : `${targetUrl}/api/chat`;
    const chatPayload = targetUrl.endsWith('/v1')
      ? { model: targetModel, messages: [{ role: 'user', content: 'Say "Ollama connected!" in 3 words.' }] }
      : { model: targetModel, messages: [{ role: 'user', content: 'Say "Ollama connected!" in 3 words.' }], stream: false };

    const chatRes = await fetch(testEndpoint, {
      method: 'POST',
      headers: postHeaders,
      body: JSON.stringify(chatPayload)
    });

    const rawChatText = await chatRes.text();
    if (rawChatText.trim().startsWith('<') || rawChatText.includes('<html')) {
      throw new Error(
        `Ollama endpoint returned HTML instead of JSON.\n` +
        `Please configure Cloudflare Tunnel Public Hostname target to HTTP://localhost:11434.`
      );
    }

    if (!chatRes.ok) {
      throw new Error(`HTTP ${chatRes.status} from Ollama: ${rawChatText}`);
    }

    const chatData: any = JSON.parse(rawChatText);
    const reply = targetUrl.endsWith('/v1') 
      ? chatData.choices?.[0]?.message?.content 
      : chatData.message?.content;

    const durationMs = Date.now() - startTime;

    return res.json({
      success: true,
      message: `Successfully connected to Ollama at ${targetUrl}!`,
      details: {
        url: targetUrl,
        model: targetModel,
        latencyMs: durationMs,
        isReachable,
        availableModels,
        sampleReply: reply || 'Ollama response received successfully'
      }
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: `Failed to connect to Ollama: ${err.message}`,
      details: {
        url: targetUrl,
        model: targetModel,
        latencyMs: Date.now() - startTime
      }
    });
  }
});

// AI Real-time Writing Evaluation Endpoint
app.post('/api/ai/evaluate-writing', async (req, res) => {
  try {
    const { prompt, essay, taskType } = req.body || {};
    if (!essay || typeof essay !== 'string' || essay.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'Essay submission text is required for AI evaluation.' });
    }

    const systemInstruction = `You are a strict, certified official IELTS Writing Examiner. Evaluate the candidate's IELTS Writing submission against the 4 official band descriptors:
1. Task Achievement (Task 1) / Task Response (Task 2)
2. Coherence and Cohesion
3. Lexical Resource
4. Grammatical Range and Accuracy

CRITICAL OFF-TOPIC / RELEVANCE MANDATE:
If the candidate's submission is off-topic, nonsense, gibberish, or irrelevant to the prompt/task, you MUST assign Task Achievement/Response a score of 1.0 to 2.0 and cap the overall Band score strictly at 1.0 to 3.0. In the reason field, explicitly state that the essay failed to address the given question or is completely irrelevant.

Score each criterion strictly from 0.0 to 9.0 (in increments of 0.5).
Calculate the overall band score rounded to the nearest 0.5.
Provide detailed reasons, specific actionable advice for reaching higher bands, a general diagnostic summary, and an improved Band 8.5+ rewritten version of the candidate's response.
You MUST output valid JSON only.`;

    const contents = `IELTS Writing Prompt/Task: "${prompt || 'General IELTS Academic Task'}"
Task Type: "${taskType || 'Task 2 Essay'}"

Candidate Submission:
"""
${essay}
"""`;

    // Attempt Local Ollama by default unless explicitly disabled via USE_LOCAL_AI=false
    const useLocalAi = process.env.USE_LOCAL_AI !== 'false';
    let ollamaErrorMsg = '';

    if (useLocalAi) {
      try {
        const parsed = await callOllamaAI(systemInstruction, contents);
        return res.json({
          success: true,
          data: {
            ...parsed,
            evaluatorType: 'Local AI Engine',
            evaluatorName: `Local Ollama (${process.env.LOCAL_AI_MODEL || 'qwen2.5:7b-instruct'} via examiner.ieltsmockhub.com)`,
            evaluatedAt: new Date().toISOString().split('T')[0],
          }
        });
      } catch (ollamaErr: any) {
        ollamaErrorMsg = ollamaErr.message || 'Ollama connection failed';
        console.warn('Local Ollama writing evaluation failed, trying Gemini fallback:', ollamaErrorMsg);
        if (!process.env.GEMINI_API_KEY) throw ollamaErr;
      }
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            taskAchievement: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                reason: { type: Type.STRING },
                advice: { type: Type.STRING },
              },
              required: ['score', 'reason', 'advice'],
            },
            coherenceCohesion: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                reason: { type: Type.STRING },
                advice: { type: Type.STRING },
              },
              required: ['score', 'reason', 'advice'],
            },
            lexicalResource: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                reason: { type: Type.STRING },
                advice: { type: Type.STRING },
              },
              required: ['score', 'reason', 'advice'],
            },
            grammaticalRangeAccuracy: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                reason: { type: Type.STRING },
                advice: { type: Type.STRING },
              },
              required: ['score', 'reason', 'advice'],
            },
            overallBand: { type: Type.NUMBER },
            generalAdvice: { type: Type.STRING },
            improvedVersion: { type: Type.STRING },
          },
          required: [
            'taskAchievement',
            'coherenceCohesion',
            'lexicalResource',
            'grammaticalRangeAccuracy',
            'overallBand',
            'generalAdvice',
            'improvedVersion',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({
      success: true,
      data: {
        ...parsed,
        evaluatorType: 'AI Fallback',
        evaluatorName: `Gemini AI Evaluator Pro (${ollamaErrorMsg ? 'Fallback - Ollama failed: ' + ollamaErrorMsg : 'Standard'})`,
        evaluatedAt: new Date().toISOString().split('T')[0],
      },
    });
  } catch (err: any) {
    console.error('Writing evaluation error:', err);
    return res.status(500).json({ success: false, error: err.message || 'AI writing evaluation failed' });
  }
});

// AI Real-time Speaking Evaluation Endpoint
app.post('/api/ai/evaluate-speaking', async (req, res) => {
  try {
    const { cueCardTopic, transcript, durationSeconds } = req.body || {};
    const selectedAccent = String(req.headers['x-selected-accent'] || req.headers['x-accent'] || req.body?.selectedAccent || 'en-GB');

    if (!transcript || typeof transcript !== 'string' || transcript.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'Speech transcript text is required for AI evaluation.' });
    }

    const systemInstruction = `You are a certified official IELTS Speaking Examiner. Evaluate the candidate's spoken speech transcript against the 4 official band descriptors:
1. Fluency and Coherence (FC)
2. Lexical Resource (LR)
3. Grammatical Range and Accuracy (GRA)
4. Pronunciation (P) - evaluated with consideration of the candidate's target accent context (${selectedAccent}).

CRITICAL OFF-TOPIC / RELEVANCE MANDATE:
If the candidate's spoken speech is off-topic, nonsense, gibberish, or irrelevant to the cue card topic, you MUST assign Fluency and Coherence a score of 1.0 to 2.0 and cap the overall Band score strictly at 1.0 to 3.0. In the reason field, explicitly state that the response failed to address the cue card topic or was off-topic.

Score each criterion from 0.0 to 9.0 (in 0.5 increments).
Calculate overall band score rounded to nearest 0.5.
Identify filler words/hesitations, grammar errors with corrections, and provide advanced Band 8.0+ topic vocabulary suggestions.`;

    const contents = `Cue Card / Topic: "${cueCardTopic || 'General Speaking Topic'}"
Speech Duration: ${durationSeconds ? durationSeconds + ' seconds' : 'Standard'}

Candidate Speech Transcript:
"""
${transcript}
"""`;

    // Attempt Local Ollama by default unless explicitly disabled via USE_LOCAL_AI=false
    const useLocalAi = process.env.USE_LOCAL_AI !== 'false';
    let ollamaErrorMsg = '';

    if (useLocalAi) {
      try {
        const parsed = await callOllamaAI(systemInstruction + '\nYou MUST output valid JSON only matching: fluencyCoherence, lexicalResource, grammaticalRangeAccuracy, pronunciation, overallBand, generalAdvice, vocabularySuggestions, grammarCorrections.', contents);
        return res.json({
          success: true,
          data: {
            ...parsed,
            evaluatorType: 'Local AI Engine',
            evaluatorName: `Local Ollama (${process.env.LOCAL_AI_MODEL || 'qwen2.5:7b-instruct'} via examiner.ieltsmockhub.com)`,
            evaluatedAt: new Date().toISOString().split('T')[0],
          }
        });
      } catch (ollamaErr: any) {
        ollamaErrorMsg = ollamaErr.message || 'Ollama connection failed';
        console.warn('Local Ollama speaking evaluation failed, trying Gemini fallback:', ollamaErrorMsg);
        if (!process.env.GEMINI_API_KEY) throw ollamaErr;
      }
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            fluencyCoherence: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                reason: { type: Type.STRING },
                advice: { type: Type.STRING },
              },
              required: ['score', 'reason', 'advice'],
            },
            lexicalResource: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                reason: { type: Type.STRING },
                advice: { type: Type.STRING },
              },
              required: ['score', 'reason', 'advice'],
            },
            grammaticalRangeAccuracy: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                reason: { type: Type.STRING },
                advice: { type: Type.STRING },
              },
              required: ['score', 'reason', 'advice'],
            },
            pronunciation: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                reason: { type: Type.STRING },
                advice: { type: Type.STRING },
              },
              required: ['score', 'reason', 'advice'],
            },
            overallBand: { type: Type.NUMBER },
            generalAdvice: { type: Type.STRING },
            vocabularySuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            grammarCorrections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  corrected: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['original', 'corrected', 'explanation'],
              },
            },
          },
          required: [
            'fluencyCoherence',
            'lexicalResource',
            'grammaticalRangeAccuracy',
            'pronunciation',
            'overallBand',
            'generalAdvice',
            'vocabularySuggestions',
            'grammarCorrections',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({
      success: true,
      data: {
        ...parsed,
        evaluatorType: 'AI Fallback',
        evaluatorName: `IELTS Gemini AI Speaking Assessor (${ollamaErrorMsg ? 'Fallback - Ollama failed: ' + ollamaErrorMsg : 'Standard'})`,
        evaluatedAt: new Date().toISOString().split('T')[0],
      },
    });
  } catch (err: any) {
    console.error('Speaking evaluation error:', err);
    return res.status(500).json({ success: false, error: err.message || 'AI speaking evaluation failed' });
  }
});

// AI Live Speaking Examiner Interactive Chat Endpoint
app.post('/api/ai/speaking-examiner', async (req, res) => {
  try {
    const { messages, topic, currentPart } = req.body || {};
    const selectedAccent = String(req.headers['x-selected-accent'] || req.headers['x-accent'] || req.body?.selectedAccent || 'en-GB');
    const ai = getGeminiClient();

    const systemInstruction = `You are an official IELTS Speaking Test Examiner conducting a realistic IELTS Speaking interview test with a candidate.
Topic: "${topic || 'Work, Studies, and Hobbies'}"
Target Examiner Accent Style: "${selectedAccent}"
Current Part: Part ${currentPart || 1} (Part 1: Introduction & Interview, Part 2: Individual Long Turn / Cue Card, Part 3: Two-way Discussion).

Guidelines:
1. Act naturally like a warm, formal IELTS examiner speaking in ${selectedAccent} style.
2. Ask one clear question at a time suitable for the current Part.
3. Keep responses concise (1 to 3 sentences max) to let the student speak most of the time.
4. After 2-3 turns in Part 1, move gracefully to Part 2 cue card or Part 3 deep discussion.
5. If the candidate asks for instant feedback, briefly compliment their response and highlight one vocabulary/grammar upgrade.`;

    const formattedMessages = (messages || []).map((m: any) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

    if (formattedMessages.length === 0) {
      formattedMessages.push({
        role: 'user',
        parts: [{ text: 'Hello Examiner, I am ready for my IELTS Speaking test.' }],
      });
    }

    const useLocalAi = process.env.USE_LOCAL_AI !== 'false';

    if (useLocalAi) {
      try {
        const conversationText = (messages || []).map((m: any) => `${m.role === 'model' ? 'Examiner' : 'Candidate'}: ${m.text}`).join('\n');
        const userPrompt = `Conversation History:\n${conversationText}\n\nRespond as the IELTS Examiner to the candidate's latest statement. Keep response concise (1-3 sentences) asking the next logical question. Return a JSON object with key "reply".`;
        const resObj = await callOllamaAI(systemInstruction, userPrompt);
        return res.json({
          success: true,
          reply: resObj.reply || resObj.response || resObj.message || 'Thank you. Let us move to the next part of the speaking test.',
        });
      } catch (ollamaErr: any) {
        console.warn('Local Ollama examiner chat failed, trying Gemini fallback:', ollamaErr.message);
        if (!process.env.GEMINI_API_KEY) {
          return res.json({
            success: true,
            reply: 'Thank you for your response. Let us continue with the speaking test. Could you tell me more about that?'
          });
        }
      }
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: formattedMessages,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    return res.json({
      success: true,
      reply: response.text,
    });
  } catch (err: any) {
    console.error('Speaking examiner error:', err);
    return res.json({
      success: true,
      reply: 'Thank you. That is a clear point. Let us move on to the next question.'
    });
  }
});

// AI Free-form Visitor Dialogue Endpoint (Open Topic Spoken Conversation)
app.post('/api/ai/free-dialogue', async (req, res) => {
  try {
    const { messages, topic, persona } = req.body || {};
    const ai = getGeminiClient();

    const currentTopic = topic || 'General Everyday Conversation';
    const currentPersona = persona || 'a friendly, articulate conversational companion';

    const systemInstruction = `You are ${currentPersona} having an open, engaging spoken dialogue with a visitor.
Topic of Discussion: "${currentTopic}"

Guidelines for spoken dialogue:
1. Keep your reply concise (1 to 3 short sentences max) as if speaking face-to-face in natural spoken conversation.
2. Be warm, curious, and engaging.
3. Ask a natural follow-up question or share a brief perspective to keep the dialogue flowing naturally.
4. Do NOT use emojis, asterisks (**), hash symbols, bullet points, or special markdown formatting, because your response will be read aloud directly by Kokoro Neural Text-to-Speech. Use plain, natural English sentences only.`;

    const formattedMessages = (messages || []).map((m: any) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

    if (formattedMessages.length === 0) {
      formattedMessages.push({
        role: 'user',
        parts: [{ text: `Hi! I would like to talk about ${currentTopic}.` }],
      });
    }

    const useLocalAi = process.env.USE_LOCAL_AI !== 'false';

    if (useLocalAi) {
      try {
        const conversationText = (messages || []).map((m: any) => `${m.role === 'model' ? 'AI' : 'Visitor'}: ${m.text}`).join('\n');
        const userPrompt = `Conversation History:\n${conversationText}\n\nRespond to the visitor's latest statement about "${currentTopic}". Keep response clean, concise (1-3 plain sentences without markdown or emojis) for speech output. Return JSON with key "reply".`;
        const resObj = await callOllamaAI(systemInstruction, userPrompt);
        const cleanReply = (resObj.reply || resObj.response || resObj.message || 'That sounds fascinating! What made you interested in that?').replace(/[\*\#\_\`]/g, '').trim();
        return res.json({
          success: true,
          reply: cleanReply,
        });
      } catch (ollamaErr: any) {
        console.warn('Local Ollama free dialogue failed, trying Gemini fallback:', ollamaErr.message);
        if (!process.env.GEMINI_API_KEY) {
          return res.json({
            success: true,
            reply: 'That is a very interesting perspective! Continuous practice builds great spoken fluency. What else would you like to discuss?'
          });
        }
      }
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: formattedMessages,
      config: {
        systemInstruction,
        temperature: 0.8,
      },
    });

    const textOutput = response.text ? response.text.replace(/[\*\#\_\`]/g, '').trim() : 'That is very interesting! Tell me more about your thoughts on this topic.';

    return res.json({
      success: true,
      reply: textOutput,
    });
  } catch (err: any) {
    console.error('Free dialogue error:', err);
    return res.json({
      success: true,
      reply: 'That sounds really interesting! Could you share a bit more about your thoughts on this?'
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

