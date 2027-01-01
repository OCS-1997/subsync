import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Save, Loader2, ShieldCheck, X } from 'lucide-react';
import leavesService from '../leavesService';
import { toast } from '@/utils/toast';

const getInitialLeaveTypeState = (type) => ({
    name: type?.name || '',
    code: type?.code || '',
    description: type?.description || '',
    total_days_per_year: type?.total_days_per_year ?? 12,
    unit: type?.unit || 'days',
    is_encashable: type?.is_encashable === 1,
    max_carry_forward: type?.max_carry_forward ?? 0,
    min_service_months: type?.min_service_months ?? 0
});

const LeaveTypeForm = ({ type = null, onSuccess, onCancel }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState(() => getInitialLeaveTypeState(type));

    useEffect(() => {
        setFormData(getInitialLeaveTypeState(type));
    }, [type]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const data = {
                ...formData,
                is_encashable: formData.is_encashable ? 1 : 0
            };
            if (type) {
                await leavesService.updateLeaveType(type.id, data);
                toast.success("Leave type updated successfully");
            } else {
                await leavesService.createLeaveType(data);
                toast.success("New leave type created");
                setFormData(getInitialLeaveTypeState(null));
            }
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.error || "Failed to save leave type");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="rounded-3xl border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden bg-white dark:bg-slate-900">
            <CardHeader className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                        <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-900 dark:text-white">
                            {type ? 'Edit Leave Type' : 'Create Leave Type'}
                        </CardTitle>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                            Define annual quota, unit & carry-forward rules
                        </p>
                    </div>
                </div>
                {onCancel && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={onCancel}
                        className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                        <X className="w-4 h-4" />
                    </Button>
                )}
            </CardHeader>
            <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div className="sm:col-span-2 space-y-1.5">
                            <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                Name
                            </Label>
                            <Input
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                placeholder="e.g. Sick Leave"
                                required
                                className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 font-semibold focus:bg-white dark:focus:bg-slate-900 transition-colors"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                Code
                            </Label>
                            <Input
                                value={formData.code}
                                onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                                placeholder="SL"
                                required
                                className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 font-bold uppercase focus:bg-white dark:focus:bg-slate-900 transition-colors"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                            Description
                        </Label>
                        <Textarea
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            placeholder="Optional policy description..."
                            className="rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 font-medium min-h-[72px] resize-none focus:bg-white dark:focus:bg-slate-900 transition-colors"
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                            <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                Unit
                            </Label>
                            <select
                                value={formData.unit}
                                onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 px-3 font-semibold text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                            >
                                <option value="days">Days</option>
                                <option value="hours">Hours</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                {formData.unit === 'hours' ? 'Hours / Yr' : 'Days / Yr'}
                            </Label>
                            <Input
                                type="number"
                                value={formData.total_days_per_year}
                                onChange={(e) => setFormData(prev => ({ ...prev, total_days_per_year: e.target.value }))}
                                required
                                className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 font-semibold focus:bg-white dark:focus:bg-slate-900 transition-colors"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                Carry Fwd
                            </Label>
                            <Input
                                type="number"
                                value={formData.max_carry_forward}
                                onChange={(e) => setFormData(prev => ({ ...prev, max_carry_forward: e.target.value }))}
                                className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 font-semibold focus:bg-white dark:focus:bg-slate-900 transition-colors"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
                        <div className="space-y-0.5">
                            <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                                Encashable
                            </Label>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                Can unused leaves be paid out?
                            </p>
                        </div>
                        <Switch
                            checked={formData.is_encashable}
                            onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_encashable: checked }))}
                        />
                    </div>

                    <div className="flex items-center gap-2.5 pt-2">
                        {onCancel && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onCancel}
                                disabled={isLoading}
                                className="h-11 px-4 rounded-xl font-bold text-xs uppercase tracking-wider border-slate-200 dark:border-slate-800"
                            >
                                Cancel
                            </Button>
                        )}
                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="flex-1 h-11 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm transition-all"
                        >
                            {isLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                            ) : (
                                <Save className="w-4 h-4 mr-2" />
                            )}
                            {type ? 'Update Leave Type' : 'Save Leave Type'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};

export default LeaveTypeForm;
