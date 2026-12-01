// Fake OVHcloud AI Endpoints provider for the end-to-end test.
// One server exposes the demo page and the OpenAI-compatible chat endpoint.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEMO = path.join(HERE, 'demo.html');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const TOKEN = 'test-token';

const MOCK = {
  translate: 'This is the translated version of your text.',
  rephrase: 'Ceci est une reformulation claire et fluide du passage sélectionné.',
  rephraseTranslate: 'This is a reformulated and translated version.',
  fix: 'Texte corrigé, sans faute.',
  summarize:
    'SUMMARY-FROM-B\n' +
    'Le passage présente une idée simple : le résumé doit rester fidèle, court et factuel.\n' +
    '- Il conserve les chiffres et les noms.\n' +
    '- Il supprime les répétitions.\n' +
    '- Il n’ajoute aucune information.',
  page:
    'SUMMARY-FROM-B\n' +
    '## RÉSUMÉ DE LA PAGE\n' +
    'Cette page de démonstration sert à valider le résumé automatique.\n\n' +
    '- Elle contient plusieurs sections pour déclencher le traitement par morceaux.\n' +
    '- Le modèle factice renvoie des notes intermédiaires, puis une synthèse.\n' +
    '- Le résultat s’affiche dans le panneau flottant.\n\n' +
    '**À retenir** : le flux complet fonctionne, du clic jusqu’au panneau.',
  notes: '- Note factuelle : le texte décrit une procédure de test.\n- Chiffre clé : 42.',
  test: 'OK',
  refineShorter: 'REFINE-SHORTER: Version courte du texte.',
  refineLonger:
    'REFINE-LONGER: ' + 'Développement détaillé du texte pour permettre un arrêt en cours de génération. '.repeat(20),
  refineFormal: 'REFINE-FORMAL: Version formelle du texte.',
  refineBullets: 'REFINE-BULLETS:\n- Premier point\n- Deuxième point\n- Troisième point',
  refineExplain: 'REFINE-EXPLAIN: Explication simple du texte.',
};

function pickKind(system) {
  if (/Tu améliores un texte/i.test(system)) {
    if (/Réduis le texte/i.test(system)) return 'refineShorter';
    if (/Développe le texte/i.test(system)) return 'refineLonger';
    if (/ton plus formel/i.test(system)) return 'refineFormal';
    if (/liste à puces/i.test(system)) return 'refineBullets';
    if (/mots simples/i.test(system)) return 'refineExplain';
    return 'refineShorter';
  }
  if (/Tu es un test de connexion/i.test(system)) return 'test';
  if (/Tu es un traducteur professionnel/i.test(system)) return 'translate';
  if (/Tu es un éditeur exigeant/i.test(system)) return 'rephrase';
  if (/Reformule puis traduis/i.test(system)) return 'rephraseTranslate';
  if (/Corrige le texte fourni/i.test(system)) return 'fix';
  if (/Tu résumes un texte pour un lecteur pressé/i.test(system)) return 'summarize';
  if (/Tu prépares des notes de lecture/i.test(system)) return 'notes';
  if (/Tu rédiges le résumé final/i.test(system)) return 'page';
  return 'translate';
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
}

function unauthorized(res) {
  res.writeHead(401, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: { message: 'Invalid API key.' } }));
}

function handler(req, res) {
  cors(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204).end();
    return;
  }

  if (req.method === 'GET' && (req.url === '/' || req.url.startsWith('/demo'))) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(DEMO));
    return;
  }

  if (req.method === 'GET' && req.url.includes('/models')) {
    // The catalog is public on OVHcloud, even with a bad token.
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        data: [
          { id: 'Olala-v1.0-mini-7A1B', context_length: 32768 },
          { id: 'Olala-v1.0-summarise', context_length: 32768 },
          { id: 'Olala-v1.0-translate', context_length: 8192 },
        ],
      })
    );
    return;
  }

  if (req.method !== 'POST' || !req.url.includes('/chat/completions')) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'not found' } }));
    return;
  }

  return async () => {
    let body = '';
    for await (const chunk of req) body += chunk;

    let payload = {};
    try {
      payload = JSON.parse(body);
    } catch {
      res.writeHead(400).end('bad json');
      return;
    }

    if (req.headers.authorization !== 'Bearer ' + TOKEN) {
      unauthorized(res);
      return;
    }

    const messages = payload.messages || [];
    const system = (messages.find((m) => m.role === 'system') || {}).content || '';
    const user = (messages.find((m) => m.role === 'user') || {}).content || '';

    const kind = pickKind(system);
    let text = MOCK[kind] || MOCK.translate;
    let reasoning = '';
    let reasoningOnly = false;

    // Reasoning models spend completion tokens on reasoning first. Reproduce
    // that: a tiny max_tokens leaves no room for the final answer.
    if (kind === 'test') {
      reasoning = 'The user says: "Réponds uniquement par : OK". They want OK.';
      if (!payload.max_tokens || payload.max_tokens < 512) {
        text = '';
        reasoningOnly = true;
      }
    }

    // Context is sent in the user message; echo a marker so tests can check it.
    if (/Contexte \(référence uniquement/.test(user)) {
      text = '[CONTEXT] ' + text;
    }

    // OVHcloud Olala translate style: required language fields, user message only.
    if (payload.source_language || payload.target_language) {
      if (!payload.source_language || !payload.target_language) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({ error: { message: 'source_language and target_language are required' } })
        );
        return;
      }
      if (system) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'system messages are not supported' } }));
        return;
      }
      const rich = /\*\*|(^|\n)#{1,6}\s|(^|\n)\s*[-*+]\s/.test(user);
      const label = `OVH-TRANSLATION[${payload.source_language}->${payload.target_language}]`;
      text = rich
        ? `${label}:\n**Translated title**\n- First line\n- Second line`
        : `${label}: ${MOCK.translate}`;
      console.log(`[mock] ovh-translate ${payload.source_language}->${payload.target_language}${rich ? ' (rich)' : ''}`);
    } else {
      console.log(`[mock] ${pickKind(system)} · model=${payload.model} · stream=${!!payload.stream}`);
    }

    if (!payload.stream) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      const message = { role: 'assistant', content: text };
      if (reasoning) message.reasoning = reasoning;
      const finish = reasoningOnly ? 'length' : 'stop';
      res.end(JSON.stringify({ choices: [{ message, finish_reason: finish }] }));
      return;
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    const step = 28;
    for (let i = 0; i < text.length; i += step) {
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: text.slice(i, i + step) } }] })}\n\n`);
      await sleep(12);
    }
    res.write('data: [DONE]\n\n');
    res.end();
  };
}

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

export async function startMocks() {
  const server = http.createServer((req, res) => {
    const run = handler(req, res);
    if (typeof run === 'function') run().catch((error) => {
      console.error('[mock] handler error', error);
      if (!res.headersSent) res.writeHead(500).end('mock error');
    });
  });
  const port = await listen(server);
  const origin = `http://127.0.0.1:${port}`;

  return {
    baseUrl: origin + '/v1',
    demoUrl: origin + '/demo.html',
    origins: [origin + '/*'],
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
