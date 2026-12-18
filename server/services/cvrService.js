import appDB from '../db/subsyncDB.js';
import { logActivity } from '../models/activityLogModel.js';
import { sendEmail } from './emailService.js';
import { getUserByUsername } from '../models/userModel.js';
import * as taskService from './taskService.js';
import { createOpportunity } from '../models/opportunityModel.js';

const VALID_MODES = ['CUSTOMER_LOCATION', 'ONLINE', 'OCS_OFFICE'];
const VALID_STATUSES = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'];
const VALID_OUTCOMES = ['POSITIVE', 'NEUTRAL', 'NEEDS_ATTENTION', 'ESCALATED', 'DEAL_PROGRESSED', 'FOLLOW_UP_REQUIRED'];
const VALID_FINDING_TYPES = ['OPPORTUNITY', 'UPSELL', 'CONCERN', 'SUPPORT_ISSUE'];
const VALID_ACTION_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

function hasOrgWideView(actor) {
    return (
        actor?.roleKey === 'admin' ||
        actor?.permissions?.includes('cvr.view_all') ||
        actor?.permissions?.includes('cvr.manage_all')
    );
}

function hasManageAll(actor) {
    return actor?.roleKey === 'admin' || actor?.permissions?.includes('cvr.manage_all');
}

async function getTeamMemberUsernames(managerUsername) {
    if (!managerUsername) return [];
    const [rows] = await appDB.query(
        `SELECT DISTINCT u.username
         FROM users u
         LEFT JOIN user_teams ut ON u.username = ut.user_id
         LEFT JOIN teams t ON ut.team_id = t.id
         WHERE u.is_active = 1
           AND (u.reporting_manager_username = ? OR (t.team_lead_username = ? AND t.is_active = 1))`,
        [managerUsername, managerUsername]
    );
    return rows.map((r) => r.username);
}

async function logCvrActivity(visitId, actorId, action, details = null) {
    try {
        await appDB.query(
            `INSERT INTO cvr_activities (visit_id, actor_id, action, details, created_at)
             VALUES (?, ?, ?, ?, NOW())`,
            [visitId, actorId, action, details ? JSON.stringify(details) : null]
        );
    } catch (err) {
        console.error('[CVR] Failed to log CVR activity:', err.message);
    }
}

export async function checkVisitAccess(actor, visitId) {
    if (!actor || !visitId) return null;
    const [rows] = await appDB.query(`SELECT * FROM customer_visits WHERE id = ?`, [visitId]);
    if (rows.length === 0) return null;
    const visit = rows[0];

    if (hasOrgWideView(actor)) return visit;
    if (visit.created_by === actor.username) return visit;

    const [partRows] = await appDB.query(
        `SELECT 1 FROM cvr_participants WHERE visit_id = ? AND username = ? LIMIT 1`,
        [visitId, actor.username]
    );
    if (partRows.length > 0) return visit;

    const [actionRows] = await appDB.query(
        `SELECT 1 FROM cvr_follow_up_actions WHERE visit_id = ? AND assigned_to = ? LIMIT 1`,
        [visitId, actor.username]
    );
    if (actionRows.length > 0) return visit;

    // Team lead / reporting manager check
    const teamMembers = await getTeamMemberUsernames(actor.username);
    if (teamMembers.length > 0) {
        if (teamMembers.includes(visit.created_by)) return visit;
        const placeholders = teamMembers.map(() => '?').join(',');
        const [teamPart] = await appDB.query(
            `SELECT 1 FROM cvr_participants WHERE visit_id = ? AND username IN (${placeholders}) LIMIT 1`,
            [visitId, ...teamMembers]
        );
        if (teamPart.length > 0) return visit;
    }

    const err = new Error('Forbidden: You do not have access to this customer visit');
    err.status = 403;
    throw err;
}

async function generateVisitCode(visitId) {
    const year = new Date().getFullYear();
    return `CVR-${year}-${String(visitId).padStart(4, '0')}`;
}

async function notifyVisitParticipants(visit, participantUsernames, actorName) {
    if (!Array.isArray(participantUsernames) || participantUsernames.length === 0) return;
    for (const username of participantUsernames) {
        if (username === visit.created_by) continue;
        try {
            const user = await getUserByUsername(username);
            if (!user?.email) continue;
            await sendEmail({
                to: user.email,
                subject: `[OCS CVR] Customer Visit Scheduled: ${visit.title}`,
                html: `
                    <div style="font-family: Arial, sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #0f766e;">Customer Visit Scheduled</h2>
                        <p>Hi ${user.name || username},</p>
                        <p><strong>${actorName}</strong> has added you as a participant to a customer visit:</p>
                        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
                            <tr><td style="padding: 6px 0; color: #6b7280;">Visit:</td><td style="padding: 6px 0; font-weight: 600;">${visit.title} (${visit.visit_code || ''})</td></tr>
                            <tr><td style="padding: 6px 0; color: #6b7280;">Customer:</td><td style="padding: 6px 0;">${visit.customer_name || visit.customer_id}</td></tr>
                            <tr><td style="padding: 6px 0; color: #6b7280;">Date & Time:</td><td style="padding: 6px 0;">${visit.visit_date} ${visit.start_time ? `at ${visit.start_time}` : ''}</td></tr>
                            <tr><td style="padding: 6px 0; color: #6b7280;">Mode:</td><td style="padding: 6px 0;">${visit.meeting_mode} ${visit.location_details ? `(${visit.location_details})` : ''}</td></tr>
                        </table>
                        ${visit.agenda ? `<p><strong>Agenda:</strong><br/>${String(visit.agenda).replace(/\n/g, '<br/>')}</p>` : ''}
                        <p style="color: #6b7280; font-size: 12px;">Log in to OCS RMS to view full visit preparation details.</p>
                    </div>
                `
            });
        } catch (err) {
            console.error(`[CVR] Failed to notify participant ${username}:`, err.message);
        }
    }
}

