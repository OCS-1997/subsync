import * as cvrService from '../services/cvrService.js';

export const getVisitsController = async (req, res, next) => {
    try {
        const filters = {
            tab: req.query.tab,
            status: req.query.status,
            meetingMode: req.query.meetingMode,
            customerId: req.query.customerId,
            participant: req.query.participant,
            search: req.query.search,
            startDate: req.query.startDate,
            endDate: req.query.endDate,
            page: req.query.page ? parseInt(req.query.page, 10) : 1,
            limit: req.query.limit ? parseInt(req.query.limit, 10) : 20,
        };
        const result = await cvrService.getVisits(req.user, filters);
        return res.status(200).json({
            success: true,
            data: result.visits,
            pagination: {
                total: result.total,
                page: result.page,
                limit: result.limit,
                totalPages: result.totalPages,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const getCalendarVisitsController = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const visits = await cvrService.getCalendarVisits(req.user, startDate, endDate);
        return res.status(200).json({ success: true, data: visits });
    } catch (error) {
        next(error);
    }
};

export const getVisitStatsController = async (req, res, next) => {
    try {
        const stats = await cvrService.getVisitStats(req.user);
        return res.status(200).json({ success: true, data: stats });
    } catch (error) {
        next(error);
    }
};

export const getCvrUsersController = async (req, res, next) => {
    try {
        const users = await cvrService.getCvrUsers();
        return res.status(200).json({ success: true, data: users });
    } catch (error) {
        next(error);
    }
};

export const getCustomerVisitHistoryController = async (req, res, next) => {
    try {
        const visits = await cvrService.getCustomerVisitHistory(req.user, req.params.customerId);
        return res.status(200).json({ success: true, data: visits });
    } catch (error) {
        next(error);
    }
};

export const getVisitByIdController = async (req, res, next) => {
    try {
        const visit = await cvrService.getVisitById(req.user, req.params.id);
        return res.status(200).json({ success: true, data: visit });
    } catch (error) {
        next(error);
    }
};

export const createVisitController = async (req, res, next) => {
    try {
        const visit = await cvrService.createVisit(req.user, req.body);
        return res.status(201).json({ success: true, data: visit, message: 'Customer visit scheduled successfully' });
    } catch (error) {
        next(error);
    }
};

export const updateVisitController = async (req, res, next) => {
    try {
        const visit = await cvrService.updateVisit(req.user, req.params.id, req.body);
        return res.status(200).json({ success: true, data: visit, message: 'Customer visit updated successfully' });
    } catch (error) {
        next(error);
    }
};

export const documentVisitController = async (req, res, next) => {
    try {
        const visit = await cvrService.documentVisit(req.user, req.params.id, req.body);
        return res.status(200).json({ success: true, data: visit, message: 'Meeting documentation saved' });
    } catch (error) {
        next(error);
    }
};

export const deleteVisitController = async (req, res, next) => {
    try {
        await cvrService.deleteVisit(req.user, req.params.id);
        return res.status(200).json({ success: true, message: 'Customer visit deleted' });
    } catch (error) {
        next(error);
    }
};

// Findings
export const addFindingController = async (req, res, next) => {
    try {
        const finding = await cvrService.addFinding(req.user, req.params.id, req.body);
        return res.status(201).json({ success: true, data: finding, message: 'Finding recorded' });
    } catch (error) {
        next(error);
    }
};

export const updateFindingController = async (req, res, next) => {
    try {
        const finding = await cvrService.updateFinding(req.user, req.params.id, req.params.findingId, req.body);
        return res.status(200).json({ success: true, data: finding, message: 'Finding updated' });
    } catch (error) {
        next(error);
    }
};

export const deleteFindingController = async (req, res, next) => {
    try {
        await cvrService.deleteFinding(req.user, req.params.id, req.params.findingId);
        return res.status(200).json({ success: true, message: 'Finding deleted' });
    } catch (error) {
        next(error);
    }
};

export const promoteFindingToOpportunityController = async (req, res, next) => {
    try {
        const result = await cvrService.promoteFindingToOpportunity(req.user, req.params.id, req.params.findingId);
        return res.status(200).json({
            success: true,
            data: result,
            message: result.alreadyLinked ? 'Opportunity already linked' : 'Promoted to Opportunities module',
        });
    } catch (error) {
        next(error);
    }
};

// Follow-up Actions
export const getFollowUpActionsController = async (req, res, next) => {
    try {
        const actions = await cvrService.getFollowUpActions(req.user, {
            status: req.query.status,
            assignedTo: req.query.assignedTo,
            overdueOnly: req.query.overdueOnly,
            page: req.query.page,
            limit: req.query.limit,
        });
        return res.status(200).json({ success: true, data: actions });
    } catch (error) {
        next(error);
    }
};

export const addFollowUpActionController = async (req, res, next) => {
    try {
        const action = await cvrService.addFollowUpAction(req.user, req.params.id, req.body);
        return res.status(201).json({ success: true, data: action, message: 'Follow-up action assigned' });
    } catch (error) {
        next(error);
    }
};

export const updateFollowUpActionController = async (req, res, next) => {
    try {
        const action = await cvrService.updateFollowUpAction(req.user, req.params.id, req.params.actionId, req.body);
        return res.status(200).json({ success: true, data: action, message: 'Follow-up action updated' });
    } catch (error) {
        next(error);
    }
};

export const deleteFollowUpActionController = async (req, res, next) => {
    try {
        await cvrService.deleteFollowUpAction(req.user, req.params.id, req.params.actionId);
        return res.status(200).json({ success: true, message: 'Follow-up action deleted' });
    } catch (error) {
        next(error);
    }
};
