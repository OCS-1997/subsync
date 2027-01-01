import React, { useState, useEffect } from 'react';
import api from '@/lib/axiosInstance';
import { cn } from '@/lib/utils';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle
} from '@/components/ui/dialog';

/**
 * Resolves a stored avatar path (e.g. /api/uploads/avatars/...) against the configured API origin.
 */
export function resolveAvatarUrl(avatarPath) {
    if (!avatarPath) return null;
    if (/^https?:\/\//i.test(avatarPath) || avatarPath.startsWith('data:')) {
        return avatarPath;
    }
    const baseURL = api.defaults.baseURL || '';
    if (avatarPath.startsWith('/api/') && /^https?:\/\//i.test(baseURL)) {
        try {
            const origin = new URL(baseURL).origin;
            return `${origin}${avatarPath}`;
        } catch {
            return avatarPath;
        }
    }
    return avatarPath;
}

const UserAvatar = ({
    user,
    className = 'w-10 h-10 rounded-xl',
    fallbackClassName = '',
    alt = 'User avatar',
    fallbackNode = null,
    previewable = true
}) => {
    const [imgError, setImgError] = useState(false);
    const [previewOpen, setPreviewOpen] = useState(false);
    const src = resolveAvatarUrl(user?.avatar);

    useEffect(() => {
        setImgError(false);
    }, [user?.avatar]);

    const hasImage = Boolean(src && !imgError);
    const displayName = user?.name || user?.display_name || user?.username || 'User';

    if (hasImage) {
        const handlePreviewClick = (e) => {
            if (!previewable) return;
            e.stopPropagation();
            setPreviewOpen(true);
        };

        return (
            <>
                <img
                    src={src}
                    alt={displayName || alt}
                    onError={() => setImgError(true)}
                    onClick={handlePreviewClick}
                    title={previewable ? 'Tap to view photo' : undefined}
                    className={cn(
                        'object-cover shrink-0 select-none',
                        previewable && 'cursor-pointer hover:ring-2 hover:ring-blue-500/60 transition-all',
                        className
                    )}
                />

                {previewable && (
                    <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                        <DialogContent className="max-w-sm p-0 overflow-hidden rounded-3xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                            <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                                <DialogTitle className="text-sm font-bold text-slate-900 dark:text-white truncate pr-6">
                                    {displayName}
                                </DialogTitle>
                                {user?.username && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                        @{user.username}
                                    </p>
                                )}
                            </DialogHeader>
                            <div className="p-5 flex items-center justify-center bg-slate-950/5 dark:bg-slate-950/40">
                                <img
                                    src={src}
                                    alt={displayName}
                                    className="w-72 h-72 max-w-full rounded-2xl object-cover shadow-lg border border-slate-200/80 dark:border-slate-800"
                                />
                            </div>
                        </DialogContent>
                    </Dialog>
                )}
            </>
        );
    }

    if (fallbackNode) {
        return fallbackNode;
    }

    const initial = displayName.charAt(0).toUpperCase();

    return (
        <div
            className={cn(
                'bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-black text-sm flex items-center justify-center shrink-0 select-none',
                className,
                fallbackClassName
            )}
        >
            {initial}
        </div>
    );
};

export default UserAvatar;