async function notifyActionAssignee(visit, action, actorName) {
    if (!action.assigned_to || action.assigned_to === action.created_by) return;
    try {
        const user = await getUserByUsername(action.assigned_to);
        if (!user?.email) return;
        await sendEmail({
            to: user.email,
            subject: `[OCS CVR] Follow-up Action Assigned: ${action.title}`,
            html: `
                <div style="font-family: Arial, sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #0f766e;">New CVR Follow-up Action</h2>
                    <p>Hi ${user.name || action.assigned_to},</p>
                    <p><strong>${actorName}</strong> assigned a follow-up action to you from customer visit <strong>${visit.title}</strong>:</p>
                    <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
                        <tr><td style="padding: 6px 0; color: #6b7280;">Action:</td><td style="padding: 6px 0; font-weight: 600;">${action.title}</td></tr>
                        <tr><td style="padding: 6px 0; color: #6b7280;">Priority:</td><td style="padding: 6px 0;">${action.priority}</td></tr>
                        <tr><td style="padding: 6px 0; color: #6b7280;">Due Date:</td><td style="padding: 6px 0;">${action.due_date || 'Not set'}</td></tr>
                    </table>
                    ${action.description ? `<p>${String(action.description).replace(/\n/g, '<br/>')}</p>` : ''}
                    <p style="color: #6b7280; font-size: 12px;">Log in to OCS RMS CVR module to update your progress.</p>
                </div>
            `
        });
    } catch (err) {
        console.error(`[CVR] Failed to notify action assignee ${action.assigned_to}:`, err.message);
    }
}

export async function getCvrUsers() {
    const [rows] = await appDB.query(
        `SELECT u.username, u.name, u.email, r.name AS roleName, r.role_key AS roleKey
         FROM users u
         LEFT JOIN roles r ON u.role_id = r.id
         WHERE u.is_active = 1
         ORDER BY u.name ASC`
    );
    return rows;
}

export async function getVisitStats(actor) {
    const orgWide = hasOrgWideView(actor);
    const teamMembers = orgWide ? [] : await getTeamMemberUsernames(actor.username);
    const scopeUsers = [actor.username, ...teamMembers];
    const placeholders = scopeUsers.map(() => '?').join(',');

    let visitWhere = '1=1';
    let visitParams = [];
    if (!orgWide) {
        visitWhere = `(cv.created_by IN (${placeholders})
            OR EXISTS (SELECT 1 FROM cvr_participants cp WHERE cp.visit_id = cv.id AND cp.username IN (${placeholders}))
            OR EXISTS (SELECT 1 FROM cvr_follow_up_actions ca WHERE ca.visit_id = cv.id AND ca.assigned_to IN (${placeholders})))`;
        visitParams = [...scopeUsers, ...scopeUsers, ...scopeUsers];
    }

    const [[visitCounts]] = await appDB.query(
        `SELECT
            COUNT(*) AS total_visits,
            SUM(CASE WHEN cv.status IN ('SCHEDULED', 'RESCHEDULED') AND cv.visit_date >= CURDATE() THEN 1 ELSE 0 END) AS upcoming_visits,
            SUM(CASE WHEN cv.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_visits,
            SUM(CASE WHEN cv.visit_date = CURDATE() AND cv.status NOT IN ('CANCELLED') THEN 1 ELSE 0 END) AS today_visits
         FROM customer_visits cv
         WHERE ${visitWhere}`,
        visitParams
    );

    const [[actionCounts]] = await appDB.query(
        `SELECT
            SUM(CASE WHEN ca.assigned_to = ? AND ca.status IN ('PENDING', 'IN_PROGRESS') THEN 1 ELSE 0 END) AS my_pending_actions,
            SUM(CASE WHEN ca.status IN ('PENDING', 'IN_PROGRESS') AND ca.due_date < CURDATE() THEN 1 ELSE 0 END) AS overdue_actions,
            SUM(CASE WHEN ca.status IN ('PENDING', 'IN_PROGRESS') THEN 1 ELSE 0 END) AS total_pending_actions
         FROM cvr_follow_up_actions ca
         JOIN customer_visits cv ON ca.visit_id = cv.id
         WHERE ${visitWhere}`,
        [actor.username, ...visitParams]
    );

    const [[findingCounts]] = await appDB.query(
        `SELECT
            SUM(CASE WHEN cf.status IN ('OPEN', 'IN_PROGRESS') THEN 1 ELSE 0 END) AS open_findings
         FROM cvr_findings cf
         JOIN customer_visits cv ON cf.visit_id = cv.id
         WHERE ${visitWhere}`,
        visitParams
    );

    return {
        total_visits: Number(visitCounts?.total_visits || 0),
        upcoming_visits: Number(visitCounts?.upcoming_visits || 0),
        completed_visits: Number(visitCounts?.completed_visits || 0),
        today_visits: Number(visitCounts?.today_visits || 0),
        my_pending_actions: Number(actionCounts?.my_pending_actions || 0),
        overdue_actions: Number(actionCounts?.overdue_actions || 0),
        total_pending_actions: Number(actionCounts?.total_pending_actions || 0),
        open_findings: Number(findingCounts?.open_findings || 0),
    };
}

