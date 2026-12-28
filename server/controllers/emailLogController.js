import { getEmailLogs, getEmailLogById } from '../models/emailLogModel.js';

/**
 * GET /api/email-logs
 * List email logs with filters and pagination
 */
export const listEmailLogsController = async (req, res) => {
    try {
        const {
            search,
            subscription_id,
            customer_id,
            recipient_email,
            template_key,
            source,
            domain_name,
            start_date,
            end_date,
            status,
            page = 1,
            limit = 25,
        } = req.query;

        const result = await getEmailLogs({
            search,
            subscription_id,
            customer_id,
            recipient_email,
            template_key,
            source,
            domain_name,
            start_date,
            end_date,
            status,
            page: parseInt(page, 10) || 1,
            limit: parseInt(limit, 10) || 25,
        });

        res.json(result);
    } catch (error) {
        console.error('Error fetching email logs:', error);
        res.status(500).json({ error: 'Failed to fetch email logs' });
    }
};

/**
 * GET /api/email-logs/:id
 * Get email log by ID
 */
export const getEmailLogController = async (req, res) => {
    try {
        const { id } = req.params;
        const log = await getEmailLogById(parseInt(id, 10));
        if (!log) {
            return res.status(404).json({ error: 'Email log not found' });
        }
        res.json(log);
    } catch (error) {
        console.error('Error fetching email log:', error);
        res.status(500).json({ error: 'Failed to fetch email log' });
    }
};
