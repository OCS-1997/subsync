import { getEmailLogs, getEmailLogById } from '../models/emailLogModel.js';
import { sendEmail, sendReminderEmail } from '../services/emailService.js';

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
 * Get email log by ID (includes body_html)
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

/**
 * POST /api/email-logs/:id/resend
 * Resend an email from its log entry
 */
export const resendEmailLogController = async (req, res) => {
    try {
        const { id } = req.params;
        const log = await getEmailLogById(parseInt(id, 10));

        if (!log) {
            return res.status(404).json({ error: 'Email log not found' });
        }

        const userId = req.user?.id || null;
        let result;

        if (log.body_html) {
            if (!log.recipient_email || log.recipient_email === 'N/A') {
                return res.status(400).json({ error: 'No valid recipient email address on this log.' });
            }
            result = await sendEmail({
                to: log.recipient_email,
                subject: log.subject || '(No Subject)',
                html: log.body_html,
                logMeta: {
                    subscription_id: log.subscription_id,
                    customer_id: log.resolved_customer_id || log.customer_id,
                    user_id: userId,
                    template_key: log.template_key,
                    source: 'manual_resend',
                },
            });
        } else if (log.subscription_id && log.template_key) {
            result = await sendReminderEmail(log.subscription_id, log.template_key, new Date(), {
                isManual: true,
                userId,
                source: 'manual_resend',
                to: log.recipient_email && log.recipient_email !== 'N/A' ? log.recipient_email : undefined,
            });
        } else {
            return res.status(400).json({
                error: 'Email body is not stored for this older log, so it cannot be resent directly.',
            });
        }

        if (!result.success) {
            return res.status(500).json({
                success: false,
                error: result.error || 'Failed to resend email',
            });
        }

        res.json({
            success: true,
            message: `Email resent to ${log.recipient_email}`,
            providerId: result.providerId,
        });
    } catch (error) {
        console.error('Error resending email log:', error);
        res.status(500).json({ error: error.message || 'Failed to resend email' });
    }
};
