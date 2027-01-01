import {
    getAllLeaveTypes,
    getLeaveTypeById,
    createLeaveRequest,
    updateLeaveStatus,
    getLeaveRequests,
    getLeaveRequestById,
    getUserLeaveBalances,
    initializeBalancesForUser,
    getAllHolidays,
    getActiveHolidayTheme,
    createLeaveType,
    updateLeaveType,
    deleteLeaveType,
    createHoliday,
    updateHoliday,
    deleteHoliday,
    copyHolidaysToNextYear,
    countPendingLeaveRequests,
    getPermissionSettings,
    updatePermissionSettings,
    getAllUserBalances,
    adjustUserBalance
} from "../models/leaveModel.js";
import { 
    createPermissionRequest, 
    getPermissionRequests, 
    updatePermissionStatus,
    countPendingPermissionRequests 
} from "../models/permissionRequestModel.js";
import { logActivity } from "../models/activityLogModel.js";
import { calculateWorkingDays, calculateLeaveDurationDetails } from "../utils/leaveUtils.js";
import { sendLeaveApplicationNotice, sendLeaveDecisionNotice } from "../services/leaveNotificationService.js";
import { PERMISSIONS } from "../constants/permissions.js";

/**
 * Get all available leave types
 */
async function getLeaveTypesController(req, res) {
    try {
        const types = await getAllLeaveTypes();
        res.status(200).json(types);
    } catch (error) {
        console.error("Error in getLeaveTypesController:", error);
        res.status(500).json({ error: "Failed to fetch leave types" });
    }
}

/**
 * Apply for a new leave
 */
async function applyLeaveController(req, res) {
    try {
        const { leave_type_id, start_date, end_date, half_day_type, reason, target_user_id } = req.body;
        let userId = req.user.username;

        if (target_user_id && target_user_id !== userId) {
            const canApplyForOthers = req.user.roleKey === 'admin' || 
                req.user.permissions?.includes(PERMISSIONS.LEAVES_APPROVE) ||
                req.user.permissions?.includes(PERMISSIONS.LEAVES_VIEW_ALL);
            if (!canApplyForOthers) {
                return res.status(403).json({ error: "Insufficient permission to apply leave for other employees" });
            }
            userId = target_user_id;
        }

        if (!leave_type_id || !start_date || !end_date || !reason) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        // 1. Get holidays for the period (handling multi-year spans and timezone-safe date extraction)
        const startYear = new Date(start_date).getFullYear();
        const endYear = new Date(end_date).getFullYear();
        const holidaysStart = await getAllHolidays(startYear);
        const holidaysEnd = (startYear !== endYear) ? await getAllHolidays(endYear) : [];
        const allHolidays = [...holidaysStart, ...holidaysEnd];

        const holidayDates = allHolidays.map(h => {
            if (!h.holiday_date) return null;
            if (typeof h.holiday_date === 'string') return h.holiday_date.split('T')[0];
            const d = new Date(h.holiday_date);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        }).filter(Boolean);

        // 2. Calculate working duration and breakdown details (excluding Sundays and holidays)
        const durationDetails = calculateLeaveDurationDetails(start_date, end_date, allHolidays, half_day_type);
        const duration = durationDetails.workingDays;

        if (duration <= 0) {
            return res.status(400).json({ error: "Selected dates fall entirely on Sundays or Public Holidays. No working days to deduct." });
        }

        // 3. Check leave balance (simplified for now, actual implementation would check if enough days remain)
        const balances = await getUserLeaveBalances(userId, new Date(start_date).getFullYear());
        const typeBalance = balances.find(b => b.leave_type_id === parseInt(leave_type_id));
        
        if (typeBalance && typeBalance.remaining < duration) {
             // Optional: Allow negative balance or strictly restrict? 
        }

        const requestId = await createLeaveRequest({
            user_id: userId,
            leave_type_id,
            start_date,
            end_date,
            duration_days: duration,
            half_day_type,
            reason
        });

        await logActivity({
            username: userId,
            action: 'APPLY_LEAVE',
            resourceType: 'LeaveRequest',
            resourceId: requestId,
            ipAddress: req.ip,
            details: { duration, type_id: leave_type_id }
        });

        // Trigger emails: To Admin (with approval link) & To Applicant (acknowledgement)
        sendLeaveApplicationNotice({
            requestId,
            userId,
            leaveTypeId: parseInt(leave_type_id),
            startDate: start_date,
            endDate: end_date,
            duration,
            halfDayType: half_day_type,
            reason,
            durationDetails
        }).catch(err => console.error("Error sending leave application notice:", err));

        res.status(201).json({
            message: "Leave request submitted successfully",
            request_id: requestId,
            duration_days: duration
        });
    } catch (error) {
        console.error("Error in applyLeaveController:", error);
        res.status(500).json({ error: error.message || "Failed to submit leave request" });
    }
}

