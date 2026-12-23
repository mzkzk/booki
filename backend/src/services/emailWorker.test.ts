import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmailWorker } from './emailWorker';

const silentLogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
};

test('enqueue returns immediately without blocking on send', async () => {
  let finished = false;
  const worker = createEmailWorker({
    isEnabled: () => true,
    logger: silentLogger,
    sendFn: async () => {
      await new Promise((r) => setTimeout(r, 30));
      finished = true;
    },
  });

  const ok = worker.enqueue({ to: 'a@example.com', subject: 'Hi', html: '<p>Hi</p>' });
  assert.equal(ok, true);
  assert.equal(finished, false);

  await worker.drain();
  assert.equal(finished, true);
  assert.equal(worker.getStats().sent, 1);
  assert.equal(worker.getStats().failed, 0);
});

test('enforces configured concurrency limit', async () => {
  let current = 0;
  let maxSeen = 0;

  const worker = createEmailWorker({
    concurrency: 2,
    isEnabled: () => true,
    logger: silentLogger,
    sendFn: async () => {
      current += 1;
      maxSeen = Math.max(maxSeen, current);
      await new Promise((r) => setTimeout(r, 20));
      current -= 1;
    },
  });

  for (let i = 0; i < 6; i++) {
    worker.enqueue({ to: `u${i}@example.com`, subject: 'Test', html: '<b>x</b>' });
  }

  await worker.drain();
  assert.equal(maxSeen, 2);
  assert.equal(worker.getStats().sent, 6);
});

test('retries transient failures and succeeds', async () => {
  let attempts = 0;
  const worker = createEmailWorker({
    maxRetries: 3,
    baseRetryDelayMs: 5,
    isEnabled: () => true,
    logger: silentLogger,
    sendFn: async () => {
      attempts += 1;
      if (attempts < 3) {
        throw new Error('temporary smtp failure');
      }
    },
  });

  worker.enqueue({ to: 'retry@example.com', subject: 'Retry', html: '<p>r</p>' });
  await worker.drain();

  const stats = worker.getStats();
  assert.equal(attempts, 3);
  assert.equal(stats.sent, 1);
  assert.equal(stats.retried, 2);
  assert.equal(stats.failed, 0);
});

test('marks job as failed after exhausting maxRetries', async () => {
  let attempts = 0;
  const worker = createEmailWorker({
    maxRetries: 2,
    baseRetryDelayMs: 5,
    isEnabled: () => true,
    logger: silentLogger,
    sendFn: async () => {
      attempts += 1;
      throw new Error('permanent failure');
    },
  });

  worker.enqueue({ to: 'fail@example.com', subject: 'Fail', html: '<p>f</p>' });
  await worker.drain();

  const stats = worker.getStats();
  assert.equal(attempts, 3);
  assert.equal(stats.sent, 0);
  assert.equal(stats.retried, 2);
  assert.equal(stats.failed, 1);
});

test('drops jobs when queue exceeds maxQueueSize', async () => {
  const worker = createEmailWorker({
    concurrency: 1,
    maxQueueSize: 2,
    isEnabled: () => true,
    logger: silentLogger,
    sendFn: async () => {
      await new Promise((r) => setTimeout(r, 20));
    },
  });

  assert.equal(worker.enqueue({ to: '1@a.com', subject: '1', html: '1' }), true);
  assert.equal(worker.enqueue({ to: '2@a.com', subject: '2', html: '2' }), true);
  assert.equal(worker.enqueue({ to: '3@a.com', subject: '3', html: '3' }), false);

  await worker.drain();
  assert.equal(worker.getStats().sent, 2);
  assert.equal(worker.getStats().dropped, 1);
});

test('skips enqueue when disabled', async () => {
  let called = false;
  const worker = createEmailWorker({
    isEnabled: () => false,
    logger: silentLogger,
    sendFn: async () => {
      called = true;
    },
  });

  const ok = worker.enqueue({ to: 'off@example.com', subject: 'Off', html: '<p>o</p>' });
  assert.equal(ok, false);
  await worker.drain();
  assert.equal(called, false);
  assert.equal(worker.getStats().sent, 0);
});