export async function getVisits(actor, filters = {}) {
    const {
        tab = 'all',
        status,
        meetingMode,
        customerId,
        participant,
        search,
        startDate,
        endDate,
        page = 1,
        limit = 20
    } = filters;

    const orgWide = hasOrgWideView(actor);
    const conditions = ['1=1'];
    const params = [];

    if (!orgWide) {
        const teamMembers = await getTeamMemberUsernames(actor.username);
        const scopeUsers = [actor.username, ...teamMembers];
        const placeholders = scopeUsers.map(() => '?').join(',');
        conditions.push(
            `(cv.created_by IN (${placeholders})
              OR EXISTS (SELECT 1 FROM cvr_participants cp WHERE cp.visit_id = cv.id AND cp.username IN (${placeholders}))
              OR EXISTS (SELECT 1 FROM cvr_follow_up_actions ca WHERE ca.visit_id = cv.id AND ca.assigned_to IN (${placeholders})))`
        );
        params.push(...scopeUsers, ...scopeUsers, ...scopeUsers);
    }

    if (tab === 'my_visits') {
        conditions.push(
            `(cv.created_by = ? OR EXISTS (SELECT 1 FROM cvr_participants cp WHERE cp.visit_id = cv.id AND cp.username = ?))`
        );
        params.push(actor.username, actor.username);
    } else if (tab === 'upcoming') {
        conditions.push(`cv.status IN ('SCHEDULED', 'RESCHEDULED') AND cv.visit_date >= CURDATE()`);
    } else if (tab === 'pending_documentation') {
        conditions.push(`cv.status IN ('SCHEDULED', 'IN_PROGRESS') AND cv.visit_date <= CURDATE() AND (cv.discussion_summary IS NULL OR cv.discussion_summary = '')`);
    }

    if (status) {
        conditions.push('cv.status = ?');
        params.push(status);
    }
    if (meetingMode) {
        conditions.push('cv.meeting_mode = ?');
        params.push(meetingMode);
    }
    if (customerId) {
        conditions.push('cv.customer_id = ?');
        params.push(customerId);
    }
    if (participant) {
        conditions.push(
            `(cv.created_by = ? OR EXISTS (SELECT 1 FROM cvr_participants cp WHERE cp.visit_id = cv.id AND cp.username = ?))`
        );
        params.push(participant, participant);
    }
    if (startDate) {
        conditions.push('cv.visit_date >= ?');
        params.push(startDate);
    }
    if (endDate) {
        conditions.push('cv.visit_date <= ?');
        params.push(endDate);
    }
    if (search) {
        const term = `%${search.trim()}%`;
        conditions.push(
            `(cv.title LIKE ? OR cv.visit_code LIKE ? OR cv.purpose LIKE ? OR c.company_name LIKE ? OR c.display_name LIKE ? OR cv.contact_name LIKE ?)`
        );
        params.push(term, term, term, term, term, term);
    }

    const whereClause = conditions.join(' AND ');
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const offset = (safePage - 1) * safeLimit;

    const [[countRow]] = await appDB.query(
        `SELECT COUNT(*) AS total
         FROM customer_visits cv
         LEFT JOIN customers c ON cv.customer_id = c.customer_id
         WHERE ${whereClause}`,
        params
    );

    const [rows] = await appDB.query(
        `SELECT
            cv.*,
            COALESCE(NULLIF(c.display_name, ''), NULLIF(c.company_name, ''), CONCAT(COALESCE(c.first_name, ''), ' ', COALESCE(c.last_name, '')), cv.customer_id) AS customer_name,
            c.company_name AS customer_company,
            u.name AS created_by_name,
            (SELECT COUNT(*) FROM cvr_participants cp WHERE cp.visit_id = cv.id) AS participant_count,
            (SELECT COUNT(*) FROM cvr_follow_up_actions ca WHERE ca.visit_id = cv.id) AS total_actions,
            (SELECT COUNT(*) FROM cvr_follow_up_actions ca WHERE ca.visit_id = cv.id AND ca.status IN ('PENDING', 'IN_PROGRESS')) AS pending_actions,
            (SELECT COUNT(*) FROM cvr_follow_up_actions ca WHERE ca.visit_id = cv.id AND ca.status IN ('PENDING', 'IN_PROGRESS') AND ca.due_date < CURDATE()) AS overdue_actions,
            (SELECT COUNT(*) FROM cvr_findings cf WHERE cf.visit_id = cv.id) AS findings_count
         FROM customer_visits cv
         LEFT JOIN customers c ON cv.customer_id = c.customer_id
         LEFT JOIN users u ON cv.created_by = u.username
         WHERE ${whereClause}
         ORDER BY cv.visit_date DESC, cv.start_time DESC, cv.id DESC
         LIMIT ? OFFSET ?`,
        [...params, safeLimit, offset]
    );

    return {
        visits: rows,
        total: Number(countRow?.total || 0),
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(Number(countRow?.total || 0) / safeLimit)
    };
}

export async function getCalendarVisits(actor, startDate, endDate) {
    const result = await getVisits(actor, {
        startDate,
        endDate,
        page: 1,
        limit: 200
    });
    return result.visits;
}

export async function getCustomerVisitHistory(actor, customerId) {
    const result = await getVisits(actor, {
        customerId,
        page: 1,
        limit: 100
    });
    return result.visits;
}

