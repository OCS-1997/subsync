import React, { useState, useMemo } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
    format,
    startOfDay,
    differenceInCalendarDays,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    addMonths,
    subMonths,
    isSameMonth,
    isSameDay
} from 'date-fns';
import {
    Calendar as CalendarIcon,
    Repeat,
    Plus,
    Edit2,
    Trash2,
    Sparkles,
    Search,
    CalendarCheck2,
    LayoutGrid,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';
import HolidayForm from './HolidayForm';
import leavesService from '../leavesService';
import { toast } from '@/utils/toast';
import { getThemeByKey } from '@/utils/festivalThemes';

const parseHolidayDate = (dateVal) => {
    if (!dateVal) return new Date();
    const datePart = String(dateVal).split('T')[0];
    const parts = datePart.split('-').map(Number);
    if (parts.length === 3 && !parts.some(isNaN)) {
        return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return new Date(dateVal);
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const HolidayCalendar = ({ holidays = [], canManage = false, onRefresh }) => {
    const [viewMode, setViewMode] = useState('list'); // 'list' (cards default) | 'calendar'
    const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingHoliday, setEditingHoliday] = useState(null);
    const [selectedDayHoliday, setSelectedDayHoliday] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('all'); // all | upcoming | mandatory | optional

    const today = startOfDay(new Date());

    const enrichedHolidays = useMemo(() => {
        return (holidays || []).map((h) => {
            const parsedDate = parseHolidayDate(h.holiday_date);
            const diffDays = differenceInCalendarDays(startOfDay(parsedDate), today);
            return {
                ...h,
                _date: parsedDate,
                _diffDays: diffDays,
                _isToday: diffDays === 0,
                _isPast: diffDays < 0,
                _theme: h.theme_key ? getThemeByKey(h.theme_key) : null
            };
        });
    }, [holidays]);

    const nextHoliday = useMemo(() => {
        return enrichedHolidays.find((h) => h._diffDays >= 0) || null;
    }, [enrichedHolidays]);

    const stats = useMemo(() => {
        const total = enrichedHolidays.length;
        const mandatory = enrichedHolidays.filter((h) => h.is_optional !== 1).length;
        const optional = total - mandatory;
        return { total, mandatory, optional };
    }, [enrichedHolidays]);

    const filteredHolidays = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return enrichedHolidays.filter((h) => {
            if (filterType === 'upcoming' && h._isPast) return false;
            if (filterType === 'mandatory' && h.is_optional === 1) return false;
            if (filterType === 'optional' && h.is_optional !== 1) return false;
            if (q) {
                const hay = `${h.name || ''} ${h.description || ''} ${h._theme?.name || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [enrichedHolidays, filterType, searchQuery]);

    const calendarDays = useMemo(() => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(currentMonth);
        const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
        const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
        return eachDayOfInterval({ start: gridStart, end: gridEnd });
    }, [currentMonth]);

    const getHolidaysForDay = (day) => {
        return filteredHolidays.filter((h) => {
            if (isSameDay(h._date, day)) return true;
            if (h.is_recurring === 1) {
                return h._date.getMonth() === day.getMonth() && h._date.getDate() === day.getDate();
            }
            return false;
        });
    };

    const handleDelete = async (holiday) => {
        if (!window.confirm(`Are you sure you want to delete "${holiday.name}"?`)) return;
        setIsDeleting(true);
        try {
            await leavesService.deleteHoliday(holiday.id);
            toast.success("Holiday removed successfully");
            setSelectedDayHoliday(null);
            if (onRefresh) onRefresh();
        } catch (error) {
            toast.error(error.response?.data?.error || "Failed to delete holiday");
        } finally {
            setIsDeleting(false);
        }
    };

    const getCountdownLabel = (diffDays) => {
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Tomorrow';
        return `In ${diffDays} days`;
    };

    return (
        <>
            <div className="space-y-5 animate-in fade-in duration-500">
                {/* Top Summary & Controls Header */}
                <Card className="rounded-2xl border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <CardContent className="p-5 sm:p-6 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                                    <CalendarCheck2 className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                                            Public Holiday Calendar
                                        </h2>
                                        <Badge variant="secondary" className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                                            FY {new Date().getFullYear()} – {new Date().getFullYear() + 1}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {stats.total} scheduled holidays ({stats.mandatory} mandatory, {stats.optional} optional)
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2.5 flex-wrap">
                                {nextHoliday && (
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-xs">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                                            {nextHoliday.name}
                                        </span>
                                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                            · {getCountdownLabel(nextHoliday._diffDays)}
                                        </span>
                                    </div>
                                )}

                                {/* View Switcher: Cards (Default) vs Calendar */}
                                <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('list')}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                            viewMode === 'list'
                                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                        }`}
                                    >
                                        <LayoutGrid className="w-3.5 h-3.5" />
                                        Cards
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('calendar')}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                            viewMode === 'calendar'
                                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                        }`}
                                    >
                                        <CalendarIcon className="w-3.5 h-3.5" />
                                        Calendar
                                    </button>
                                </div>

                                {canManage && (
                                    <Button
                                        onClick={() => { setEditingHoliday(null); setIsAddOpen(true); }}
                                        size="sm"
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold px-4 h-9 shadow-xs flex items-center gap-1.5"
                                    >
                                        <Plus className="w-4 h-4" />
                                        Add Holiday
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Filter Pills & Search */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {[
                                    { key: 'all', label: `All (${stats.total})` },
                                    { key: 'upcoming', label: 'Upcoming' },
                                    { key: 'mandatory', label: 'Mandatory' },
                                    { key: 'optional', label: 'Optional' }
                                ].map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => setFilterType(tab.key)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                            filterType === tab.key
                                                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                                                : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            <div className="relative w-full sm:w-64">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <Input
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search holidays..."
                                    className="pl-9 pr-3 h-9 rounded-xl text-xs bg-slate-50/70 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Default View: Monthly Calendar */}
                {viewMode === 'calendar' ? (
                    <Card className="rounded-2xl border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                    {format(currentMonth, 'MMMM yyyy')}
                                </h3>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentMonth(startOfMonth(new Date()))}
                                    className="h-8 px-3 rounded-lg text-xs font-semibold border-slate-200 dark:border-slate-800"
                                >
                                    Today
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                                    className="h-8 w-8 rounded-lg border-slate-200 dark:border-slate-800"
                                    aria-label="Previous month"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                                    className="h-8 w-8 rounded-lg border-slate-200 dark:border-slate-800"
                                    aria-label="Next month"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                            {WEEKDAYS.map((day) => (
                                <div
                                    key={day}
                                    className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                                >
                                    {day}
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
                            {calendarDays.map((day) => {
                                const inMonth = isSameMonth(day, currentMonth);
                                const isTodayCell = isSameDay(day, today);
                                const dayHolidays = getHolidaysForDay(day);

                                return (
                                    <div
                                        key={day.toISOString()}
                                        className={`min-h-[96px] sm:min-h-[112px] p-2 transition-colors flex flex-col gap-1.5 ${
                                            inMonth
                                                ? 'bg-white dark:bg-slate-900'
                                                : 'bg-slate-50/60 dark:bg-slate-950/50 text-slate-400'
                                        } ${isTodayCell ? 'ring-1 ring-inset ring-emerald-500/50 bg-emerald-50/20 dark:bg-emerald-950/10' : ''}`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span
                                                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                                                    isTodayCell
                                                        ? 'bg-emerald-600 text-white shadow-xs'
                                                        : inMonth
                                                            ? 'text-slate-700 dark:text-slate-200'
                                                            : 'text-slate-400 dark:text-slate-600'
                                                }`}
                                            >
                                                {format(day, 'd')}
                                            </span>
                                            {day.getDay() === 0 && inMonth && (
                                                <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                                    Sun
                                                </span>
                                            )}
                                        </div>

                                        <div className="space-y-1">
                                            {dayHolidays.map((hol) => (
                                                <button
                                                    key={hol.id}
                                                    type="button"
                                                    onClick={() => setSelectedDayHoliday(hol)}
                                                    className={`w-full text-left px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 truncate border ${
                                                        hol.is_optional === 1
                                                            ? 'bg-amber-50 hover:bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/60'
                                                            : 'bg-indigo-50 hover:bg-indigo-100/80 text-indigo-800 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800/60'
                                                    }`}
                                                    title={hol.name}
                                                >
                                                    {hol._theme && (
                                                        <span
                                                            className="w-2 h-2 rounded-full shrink-0"
                                                            style={{ backgroundColor: hol._theme.colors?.swatch || '#4f46e5' }}
                                                        />
                                                    )}
                                                    <span className="truncate">{hol.name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Card>
                ) : filteredHolidays.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredHolidays.map((holiday, idx) => (
                            <div
                                key={holiday.id || idx}
                                className={`group relative flex flex-col justify-between p-4 rounded-2xl border transition-all duration-200 ${
                                    holiday._isToday
                                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700/70 shadow-sm'
                                        : holiday._isPast
                                            ? 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/70 opacity-75 hover:opacity-100'
                                            : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700/60 hover:shadow-md'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3.5 min-w-0">
                                        <div
                                            className={`w-12 h-13 rounded-xl flex flex-col items-center justify-center shrink-0 border transition-colors ${
                                                holiday._isToday
                                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                                    : holiday._isPast
                                                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                                                        : 'bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/60 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600'
                                            }`}
                                        >
                                            <span className="text-[10px] font-bold uppercase tracking-wider leading-none opacity-80">
                                                {format(holiday._date, 'MMM')}
                                            </span>
                                            <span className="text-lg font-extrabold leading-tight mt-0.5">
                                                {format(holiday._date, 'dd')}
                                            </span>
                                        </div>

                                        <div className="min-w-0 space-y-1">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                                                    {holiday.name}
                                                </h3>
                                                {holiday._isToday && (
                                                    <Badge className="bg-emerald-600 text-white border-0 text-[10px] font-semibold px-2 py-0 rounded-full">
                                                        Today
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                                {format(holiday._date, 'EEEE, dd MMM yyyy')}
                                            </p>
                                            {holiday.description && (
                                                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 pt-0.5">
                                                    {holiday.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {canManage && (
                                        <div className="flex items-center gap-0.5 shrink-0 opacity-75 group-hover:opacity-100 transition-opacity">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => { setEditingHoliday(holiday); setIsAddOpen(true); }}
                                                className="w-8 h-8 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60"
                                                title="Edit Holiday"
                                            >
                                                <Edit2 className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDelete(holiday)}
                                                disabled={isDeleting}
                                                className="w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60"
                                                title="Delete Holiday"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                                    {holiday.is_optional === 1 ? (
                                        <Badge className="bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60 text-[10px] font-semibold px-2 py-0.5 rounded-lg">
                                            Optional
                                        </Badge>
                                    ) : (
                                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60 text-[10px] font-semibold px-2 py-0.5 rounded-lg">
                                            Mandatory
                                        </Badge>
                                    )}

                                    {holiday.is_recurring === 1 && (
                                        <Badge className="bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60 text-[10px] font-semibold px-2 py-0.5 rounded-lg inline-flex items-center gap-1">
                                            <Repeat className="w-2.5 h-2.5" />
                                            Annual
                                        </Badge>
                                    )}

                                    {holiday._theme && (
                                        <Badge className="bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-lg inline-flex items-center gap-1.5 ml-auto">
                                            <span
                                                className="w-2 h-2 rounded-full shrink-0"
                                                style={{ backgroundColor: holiday._theme.colors?.swatch || '#4f46e5' }}
                                            />
                                            <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                                            {holiday._theme.name}
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <Card className="rounded-2xl border-dashed border-2 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
                        <CardContent className="py-16 flex flex-col items-center justify-center text-center">
                            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                                <CalendarIcon className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                No holidays found
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                {searchQuery || filterType !== 'all'
                                    ? 'Try clearing your search or switching the filter.'
                                    : 'Zero holidays listed for this cycle.'}
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Holiday Detail Popover Dialog (when clicking an event in Calendar view) */}
            <Dialog open={Boolean(selectedDayHoliday)} onOpenChange={(open) => { if (!open) setSelectedDayHoliday(null); }}>
                <DialogContent className="max-w-md p-0 overflow-hidden rounded-3xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    {selectedDayHoliday && (
                        <>
                            <DialogHeader className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                                <DialogTitle className="text-base font-bold text-slate-900 dark:text-white pr-6">
                                    {selectedDayHoliday.name}
                                </DialogTitle>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                    {format(selectedDayHoliday._date, 'EEEE, dd MMMM yyyy')}
                                </p>
                            </DialogHeader>
                            <div className="p-6 space-y-4">
                                <div className="flex items-center gap-2 flex-wrap">
                                    {selectedDayHoliday.is_optional === 1 ? (
                                        <Badge className="bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 text-xs font-semibold">
                                            Optional Holiday
                                        </Badge>
                                    ) : (
                                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 text-xs font-semibold">
                                            Mandatory Holiday
                                        </Badge>
                                    )}
                                    {selectedDayHoliday.is_recurring === 1 && (
                                        <Badge className="bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/50 dark:text-purple-300 text-xs font-semibold inline-flex items-center gap-1">
                                            <Repeat className="w-3 h-3" />
                                            Repeats Annually
                                        </Badge>
                                    )}
                                    {selectedDayHoliday._theme && (
                                        <Badge className="bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5">
                                            <span
                                                className="w-2.5 h-2.5 rounded-full"
                                                style={{ backgroundColor: selectedDayHoliday._theme.colors?.swatch || '#4f46e5' }}
                                            />
                                            Theme: {selectedDayHoliday._theme.name}
                                        </Badge>
                                    )}
                                </div>

                                {selectedDayHoliday.description && (
                                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                        {selectedDayHoliday.description}
                                    </p>
                                )}

                                {canManage && (
                                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                const hol = selectedDayHoliday;
                                                setSelectedDayHoliday(null);
                                                setEditingHoliday(hol);
                                                setIsAddOpen(true);
                                            }}
                                            className="flex-1 h-9 rounded-xl text-xs font-semibold"
                                        >
                                            <Edit2 className="w-3.5 h-3.5 mr-1.5" />
                                            Edit
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled={isDeleting}
                                            onClick={() => handleDelete(selectedDayHoliday)}
                                            className="flex-1 h-9 rounded-xl text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 border-red-200 dark:border-red-900"
                                        >
                                            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                                            Delete
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Holiday Form Dialog */}
            <Dialog open={isAddOpen} onOpenChange={(open) => { if (!open) { setIsAddOpen(false); setEditingHoliday(null); } }}>
                <DialogContent className="max-w-lg p-0 overflow-hidden rounded-3xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <DialogHeader className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                <CalendarIcon className="w-4 h-4" />
                            </div>
                            <div className="text-left">
                                <DialogTitle className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white">
                                    {editingHoliday ? 'Edit Holiday' : 'Add New Holiday'}
                                </DialogTitle>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                                    Schedule a company holiday & optionally link a login theme
                                </p>
                            </div>
                        </div>
                    </DialogHeader>
                    <div className="p-6">
                        <HolidayForm
                            inModal
                            holiday={editingHoliday}
                            onCancel={() => {
                                setIsAddOpen(false);
                                setEditingHoliday(null);
                            }}
                            onSuccess={() => {
                                setIsAddOpen(false);
                                setEditingHoliday(null);
                                if (onRefresh) onRefresh();
                            }}
                        />
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default HolidayCalendar;
