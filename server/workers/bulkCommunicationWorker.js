import { Worker } from 'bullmq';
import { bulkCommunicationQueue, redisConnection } from '../queues/queueConfig.js';
import { runBulkCampaignJob, runResendFailedJob } from '../services/bulkCommunicationService.js';

/**
 * Create and start BullMQ worker for bulk communication campaigns.
 * Uses concurrency: 1 so campaigns do not compete for SMTP connections.
 */
export function createBulkCommunicationWorker() {
    const worker = new Worker(
        bulkCommunicationQueue.name,
        async (job) => {
            if (job.name === 'resend-failed') {
                return await runResendFailedJob(job.data.campaignId);
            }
            return await runBulkCampaignJob(job.data);
        },
        {
            connection: redisConnection,
            concurrency: 1,
            removeOnComplete: {
                age: 7 * 24 * 3600,
                count: 500,
            },
            removeOnFail: {
                age: 30 * 24 * 3600,
            },
        }
    );

    worker.on('completed', (job) => {
        console.log(`[BulkCommunicationWorker] Job ${job.id} (${job.name}) completed`);
    });

    worker.on('failed', (job, err) => {
        console.error(`[BulkCommunicationWorker] Job ${job?.id} (${job?.name}) failed:`, err?.message);
    });

    worker.on('error', (err) => {
        console.error('[BulkCommunicationWorker] Worker error:', err?.message);
    });

    return worker;
}