export async function getVisitById(actor, visitId) {
    const visit = await checkVisitAccess(actor, visitId);
    if (!visit) {
        const err = new Error('Customer visit not found');
        err.status = 404;
        throw err;
    }

    const [[enrichedVisit]] = await appDB.query(
        `SELECT
            cv.*,
            COALESCE(NULLIF(c.display_name, ''), NULLIF(c.company_name, ''), CONCAT(COALESCE(c.first_name, ''), ' ', COALESCE(c.last_name, '')), cv.customer_id) AS customer_name,
            c.company_name AS customer_company,
            c.primary_email AS customer_email,
            c.primary_phone_number AS customer_phone,
            u.name AS created_by_name,
            du.name AS documented_by_name
         FROM customer_visits cv
         LEFT JOIN customers c ON cv.customer_id = c.customer_id
         LEFT JOIN users u ON cv.created_by = u.username
         LEFT JOIN users du ON cv.documented_by = du.username
         WHERE cv.id = ?`,
        [visitId]
    );

    const [participants] = await appDB.query(
        `SELECT cp.*, u.name, u.email, r.name AS roleName
         FROM cvr_participants cp
         LEFT JOIN users u ON cp.username = u.username
         LEFT JOIN roles r ON u.role_id = r.id
         WHERE cp.visit_id = ?
         ORDER BY FIELD(cp.role, 'HOST', 'PARTICIPANT', 'OBSERVER'), u.name ASC`,
        [visitId]
    );

    const [findings] = await appDB.query(
        `SELECT cf.*, u.name AS created_by_name
         FROM cvr_findings cf
         LEFT JOIN users u ON cf.created_by = u.username
         WHERE cf.visit_id = ?
         ORDER BY cf.created_at DESC`,
        [visitId]
    );

    const [actions] = await appDB.query(
        `SELECT ca.*,
                au.name AS assigned_to_name,
                cu.name AS created_by_name,
                t.status AS linked_task_status
         FROM cvr_follow_up_actions ca
         LEFT JOIN users au ON ca.assigned_to = au.username
         LEFT JOIN users cu ON ca.created_by = cu.username
         LEFT JOIN tasks t ON ca.task_id = t.id
         WHERE ca.visit_id = ?
         ORDER BY FIELD(ca.status, 'IN_PROGRESS', 'PENDING', 'COMPLETED', 'CANCELLED'), ca.due_date ASC, ca.id DESC`,
        [visitId]
    );

    const [activities] = await appDB.query(
        `SELECT act.*, u.name AS actor_name
         FROM cvr_activities act
         LEFT JOIN users u ON act.actor_id = u.username
         WHERE act.visit_id = ?
         ORDER BY act.created_at DESC
         LIMIT 50`,
        [visitId]
    );

    let parsedPoints = [];
    if (enrichedVisit.expected_discussion_points) {
        try {
            parsedPoints = typeof enrichedVisit.expected_discussion_points === 'string'
                ? JSON.parse(enrichedVisit.expected_discussion_points)
                : enrichedVisit.expected_discussion_points;
        } catch {
            parsedPoints = [];
        }
    }

    let parsedContacts = [];
    if (enrichedVisit.customer_contacts) {
        try {
            parsedContacts = typeof enrichedVisit.customer_contacts === 'string'
                ? JSON.parse(enrichedVisit.customer_contacts)
                : enrichedVisit.customer_contacts;
        } catch {
            parsedContacts = [];
        }
    }
    if ((!Array.isArray(parsedContacts) || parsedContacts.length === 0) && enrichedVisit.contact_name) {
        parsedContacts = [{
            id: enrichedVisit.contact_id || 'primary',
            name: enrichedVisit.contact_name,
            email: enrichedVisit.contact_email || '',
            phone: enrichedVisit.contact_phone || ''
        }];
    }

    return {
        ...enrichedVisit,
        expected_discussion_points: Array.isArray(parsedPoints) ? parsedPoints : [],
        customer_contacts: Array.isArray(parsedContacts) ? parsedContacts : [],
        participants,
        findings,
        follow_up_actions: actions,
        activities
    };
}