/**
 * Get leave requests with filters
 */
async function getMyLeavesController(req, res) {
    try {
        const userId = req.user.username;
        const leaves = await getLeaveRequests({ user_id: userId, ...req.query });
        res.status(200).json(leaves);
    } catch (error) {
        console.error("Error in getMyLeavesController:", error);
        res.status(500).json({ error: "Failed to fetch your leave requests" });
    }
}

/**
 * Get all leave requests (Admin/Manager only)
 */
async function getAllLeavesController(req, res) {
    try {
        const leaves = await getLeaveRequests(req.query);
        res.status(200).json(leaves);
    } catch (error) {
        console.error("Error in getAllLeavesController:", error);
        res.status(500).json({ error: "Failed to fetch all leave requests" });
    }
}

/**
 * Update leave status (Approve/Reject)
 */
async function actionLeaveController(req, res) {
    try {
        const { requestId } = req.params;
        const { status, comments } = req.body;
        const actionedBy = req.user.username;

        if (!['approved', 'rejected', 'cancelled'].includes(status)) {
            return res.status(400).json({ error: "Invalid status" });
        }

        const success = await updateLeaveStatus(requestId, status, actionedBy, comments);
        
        if (!success) {
            return res.status(404).json({ error: "Leave request not found" });
        }

        await logActivity({
            username: actionedBy,
            action: `LEAVE_${status.toUpperCase()}`,
            resourceType: 'LeaveRequest',
            resourceId: requestId,
            ipAddress: req.ip,
            details: { status, comments }
        });

        // Trigger email notification to applicant
        sendLeaveDecisionNotice({
            requestId,
            status,
            actionedBy,
            comments
        }).catch(err => console.error("Error sending leave decision notice:", err));

        res.status(200).json({ message: `Leave request ${status} successfully` });
    } catch (error) {
        console.error("Error in actionLeaveController:", error);
        res.status(500).json({ error: "Failed to update leave status" });
    }
}

/**
 * Get leave balances for the user
 */
async function getMyBalancesController(req, res) {
    try {
        const userId = req.user.username;
        const year = req.query.year || new Date().getFullYear();
        
        let balances = await getUserLeaveBalances(userId, year);
        
        if (balances.length === 0) {
            await initializeBalancesForUser(userId, year);
            balances = await getUserLeaveBalances(userId, year);
        }
        
        res.status(200).json(balances);
    } catch (error) {
        console.error("Error in getMyBalancesController:", error);
        res.status(500).json({ error: "Failed to fetch leave balances" });
    }
}

/**
 * Get holidays
 */
async function getHolidaysController(req, res) {
    try {
        const year = req.query.year;
        const holidays = await getAllHolidays(year);
        res.status(200).json(holidays);
    } catch (error) {
        console.error("Error in getHolidaysController:", error);
        res.status(500).json({ error: "Failed to fetch holidays" });
    }
}

/**
 * Admin: Create leave type
 */
async function createLeaveTypeController(req, res) {
    try {
        const id = await createLeaveType(req.body);
        res.status(201).json({ id, message: "Leave type created" });
    } catch (error) {
        res.status(500).json({ error: "Failed to create leave type" });
    }
}

/**
 * Admin: Update leave type
 */
async function updateLeaveTypeController(req, res) {
    try {
        const success = await updateLeaveType(req.params.id, req.body);
        if (!success) return res.status(404).json({ error: "Leave type not found" });
        res.status(200).json({ message: "Leave type updated" });
    } catch (error) {
        res.status(500).json({ error: "Failed to update leave type" });
    }
}

/**
 * Admin: Delete leave type
 */
async function deleteLeaveTypeController(req, res) {
    try {
        await deleteLeaveType(req.params.id);
        res.status(200).json({ message: "Leave type deactivated" });
    } catch (error) {
        res.status(500).json({ error: "Failed to delete leave type" });
    }
}

/**
 * Admin: Add holiday
 */
async function createHolidayController(req, res) {
    try {
        const id = await createHoliday(req.body);
        res.status(201).json({ id, message: "Holiday added" });
    } catch (error) {
        res.status(500).json({ error: "Failed to add holiday" });
    }
}

/**
 * Admin: Update holiday
 */
async function updateHolidayController(req, res) {
    try {
        const success = await updateHoliday(req.params.id, req.body);
        if (!success) return res.status(404).json({ error: "Holiday not found" });
        res.status(200).json({ message: "Holiday updated" });
    } catch (error) {
        res.status(500).json({ error: "Failed to update holiday" });
    }
}

/**
 * Admin: Delete holiday
 */
