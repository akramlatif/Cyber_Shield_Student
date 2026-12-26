import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import { once } from 'node:events';

process.env.NODE_ENV = 'production';
process.env.MONGODB_URI = '';
process.env.HIBP_API_KEY = '';
const { default: next } = await import('next');
const app = next({ dev: false });
await app.prepare();
const server = createServer(app.getRequestHandler()).listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const post = (url, body) => fetch(base + url, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
});

try {
    const lookup = await post('/api/breach/check', { email: 'example@example.org' });
    assert.equal(lookup.status, 503);
    const q = await (await fetch(base + '/api/quiz/questions?limit=5')).json();
    assert.equal(q.practice, true);
    assert.equal(q.questions.length, 5);
    const answers = q.questions.map(row => ({ questionId: row._id, selectedIndex: 0 }));
    const result = await (await post('/api/quiz/submit', { answers })).json();
    assert.equal(result.total, 5);
    assert.equal(result.saved, false);
    const duplicate = await post('/api/quiz/submit', { answers: [answers[0], answers[0]] });
    assert.equal(duplicate.status, 400);
    console.log('Passed offline breach and quiz production checks');
} finally {
    await new Promise(resolve => server.close(resolve));
    await app.close();
}