export async function createVisit(actor, data) {
    const {
        customer_id,
        contact_id = null,
        contact_name = null,
        contact_email = null,
        contact_phone = null,
        customer_contacts = [],
        title,
        meeting_type = 'Account Review',
        meeting_mode = 'CUSTOMER_LOCATION',
        location_details = null,
        purpose = null,
        visit_date,
        start_time = null,
        end_time = null,
        agenda = null,
        expected_discussion_points = [],
        participants = []
    } = data;

    if (!customer_id || !title?.trim() || !visit_date) {
        const err = new Error('Customer, meeting title, and visit date are required');
        err.status = 400;
        throw err;
    }

    if (!VALID_MODES.includes(meeting_mode)) {
        const err = new Error('Invalid meeting mode');
        err.status = 400;
        throw err;
    }

    const normalizedContacts = Array.isArray(customer_contacts)
        ? customer_contacts.filter((c) => c && (c.name || c.email || c.phone))
        : [];
    const primaryContact = normalizedContacts[0] || null;
    const finalContactId = contact_id || primaryContact?.id || null;
    const finalContactName = contact_name || primaryContact?.name || null;
    const finalContactEmail = contact_email || primaryContact?.email || null;
    const finalContactPhone = contact_phone || primaryContact?.phone || null;

    const [result] = await appDB.query(
        `INSERT INTO customer_visits (
            customer_id, contact_id, contact_name, contact_email, contact_phone, customer_contacts,
            title, meeting_type, meeting_mode, location_details, purpose,
            visit_date, start_time, end_time, status,
            agenda, expected_discussion_points, created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SCHEDULED', ?, ?, ?, ?, NOW(), NOW())`,
        [
            customer_id,
            finalContactId,
            finalContactName,
            finalContactEmail,
            finalContactPhone,
            JSON.stringify(normalizedContacts),
            title.trim(),
            meeting_type || 'Account Review',
            meeting_mode,
            location_details || null,
            purpose || null,
            visit_date,
            start_time || null,
            end_time || null,
            agenda || null,
            JSON.stringify(Array.isArray(expected_discussion_points) ? expected_discussion_points : []),
            actor.username,
            actor.username
        ]
    );

    const visitId = result.insertId;
    const visitCode = await generateVisitCode(visitId);
    await appDB.query(`UPDATE customer_visits SET visit_code = ? WHERE id = ?`, [visitCode, visitId]);

    // Insert participants (ensure creator is HOST)
    const participantMap = new Map();
    participantMap.set(actor.username, 'HOST');
    if (Array.isArray(participants)) {
        for (const p of participants) {
            const uname = typeof p === 'string' ? p : p?.username;
            const role = typeof p === 'object' && p?.role ? p.role : 'PARTICIPANT';
            if (uname && !participantMap.has(uname)) {
                participantMap.set(uname, role);
            }
        }
    }

    for (const [uname, role] of participantMap.entries()) {
        await appDB.query(
            `INSERT INTO cvr_participants (visit_id, username, role, attendance_status)
             VALUES (?, ?, ?, 'INVITED')`,
            [visitId, uname, role]
        );
    }

    await logCvrActivity(visitId, actor.username, 'VISIT_SCHEDULED', {
        title: title.trim(),
        visit_date,
        meeting_mode,
        participants: Array.from(participantMap.keys())
    });

    await logActivity({
        username: actor.username,
        action: 'CVR_VISIT_CREATED',
        resourceType: 'CustomerVisit',
        resourceId: visitId.toString(),
        details: { title: title.trim(), customer_id, visit_date }
    });

    const created = await getVisitById(actor, visitId);
    notifyVisitParticipants(created, Array.from(participantMap.keys()), actor.name || actor.username);

    return created;
}

export async function updateVisit(actor, visitId, data) {
    const existing = await checkVisitAccess(actor, visitId);
    if (!existing) {
        const err = new Error('Customer visit not found');
        err.status = 404;
        throw err;
    }

    if (existing.created_by !== actor.username && !hasManageAll(actor) && !actor.permissions?.includes('cvr.update')) {
        const err = new Error('Forbidden: You cannot update this visit');
        err.status = 403;
        throw err;
    }

    const {
        customer_id = existing.customer_id,
        contact_id = existing.contact_id,
        contact_name = existing.contact_name,
        contact_email = existing.contact_email,
        contact_phone = existing.contact_phone,
        customer_contacts,
        title = existing.title,
        meeting_type = existing.meeting_type,
        meeting_mode = existing.meeting_mode,
        location_details = existing.location_details,
        purpose = existing.purpose,
        visit_date = existing.visit_date,
        start_time = existing.start_time,
        end_time = existing.end_time,
        status = existing.status,
        agenda = existing.agenda,
        expected_discussion_points,
        participants
    } = data;

    if (!VALID_MODES.includes(meeting_mode)) {
        const err = new Error('Invalid meeting mode');
        err.status = 400;
        throw err;
    }
    if (!VALID_STATUSES.includes(status)) {
        const err = new Error('Invalid visit status');
        err.status = 400;
        throw err;
    }

    const pointsJson = expected_discussion_points !== undefined
        ? JSON.stringify(Array.isArray(expected_discussion_points) ? expected_discussion_points : [])
        : (typeof existing.expected_discussion_points === 'string'
            ? existing.expected_discussion_points
            : JSON.stringify(existing.expected_discussion_points || []));

    const hasContactsArray = Array.isArray(customer_contacts);
    const normalizedContacts = hasContactsArray
        ? customer_contacts.filter((c) => c && (c.name || c.email || c.phone))
        : null;
    const contactsJson = hasContactsArray
        ? JSON.stringify(normalizedContacts)
        : (typeof existing.customer_contacts === 'string'
            ? existing.customer_contacts
            : JSON.stringify(existing.customer_contacts || []));
    const primaryContact = normalizedContacts?.[0] || null;

    await appDB.query(
        `UPDATE customer_visits SET
            customer_id = ?, contact_id = ?, contact_name = ?, contact_email = ?, contact_phone = ?, customer_contacts = ?,
            title = ?, meeting_type = ?, meeting_mode = ?, location_details = ?, purpose = ?,
            visit_date = ?, start_time = ?, end_time = ?, status = ?,
            agenda = ?, expected_discussion_points = ?, updated_by = ?, updated_at = NOW()
         WHERE id = ?`,
        [
            customer_id,
            hasContactsArray ? (primaryContact?.id || null) : (contact_id || null),
            hasContactsArray ? (primaryContact?.name || null) : (contact_name || null),
            hasContactsArray ? (primaryContact?.email || null) : (contact_email || null),
            hasContactsArray ? (primaryContact?.phone || null) : (contact_phone || null),
            contactsJson,
            title.trim(), meeting_type, meeting_mode, location_details || null, purpose || null,
            visit_date, start_time || null, end_time || null, status,
            agenda || null, pointsJson, actor.username, visitId
        ]
    );

    if (Array.isArray(participants)) {
        await appDB.query(`DELETE FROM cvr_participants WHERE visit_id = ?`, [visitId]);
        const participantMap = new Map();
        participantMap.set(existing.created_by, 'HOST');
        for (const p of participants) {
            const uname = typeof p === 'string' ? p : p?.username;
            const role = typeof p === 'object' && p?.role ? p.role : 'PARTICIPANT';
            if (uname && !participantMap.has(uname)) {
                participantMap.set(uname, role);
            }
        }
        for (const [uname, role] of participantMap.entries()) {
            await appDB.query(
                `INSERT INTO cvr_participants (visit_id, username, role, attendance_status)
                 VALUES (?, ?, ?, 'INVITED')`,
                [visitId, uname, role]
            );
        }
    }

    await logCvrActivity(visitId, actor.username, 'VISIT_UPDATED', { title, status, visit_date });
    return getVisitById(actor, visitId);
}

