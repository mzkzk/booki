import { sendMail, isSmtpConfigured } from '../utils/mail';

export interface EmailJob {
  to: string;
  subject: string;
  html: string;
  tag?: string;
}

interface InternalEmailJob extends EmailJob {
  id: number;
  attempts: number;
}

export interface EmailWorkerStats {
  pending: number;
  active: number;
  sent: number;
  failed: number;
  retried: number;
  dropped: number;
  stopped: boolean;
}

export interface EmailWorkerOptions {
  sendFn?: (job: EmailJob) => Promise<void>;
  isEnabled?: () => boolean;
  concurrency?: number;
  maxRetries?: number;
  baseRetryDelayMs?: number;
  maxQueueSize?: number;
  logger?: Pick<Console, 'log' | 'warn' | 'error'>;
}

export interface EmailWorker {
  enqueue: (job: EmailJob) => boolean;
  drain: (timeoutMs?: number) => Promise<void>;
  stop: (timeoutMs?: number) => Promise<void>;
  getStats: () => EmailWorkerStats;
}

export function createEmailWorker(options: EmailWorkerOptions = {}): EmailWorker {
  const sendFn = options.sendFn ?? sendMail;
  const isEnabled = options.isEnabled ?? isSmtpConfigured;
  const concurrency = Math.max(1, options.concurrency ?? 2);
  const maxRetries = Math.max(0, options.maxRetries ?? 3);
  const baseRetryDelayMs = Math.max(0, options.baseRetryDelayMs ?? 1000);
  const maxQueueSize = Math.max(1, options.maxQueueSize ?? 500);
  const logger = options.logger ?? console;

  const queue: InternalEmailJob[] = [];
  const retryTimers = new Set<ReturnType<typeof setTimeout>>();
  const idleWaiters: Array<() => void> = [];

  let nextId = 1;
  let active = 0;
  let sent = 0;
  let failed = 0;
  let retried = 0;
  let dropped = 0;
  let stopped = false;
  let schedulePending = false;

  const notifyIdleIfDone = () => {
    if (active === 0 && queue.length === 0 && retryTimers.size === 0) {
      while (idleWaiters.length > 0) {
        idleWaiters.shift()?.();
      }
    }
  };

  const schedulePump = () => {
    if (schedulePending) return;
    schedulePending = true;
    setImmediate(() => {
      schedulePending = false;
      pump();
    });
  };

  const runJob = async (job: InternalEmailJob) => {
    try {
      await sendFn({ to: job.to, subject: job.subject, html: job.html });
      sent += 1;
    } catch (err) {
      if (!stopped && job.attempts < maxRetries) {
        job.attempts += 1;
        retried += 1;
        const delayMs = baseRetryDelayMs * Math.pow(2, job.attempts - 1);
        logger.warn(
          `[EMAIL-WORKER] Job #${job.id} (${job.tag || 'email'}) failed, retrying ${job.attempts}/${maxRetries} in ${delayMs}ms`
        );
        const timer = setTimeout(() => {
          retryTimers.delete(timer);
          if (stopped) {
            failed += 1;
            notifyIdleIfDone();
            return;
          }
          queue.push(job);
          schedulePump();
        }, delayMs);
        if (typeof timer.unref === 'function') {
          timer.unref();
        }
        retryTimers.add(timer);
      } else {
        failed += 1;
        logger.error(
          `[EMAIL-WORKER] Job #${job.id} (${job.tag || 'email'}) permanently failed after ${job.attempts} retries:`,
          err
        );
      }
    } finally {
      active -= 1;
      if (queue.length > 0 && active < concurrency) {
        schedulePump();
      }
      notifyIdleIfDone();
    }
  };

  const pump = () => {
    while (!stopped && active < concurrency && queue.length > 0) {
      const job = queue.shift();
      if (!job) break;
      active += 1;
      void runJob(job);
    }
    notifyIdleIfDone();
  };

  const enqueue = (job: EmailJob): boolean => {
    if (stopped) {
      dropped += 1;
      logger.warn(`[EMAIL-WORKER] Dropping job (${job.tag || 'email'}) because worker is stopped`);
      return false;
    }
    if (!isEnabled()) {
      logger.warn(`[EMAIL-WORKER] SMTP disabled — skipping job (${job.tag || 'email'}) to ${job.to}`);
      return false;
    }
    if (queue.length >= maxQueueSize) {
      dropped += 1;
      logger.warn(`[EMAIL-WORKER] Queue full (${maxQueueSize}) — dropping job (${job.tag || 'email'})`);
      return false;
    }
    queue.push({
      ...job,
      id: nextId++,
      attempts: 0,
    });
    schedulePump();
    return true;
  };

  const drain = (timeoutMs = 10000): Promise<void> => {
    if (active === 0 && queue.length === 0 && retryTimers.size === 0) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      let resolved = false;
      const done = () => {
        if (resolved) return;
        resolved = true;
        clearTimeout(timeout);
        resolve();
      };
      const timeout = setTimeout(done, timeoutMs);
      idleWaiters.push(done);
    });
  };

  const stop = async (timeoutMs = 5000): Promise<void> => {
    stopped = true;
    for (const timer of retryTimers) {
      clearTimeout(timer);
    }
    retryTimers.clear();
    if (queue.length > 0) {
      dropped += queue.length;
      queue.length = 0;
    }
    await drain(timeoutMs);
  };

  const getStats = (): EmailWorkerStats => ({
    pending: queue.length,
    active,
    sent,
    failed,
    retried,
    dropped,
    stopped,
  });

  return { enqueue, drain, stop, getStats };
}

export const emailWorker = createEmailWorker({
  concurrency: 2,
  maxRetries: 3,
  baseRetryDelayMs: 1000,
  maxQueueSize: 500,
});

export function enqueueEmail(job: EmailJob): boolean {
  return emailWorker.enqueue(job);
}

export function stopEmailWorker(timeoutMs = 5000): Promise<void> {
  return emailWorker.stop(timeoutMs);
}
