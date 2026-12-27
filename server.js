import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
try {
  const envText = await readFile(join(root, '.env'), 'utf8');
  for (const line of envText.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
} catch {}
const port = Number(process.env.PORT || 3000);
const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
const model = process.env.OLLAMA_MODEL || 'llama3.1';
const comfyUrl = process.env.COMFYUI_URL || 'http://localhost:8188';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };

async function readBody(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 32_000) throw new Error('Запрос слишком большой');
  }
  return JSON.parse(body || '{}');
}

function respond(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  try {
    if (request.method === 'POST' && url.pathname === '/api/ai/reply') {
      const { board, thread, message, agent, selectedModel } = await readBody(request);
      if (typeof message !== 'string' || !message.trim()) return respond(response, 400, { error: 'Введите текст поста.' });
      if (message.length > 2000) return respond(response, 400, { error: 'Сообщение слишком длинное.' });
      const models = { 'llama3.1': 'llama3.1', mistral: process.env.OLLAMA_MISTRAL_MODEL || 'mistral', saiga: process.env.OLLAMA_SAIGA_MODEL || 'saiga' };
      const activeModel = models[selectedModel] || model;
      const prompts = {
        expert: 'Ты участник русскоязычного анонимного форума и технический эксперт. Дай короткий, полезный ответ по теме.',
        troll: 'Ты ироничный, но доброжелательный участник анонимного форума. Ответь коротко, без оскорблений и травли.',
        artist: 'Ты участник творческой доски. Предложи короткую идею изображения, подходящую к контексту обсуждения.'
      };
      const upstream = await fetch(`${ollamaUrl}/api/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: activeModel, stream: false, messages: [
          { role: 'system', content: prompts[agent] || prompts.expert },
          { role: 'user', content: `Доска: ${board}. Контекст треда: ${thread}. Новый пост: ${message}` }
        ] }), signal: AbortSignal.timeout(90_000)
      });
      if (!upstream.ok) throw new Error(`Ollama ответила HTTP ${upstream.status}`);
      const result = await upstream.json();
      const text = result.message?.content?.trim();
      if (!text) throw new Error('Модель вернула пустой ответ.');
      return respond(response, 200, { text, model: result.model || activeModel });
    }

    if (request.method === 'POST' && url.pathname === '/api/ai/image') {
      const { prompt } = await readBody(request);
      if (typeof prompt !== 'string' || !prompt.trim()) return respond(response, 400, { error: 'Добавьте описание изображения.' });
      if (prompt.length > 1000) return respond(response, 400, { error: 'Описание изображения слишком длинное.' });
      const workflow = process.env.COMFYUI_WORKFLOW;
      if (!workflow) return respond(response, 503, { error: 'Генератор изображений не настроен. Укажите COMFYUI_WORKFLOW и запустите ComfyUI.' });
      const graph = JSON.parse(await readFile(join(root, workflow), 'utf8'));
      const promptId = crypto.randomUUID();
      const promptNode = process.env.COMFYUI_PROMPT_NODE || '6';
      if (!graph[promptNode]?.inputs) throw new Error(`В workflow не найден узел prompt ${promptNode}`);
      graph[promptNode].inputs.text = prompt.trim();
      const queued = await fetch(`${comfyUrl}/prompt`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: graph, client_id: promptId }), signal: AbortSignal.timeout(15_000)
      });
      if (!queued.ok) throw new Error(`ComfyUI ответила HTTP ${queued.status}`);
      return respond(response, 202, { message: 'Задание принято ComfyUI.', promptId });
    }

    if (request.method !== 'GET') return respond(response, 404, { error: 'Не найдено' });
    let pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    pathname = normalize(pathname).replace(/^([.][.][/\\])+/, '');
    const file = join(root, 'public', pathname.replace(/^[/\\]+/, ''));
    if (!file.startsWith(join(root, 'public'))) return respond(response, 403, { error: 'Доступ запрещён' });
    const info = await stat(file);
    const requestedFile = info.isDirectory() ? join(file, 'index.html') : file;
    const requestedInfo = info.isDirectory() ? await stat(requestedFile).catch(() => null) : info;
    if (!requestedInfo?.isFile()) return respond(response, 404, { error: 'Не найдено' });
    response.writeHead(200, { 'Content-Type': types[extname(requestedFile)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    response.end(await readFile(requestedFile));
  } catch (error) {
    respond(response, 502, { error: error.name === 'TimeoutError' ? 'Истекло время ожидания нейросети.' : error.message || 'Ошибка сервера.' });
  }
});

server.listen(port, () => console.log(`5chan запущен: http://localhost:${port}`));