export async function documentVisit(actor, visitId, data) {
    const existing = await checkVisitAccess(actor, visitId);
    if (!existing) {
        const err = new Error('Customer visit not found');
        err.status = 404;
        throw err;
    }

    const {
        discussion_summary,
        key_decisions,
        customer_feedback,
        outcome,
        status = 'COMPLETED',
        attendance = []
    } = data;

    if (outcome && !VALID_OUTCOMES.includes(outcome)) {
        const err = new Error('Invalid meeting outcome');
        err.status = 400;
        throw err;
    }
    if (status && !VALID_STATUSES.includes(status)) {
        const err = new Error('Invalid visit status');
        err.status = 400;
        throw err;
    }

    await appDB.query(
        `UPDATE customer_visits SET
            discussion_summary = ?,
            key_decisions = ?,
            customer_feedback = ?,
            outcome = ?,
            status = ?,
            documented_by = ?,
            documented_at = NOW(),
            completed_at = CASE WHEN ? = 'COMPLETED' AND completed_at IS NULL THEN NOW() ELSE completed_at END,
            updated_by = ?,
            updated_at = NOW()
         WHERE id = ?`,
        [
            discussion_summary ?? existing.discussion_summary,
            key_decisions ?? existing.key_decisions,
            customer_feedback ?? existing.customer_feedback,
            outcome ?? existing.outcome,
            status,
            actor.username,
            status,
            actor.username,
            visitId
        ]
    );

    if (Array.isArray(attendance) && attendance.length > 0) {
        for (const item of attendance) {
            if (item.username && ['INVITED', 'ATTENDED', 'ABSENT'].includes(item.attendance_status)) {
                await appDB.query(
                    `UPDATE cvr_participants SET attendance_status = ? WHERE visit_id = ? AND username = ?`,
                    [item.attendance_status, visitId, item.username]
                );
            }
        }
    }

    await logCvrActivity(visitId, actor.username, 'VISIT_DOCUMENTED', { status, outcome });
    return getVisitById(actor, visitId);
}

export async function deleteVisit(actor, visitId) {
    const existing = await checkVisitAccess(actor, visitId);
    if (!existing) {
        const err = new Error('Customer visit not found');
        err.status = 404;
        throw err;
    }

    if (existing.created_by !== actor.username && !hasManageAll(actor)) {
        const err = new Error('Forbidden: Only the creator or an admin can delete this visit');
        err.status = 403;
        throw err;
    }

    await appDB.query(`DELETE FROM customer_visits WHERE id = ?`, [visitId]);
    await logActivity({
        username: actor.username,
        action: 'CVR_VISIT_DELETED',
        resourceType: 'CustomerVisit',
        resourceId: visitId.toString(),
        details: { title: existing.title, visit_code: existing.visit_code }
    });
    return { deleted: true };
}

// ==========================================
// FINDINGS (Opportunities, Upsells, Concerns, Issues)
// ==========================================

export async function addFinding(actor, visitId, data) {
    const visit = await checkVisitAccess(actor, visitId);
    if (!visit) {
        const err = new Error('Customer visit not found');
        err.status = 404;
        throw err;
    }

    const {
        finding_type = 'OPPORTUNITY',
        title,
        description = null,
        severity = 'MEDIUM',
        estimated_value = null,
        linked_ticket_ref = null
    } = data;

    if (!title?.trim()) {
        const err = new Error('Finding title is required');
        err.status = 400;
        throw err;
    }
    if (!VALID_FINDING_TYPES.includes(finding_type)) {
        const err = new Error('Invalid finding type');
        err.status = 400;
        throw err;
    }

    const [result] = await appDB.query(
        `INSERT INTO cvr_findings (visit_id, finding_type, title, description, severity, estimated_value, status, linked_ticket_ref, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, NOW(), NOW())`,
        [visitId, finding_type, title.trim(), description || null, severity, estimated_value || null, linked_ticket_ref || null, actor.username]
    );

    await logCvrActivity(visitId, actor.username, 'FINDING_ADDED', { finding_type, title: title.trim() });
    const [rows] = await appDB.query(`SELECT * FROM cvr_findings WHERE id = ?`, [result.insertId]);
    return rows[0];
}