async function deleteHolidayController(req, res) {
    try {
        await deleteHoliday(req.params.id);
        res.status(200).json({ message: "Holiday removed" });
    } catch (error) {
        res.status(500).json({ error: "Failed to delete holiday" });
    }
}

/**
 * Get counts of pending requests (Leaves + Permissions)
 */
async function getPendingCountsController(req, res) {
    try {
        const [leaveCount, permissionCount] = await Promise.all([
            countPendingLeaveRequests(),
            countPendingPermissionRequests()
        ]);
        
        res.status(200).json({
            leaves: leaveCount,
            permissions: permissionCount,
            total: leaveCount + permissionCount
        });
    } catch (error) {
        console.error("Error in getPendingCountsController:", error);
        res.status(500).json({ error: "Failed to fetch pending counts" });
    }
}

async function getPermissionSettingsController(req, res) {
    try {
        const settings = await getPermissionSettings();
        res.status(200).json(settings);
    } catch (error) {
        console.error("Error in getPermissionSettingsController:", error);
        res.status(500).json({ error: "Failed to fetch permission settings" });
    }
}

async function updatePermissionSettingsController(req, res) {
    try {
        const success = await updatePermissionSettings(req.body);
        if (success) {
            await logActivity({
                username: req.user.username,
                action: 'UPDATE_PERMISSION_SETTINGS',
                resourceType: 'PermissionSettings',
                resourceId: '1',
                ipAddress: req.ip,
                details: req.body
            });
            return res.status(200).json({ message: "Permission settings updated successfully" });
        }
        res.status(400).json({ error: "Failed to update permission settings" });
    } catch (error) {
        console.error("Error in updatePermissionSettingsController:", error);
        res.status(500).json({ error: error.message || "Failed to update permission settings" });
    }
}

async function getAllUserBalancesController(req, res) {
    try {
        const year = req.query.year || new Date().getFullYear();
        const balances = await getAllUserBalances(year);
        res.status(200).json(balances);
    } catch (error) {
        console.error("Error in getAllUserBalancesController:", error);
        res.status(500).json({ error: "Failed to fetch all user balances" });
    }
}

async function adjustUserBalanceController(req, res) {
    try {
        const { userId, leaveTypeId, year, deltaAmount } = req.body;
        if (!userId || !leaveTypeId || !year || deltaAmount === undefined) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        const success = await adjustUserBalance(userId, leaveTypeId, year, parseFloat(deltaAmount));
        if (success) {
            await logActivity({
                username: req.user.username,
                action: 'ADJUST_USER_BALANCE',
                resourceType: 'LeaveBalance',
                resourceId: `${userId}_${leaveTypeId}_${year}`,
                ipAddress: req.ip,
                details: { userId, leaveTypeId, year, deltaAmount }
            });
            return res.status(200).json({ message: "User balance adjusted successfully" });
        }
        res.status(400).json({ error: "Failed to adjust balance" });
    } catch (error) {
        console.error("Error in adjustUserBalanceController:", error);
        res.status(500).json({ error: "Failed to adjust user balance" });
    }
}

async function copyHolidaysNextYearController(req, res) {
    try {
        const fromYear = req.body.fromYear || new Date().getFullYear();
        const toYear = req.body.toYear || (fromYear + 1);

        const count = await copyHolidaysToNextYear(fromYear, toYear);
        res.status(200).json({ 
            message: `Copied ${count} non-recurring holidays from ${fromYear} to ${toYear}. Recurring holidays auto-repeat.`,
            count 
        });
    } catch (error) {
        console.error("Error in copyHolidaysNextYearController:", error);
        res.status(500).json({ error: "Failed to copy holidays to next year" });
    }
}

/**
 * Public: Get active holiday theme for login screen based on local date
 */
async function getActiveHolidayThemeController(req, res) {
    try {
        const { date } = req.query;
        const holiday = await getActiveHolidayTheme(date);
        res.status(200).json({
            active: Boolean(holiday),
            holiday: holiday || null
        });
    } catch (error) {
        console.error("Error in getActiveHolidayThemeController:", error);
        res.status(500).json({ error: "Failed to fetch active holiday theme" });
    }
}

export {
    getLeaveTypesController,
    applyLeaveController,
    getMyLeavesController,
    getAllLeavesController,
    actionLeaveController,
    getMyBalancesController,
    getHolidaysController,
    createLeaveTypeController,
    updateLeaveTypeController,
    deleteLeaveTypeController,
    createHolidayController,
    updateHolidayController,
    deleteHolidayController,
    getPendingCountsController,
    getPermissionSettingsController,
    updatePermissionSettingsController,
    getAllUserBalancesController,
    adjustUserBalanceController,
    copyHolidaysNextYearController,
    getActiveHolidayThemeController
};
