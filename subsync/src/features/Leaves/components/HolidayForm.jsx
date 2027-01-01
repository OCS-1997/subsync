import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, Loader2, Calendar, Sparkles, Repeat, ShieldAlert, X } from 'lucide-react';
import leavesService from '../leavesService';
import { toast } from '@/utils/toast';
import { getAvailableThemes, getThemeByKey } from '@/utils/festivalThemes';

const getInitialFormState = (holiday) => ({
    name: holiday?.name || '',
    holiday_date: holiday?.holiday_date ? String(holiday.holiday_date).split('T')[0] : '',
    description: holiday?.description || '',
    is_optional: holiday?.is_optional === 1,
    is_recurring: holiday?.is_recurring === 1,
    theme_key: holiday?.theme_key || ''
});

const HolidayForm = ({ holiday = null, onSuccess, onCancel, inModal = false }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState(() => getInitialFormState(holiday));
    const availableThemes = getAvailableThemes();
    const selectedTheme = getThemeByKey(formData.theme_key);

    useEffect(() => {
        setFormData(getInitialFormState(holiday));
    }, [holiday]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const data = {
                ...formData,
                is_optional: formData.is_optional ? 1 : 0,
                is_recurring: formData.is_recurring ? 1 : 0,
                theme_key: formData.theme_key || null
            };
            if (holiday) {
                await leavesService.updateHoliday(holiday.id, data);
                toast.success("Holiday updated successfully");
            } else {
                await leavesService.createHoliday(data);
                toast.success("New holiday added to system");
                setFormData(getInitialFormState(null));
            }
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.error || "Failed to save holiday");
        } finally {
            setIsLoading(false);
        }
    };

    const formContent = (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Holiday Name
                </Label>
                <Input
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. New Year's Day"
                    required
                    className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 font-semibold focus:bg-white dark:focus:bg-slate-900 transition-colors"
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Date
                    </Label>
                    <Input
                        type="date"
                        value={formData.holiday_date}
                        onChange={(e) => setFormData(prev => ({ ...prev, holiday_date: e.target.value }))}
                        required
                        className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 font-semibold focus:bg-white dark:focus:bg-slate-900 transition-colors"
                    />
                </div>

                <div className="space-y-1.5">
                    <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        Login Theme
                    </Label>
                    <Select
                        value={formData.theme_key || 'none'}
                        onValueChange={(val) => setFormData(prev => ({ ...prev, theme_key: val === 'none' ? '' : val }))}
                    >
                        <SelectTrigger className="h-10 w-full rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-slate-100">
                            <SelectValue placeholder="None (Default Login)" />
                        </SelectTrigger>
                        <SelectContent className="max-h-64 rounded-xl">
                            <SelectItem value="none" className="text-xs font-medium text-slate-500">
                                None (Default Login)
                            </SelectItem>
                            {availableThemes.map((t) => (
                                <SelectItem key={t.id} value={t.id} className="text-xs font-semibold">
                                    <span className="inline-flex items-center gap-2">
                                        <span
                                            className="w-2.5 h-2.5 rounded-full shrink-0 inline-block"
                                            style={{ backgroundColor: t.colors?.swatch || '#4f46e5' }}
                                        />
                                        <span>{t.name}</span>
                                    </span>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {selectedTheme && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900 shadow-xs"
                            style={{ backgroundColor: selectedTheme.colors?.swatch || '#4f46e5' }}
                        />
                        <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                {selectedTheme.wish}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                Activates automatically on the login screen on this holiday
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Description
                </Label>
                <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Optional note about this holiday..."
                    className="rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 font-medium min-h-[72px] resize-none focus:bg-white dark:focus:bg-slate-900 transition-colors"
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <div className="space-y-0.5 min-w-0">
                        <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Repeat className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                            Repeat Annually
                        </Label>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                            Same month & day every year
                        </p>
                    </div>
                    <Switch
                        checked={formData.is_recurring}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_recurring: checked }))}
                    />
                </div>

                <div className="flex items-center justify-between gap-3 p-3.5 bg-slate-50/80 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <div className="space-y-0.5 min-w-0">
                        <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                            <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            Optional
                        </Label>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                            Restricted / optional holiday
                        </p>
                    </div>
                    <Switch
                        checked={formData.is_optional}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_optional: checked }))}
                    />
                </div>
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
                    className="flex-1 h-11 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm transition-all"
                >
                    {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                        <Save className="w-4 h-4 mr-2" />
                    )}
                    {holiday ? 'Update Holiday' : 'Save Holiday'}
                </Button>
            </div>
        </form>
    );

    if (inModal) {
        return formContent;
    }

    return (
        <Card className="rounded-3xl border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden bg-white dark:bg-slate-900">
            <CardHeader className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                        <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                        <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-900 dark:text-white">
                            {holiday ? 'Edit Holiday' : 'Add New Holiday'}
                        </CardTitle>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                            Configure date, recurrence & login theme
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
                {formContent}
            </CardContent>
        </Card>
    );
};

export default HolidayForm;