export async function updateFinding(actor, visitId, findingId, data) {
    await checkVisitAccess(actor, visitId);
    const [rows] = await appDB.query(`SELECT * FROM cvr_findings WHERE id = ? AND visit_id = ?`, [findingId, visitId]);
    if (rows.length === 0) {
        const err = new Error('Finding not found');
        err.status = 404;
        throw err;
    }
    const existing = rows[0];

    await appDB.query(
        `UPDATE cvr_findings SET
            finding_type = ?, title = ?, description = ?, severity = ?,
            estimated_value = ?, status = ?, linked_ticket_ref = ?, updated_at = NOW()
         WHERE id = ? AND visit_id = ?`,
        [
            data.finding_type || existing.finding_type,
            data.title?.trim() || existing.title,
            data.description !== undefined ? data.description : existing.description,
            data.severity || existing.severity,
            data.estimated_value !== undefined ? data.estimated_value : existing.estimated_value,
            data.status || existing.status,
            data.linked_ticket_ref !== undefined ? data.linked_ticket_ref : existing.linked_ticket_ref,
            findingId,
            visitId
        ]
    );

    const [updated] = await appDB.query(`SELECT * FROM cvr_findings WHERE id = ?`, [findingId]);
    return updated[0];
}

export async function deleteFinding(actor, visitId, findingId) {
    await checkVisitAccess(actor, visitId);
    await appDB.query(`DELETE FROM cvr_findings WHERE id = ? AND visit_id = ?`, [findingId, visitId]);
    return { deleted: true };
}

export async function promoteFindingToOpportunity(actor, visitId, findingId) {
    const visit = await checkVisitAccess(actor, visitId);
    const [rows] = await appDB.query(`SELECT * FROM cvr_findings WHERE id = ? AND visit_id = ?`, [findingId, visitId]);
    if (rows.length === 0) {
        const err = new Error('Finding not found');
        err.status = 404;
        throw err;
    }
    const finding = rows[0];
    if (finding.linked_opportunity_id) {
        return { opportunity_id: finding.linked_opportunity_id, alreadyLinked: true };
    }

    const oppId = `OPP-${Date.now().toString(36).toUpperCase()}`;
    const today = new Date().toISOString().split('T')[0];

    await createOpportunity({
        opportunity_id: oppId,
        opportunity_date: today,
        customer_id: visit.customer_id,
        customer_details: { name: visit.contact_name || '' },
        opportunity_type: finding.finding_type === 'UPSELL' ? 'Existing' : 'New',
        referred_by: `CVR ${visit.visit_code || visitId}`,
        owner: actor.username,
        product_services: finding.title,
        remarks: finding.description || `Promoted from CVR: ${visit.title}`,
        opportunity_value: finding.estimated_value || 0
    });

    await appDB.query(
        `UPDATE cvr_findings SET linked_opportunity_id = ?, status = 'CONVERTED', updated_at = NOW() WHERE id = ?`,
        [oppId, findingId]
    );
    await logCvrActivity(visitId, actor.username, 'FINDING_PROMOTED_TO_OPPORTUNITY', { findingId, opportunity_id: oppId });

    return { opportunity_id: oppId, alreadyLinked: false };
}

// ==========================================
// FOLLOW-UP ACTIONS (with Task integration)
// ==========================================

export async function getFollowUpActions(actor, filters = {}) {
    const { status, assignedTo, overdueOnly, page = 1, limit = 30 } = filters;
    const orgWide = hasOrgWideView(actor);
    const conditions = ['1=1'];
    const params = [];

    if (!orgWide) {
        const teamMembers = await getTeamMemberUsernames(actor.username);
        const scopeUsers = [actor.username, ...teamMembers];
        const placeholders = scopeUsers.map(() => '?').join(',');
        conditions.push(`(ca.assigned_to IN (${placeholders}) OR ca.created_by IN (${placeholders}))`);
        params.push(...scopeUsers, ...scopeUsers);
    }

    if (status) {
        conditions.push('ca.status = ?');
        params.push(status);
    }
    if (assignedTo) {
        conditions.push('ca.assigned_to = ?');
        params.push(assignedTo);
    }
    if (overdueOnly === 'true' || overdueOnly === true) {
        conditions.push(`ca.status IN ('PENDING', 'IN_PROGRESS') AND ca.due_date < CURDATE()`);
    }

    const whereClause = conditions.join(' AND ');
    const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const offset = (safePage - 1) * safeLimit;

    const [rows] = await appDB.query(
        `SELECT ca.*,
                cv.visit_code, cv.title AS visit_title, cv.visit_date, cv.customer_id,
                COALESCE(NULLIF(c.display_name, ''), NULLIF(c.company_name, ''), cv.customer_id) AS customer_name,
                au.name AS assigned_to_name,
                cu.name AS created_by_name,
                t.status AS linked_task_status
         FROM cvr_follow_up_actions ca
         JOIN customer_visits cv ON ca.visit_id = cv.id
         LEFT JOIN customers c ON cv.customer_id = c.customer_id
         LEFT JOIN users au ON ca.assigned_to = au.username
         LEFT JOIN users cu ON ca.created_by = cu.username
         LEFT JOIN tasks t ON ca.task_id = t.id
         WHERE ${whereClause}
         ORDER BY FIELD(ca.status, 'IN_PROGRESS', 'PENDING', 'COMPLETED', 'CANCELLED'), ca.due_date ASC, ca.id DESC
         LIMIT ? OFFSET ?`,
        [...params, safeLimit, offset]
    );

    return rows;
}

