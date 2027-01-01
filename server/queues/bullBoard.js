import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter.js';
import { ExpressAdapter } from '@bull-board/express';
import { subscriptionRemindersQueue, pdfGenerationQueue, backupTasksQueue, scheduledTasksQueue, bulkCommunicationQueue } from './queueConfig.js';

/**
 * Setup Bull Board for queue monitoring
 * @param {express.App} app Express app instance
 * @returns {ExpressAdapter} The adapter for mounting
 */
export function setupBullBoard(app) {
    const serverAdapter = new ExpressAdapter();
    serverAdapter.setBasePath('/admin/queues');

    createBullBoard({
        queues: [
            new BullMQAdapter(subscriptionRemindersQueue),
            new BullMQAdapter(pdfGenerationQueue),
            new BullMQAdapter(backupTasksQueue),
            new BullMQAdapter(scheduledTasksQueue),
            new BullMQAdapter(bulkCommunicationQueue),
        ],
        serverAdapter,
    });

    // Relax CSP for Bull Board (needed for its dashboard UI)
    const bullBoardSecurityHeaders = (req, res, next) => {
        // Bull Board needs 'unsafe-inline' for its scripts and styles
        res.setHeader('Content-Security-Policy', "default-src * 'unsafe-inline' 'unsafe-eval'; script-src * 'unsafe-inline' 'unsafe-eval'; style-src * 'unsafe-inline'; img-src * data:;");
        next();
    };

    // Trailing slash redirect middleware
    const ensureTrailingSlash = (req, res, next) => {
        if (!req.path || req.path === '/') {
            if (!req.originalUrl.endsWith('/')) {
                return res.redirect(301, req.originalUrl + '/');
            }
        }
        next();
    };

    // Basic auth middleware (simple implementation - use proper auth in production)
    const basicAuth = (req, res, next) => {
        const auth = req.headers.authorization;
        const rawExpectedAuth = process.env.BULL_BOARD_AUTH || 'admin:admin';
        const expectedAuth = typeof rawExpectedAuth === 'string' ? rawExpectedAuth.split('#')[0].trim() : rawExpectedAuth;

        if (!auth || !auth.startsWith('Basic ')) {
            res.setHeader('WWW-Authenticate', 'Basic realm="Bull Board"');
            return res.status(401).send('Authentication required');
        }

        const credentials = Buffer.from(auth.slice(6), 'base64').toString('utf-8');
        if (credentials !== expectedAuth) {
            res.setHeader('WWW-Authenticate', 'Basic realm="Bull Board"');
            return res.status(401).send('Invalid credentials');
        }

        next();
    };

    app.use('/admin/queues', ensureTrailingSlash, bullBoardSecurityHeaders, basicAuth, serverAdapter.getRouter());

    console.log('Bull Board mounted at /admin/queues');
    return serverAdapter;
}