export async function addFollowUpAction(actor, visitId, data) {
    const visit = await checkVisitAccess(actor, visitId);
    if (!visit) {
        const err = new Error('Customer visit not found');
        err.status = 404;
        throw err;
    }

    const {
        title,
        description = null,
        assigned_to,
        priority = 'MEDIUM',
        due_date = null,
        sync_to_task = true
    } = data;

    if (!title?.trim()) {
        const err = new Error('Follow-up action title is required');
        err.status = 400;
        throw err;
    }

    const targetAssignee = assigned_to || actor.username;
    const safePriority = VALID_PRIORITIES.includes(priority) ? priority : 'MEDIUM';

    let linkedTaskId = null;
    if (sync_to_task) {
        try {
            const task = await taskService.createTask(actor, {
                title: `[CVR] ${title.trim()}`,
                description: `${description ? description + '\n\n' : ''}Customer Visit: ${visit.title} (${visit.visit_code || visitId})`,
                assignedTo: targetAssignee,
                priority: safePriority,
                category: 'Customer Visit',
                dueDate: due_date || null
            });
            linkedTaskId = task?.id || null;
        } catch (err) {
            // If actor lacks tasks.create_for_others or team-lead scope for this assignee,
            // we still create the CVR follow-up action without failing the visit workflow.
            console.warn('[CVR] Could not auto-sync follow-up action to tasks:', err.message);
        }
    }

    const [result] = await appDB.query(
        `INSERT INTO cvr_follow_up_actions (
            visit_id, title, description, assigned_to, priority, due_date,
            status, task_id, created_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, NOW(), NOW())`,
        [visitId, title.trim(), description || null, targetAssignee, safePriority, due_date || null, linkedTaskId, actor.username]
    );

    const actionId = result.insertId;
    await logCvrActivity(visitId, actor.username, 'ACTION_ASSIGNED', {
        actionId,
        title: title.trim(),
        assigned_to: targetAssignee,
        due_date,
        linkedTaskId
    });

    const [[createdAction]] = await appDB.query(
        `SELECT ca.*, au.name AS assigned_to_name, cu.name AS created_by_name
         FROM cvr_follow_up_actions ca
         LEFT JOIN users au ON ca.assigned_to = au.username
         LEFT JOIN users cu ON ca.created_by = cu.username
         WHERE ca.id = ?`,
        [actionId]
    );

    notifyActionAssignee(visit, createdAction, actor.name || actor.username);
    return createdAction;
}

export async function updateFollowUpAction(actor, visitId, actionId, data) {
    await checkVisitAccess(actor, visitId);
    const [rows] = await appDB.query(
        `SELECT * FROM cvr_follow_up_actions WHERE id = ? AND visit_id = ?`,
        [actionId, visitId]
    );
    if (rows.length === 0) {
        const err = new Error('Follow-up action not found');
        err.status = 404;
        throw err;
    }
    const existing = rows[0];

    const isAssignee = existing.assigned_to === actor.username;
    const isCreator = existing.created_by === actor.username;
    if (!isAssignee && !isCreator && !hasManageAll(actor) && !actor.permissions?.includes('cvr.assign_actions')) {
        const err = new Error('Forbidden: You cannot update this follow-up action');
        err.status = 403;
        throw err;
    }

    const nextStatus = data.status && VALID_ACTION_STATUSES.includes(data.status) ? data.status : existing.status;
    const nextPriority = data.priority && VALID_PRIORITIES.includes(data.priority) ? data.priority : existing.priority;
    const isCompleted = nextStatus === 'COMPLETED';

    await appDB.query(
        `UPDATE cvr_follow_up_actions SET
            title = ?,
            description = ?,
            assigned_to = ?,
            priority = ?,
            due_date = ?,
            status = ?,
            progress_notes = ?,
            completed_by = ?,
            completed_at = ?,
            updated_at = NOW()
         WHERE id = ? AND visit_id = ?`,
        [
            data.title?.trim() || existing.title,
            data.description !== undefined ? data.description : existing.description,
            data.assigned_to || existing.assigned_to,
            nextPriority,
            data.due_date !== undefined ? data.due_date : existing.due_date,
            nextStatus,
            data.progress_notes !== undefined ? data.progress_notes : existing.progress_notes,
            isCompleted ? (existing.completed_by || actor.username) : null,
            isCompleted ? (existing.completed_at || new Date()) : null,
            actionId,
            visitId
        ]
    );

    // Sync status back to linked task if present
    if (existing.task_id && data.status) {
        const taskStatusMap = {
            PENDING: 'TODO',
            IN_PROGRESS: 'IN_PROGRESS',
            COMPLETED: 'COMPLETED',
            CANCELLED: 'CANCELLED'
        };
        const mappedStatus = taskStatusMap[nextStatus];
        if (mappedStatus) {
            try {
                await taskService.changeTaskStatus(actor, existing.task_id, mappedStatus);
            } catch (err) {
                console.warn('[CVR] Could not sync action status to linked task:', err.message);
            }
        }
    }

    await logCvrActivity(visitId, actor.username, 'ACTION_UPDATED', {
        actionId,
        status: nextStatus,
        progress_notes: data.progress_notes
    });

    const [[updated]] = await appDB.query(
        `SELECT ca.*, au.name AS assigned_to_name, cu.name AS created_by_name, t.status AS linked_task_status
         FROM cvr_follow_up_actions ca
         LEFT JOIN users au ON ca.assigned_to = au.username
         LEFT JOIN users cu ON ca.created_by = cu.username
         LEFT JOIN tasks t ON ca.task_id = t.id
         WHERE ca.id = ?`,
        [actionId]
    );
    return updated;
}

export async function deleteFollowUpAction(actor, visitId, actionId) {
    await checkVisitAccess(actor, visitId);
    await appDB.query(`DELETE FROM cvr_follow_up_actions WHERE id = ? AND visit_id = ?`, [actionId, visitId]);
    await logCvrActivity(visitId, actor.username, 'ACTION_DELETED', { actionId });
    return { deleted: true };
}
