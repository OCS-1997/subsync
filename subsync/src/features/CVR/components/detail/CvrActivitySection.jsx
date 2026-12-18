/* eslint-disable react/prop-types */
import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, MessageSquare, Send, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getInitials } from '../CvrBadges';

export default function CvrActivitySection({
  visitId,
  activities = [],
  users = [],
  currentUserName = 'You',
}) {
  const commentsKey = `cvr_visit_comments_${visitId}`;
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [comments, setComments] = useState(() => {
    try {
      const saved = localStorage.getItem(commentsKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(commentsKey, JSON.stringify(comments));
    } catch {
      // ignore
    }
  }, [comments, commentsKey]);

  const handleCommentChange = (val) => {
    setCommentText(val);
    const match = val.match(/@(\w*)$/);
    if (match) {
      setShowMentions(true);
      setMentionQuery(match[1].toLowerCase());
    } else {
      setShowMentions(false);
    }
  };

  const insertMention = (user) => {
    const handle = user.username || user.name;
    setCommentText((prev) => prev.replace(/@(\w*)$/, `@${handle} `));
    setShowMentions(false);
  };

  const handlePostComment = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setComments((prev) => [
      {
        id: `c-${Date.now()}`,
        author: currentUserName,
        text: commentText.trim(),
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setCommentText('');
    setShowMentions(false);
  };

  const matchingUsers = users
    .filter((u) => {
      const label = `${u.username} ${u.name || ''}`.toLowerCase();
      return label.includes(mentionQuery);
    })
    .slice(0, 5);

  return (
    <div className="space-y-4">
      {/* Comments with @mentions */}
      <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <h2 className="text-[16px] font-semibold text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-blue-600" />
          Comments ({comments.length})
        </h2>

        <form onSubmit={handlePostComment} className="relative space-y-2">
          <textarea
            rows={2}
            aria-label="Add a comment"
            value={commentText}
            onChange={(e) => handleCommentChange(e.target.value)}
            placeholder="Write a comment... Use @ to mention a teammate"
            className="w-full p-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          {showMentions && matchingUsers.length > 0 && (
            <div className="absolute left-0 bottom-12 z-20 w-64 rounded-lg border border-slate-200 bg-white shadow-lg divide-y divide-slate-100">
              {matchingUsers.map((u) => (
                <button
                  key={u.username}
                  type="button"
                  onClick={() => insertMention(u)}
                  className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 flex items-center justify-between"
                >
                  <span className="font-medium text-slate-800">{u.name || u.username}</span>
                  <span className="text-slate-400">@{u.username}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              className="h-8 bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1.5 text-xs"
            >
              <Send className="w-3.5 h-3.5" />
              Post comment
            </Button>
          </div>
        </form>

        {comments.length > 0 && (
          <ul className="space-y-3 pt-2 border-t border-slate-100">
            {comments.map((c) => (
              <li key={c.id} className="flex items-start gap-2.5 text-sm">
                <span className="w-7 h-7 rounded-full bg-blue-50 text-blue-700 text-[11px] font-semibold flex items-center justify-center shrink-0">
                  {getInitials(c.author)}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900 text-xs">{c.author}</span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(c.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 mt-0.5 whitespace-pre-line">{c.text}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Collapsible Activity & Audit Timeline */}
      <section className="bg-white rounded-[12px] border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <button
          type="button"
          aria-expanded={timelineOpen}
          onClick={() => setTimelineOpen((p) => !p)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <span className="text-[16px] font-semibold text-slate-900 flex items-center gap-2">
            <History className="w-4 h-4 text-slate-500" />
            Activity & Audit Timeline ({activities.length})
          </span>
          {timelineOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </button>

        {timelineOpen && (
          <div className="px-5 pb-4 pt-1 border-t border-slate-100">
            {activities.length === 0 ? (
              <p className="text-sm text-slate-500 py-3">No audit events recorded yet.</p>
            ) : (
              <ul className="space-y-3 pt-3">
                {activities.map((act) => {
                  const actorName = act.actor_name || act.actor_id;
                  return (
                    <li
                      key={act.id}
                      className="flex items-center justify-between gap-3 text-sm pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-[10px] font-semibold text-slate-700 flex items-center justify-center shrink-0">
                          {getInitials(actorName)}
                        </span>
                        <div className="truncate">
                          <span className="font-medium text-slate-800">{actorName}</span>{' '}
                          <span className="text-slate-600">
                            {String(act.action || '').replace(/_/g, ' ').toLowerCase()}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                        {new Date(act.created_at).toLocaleString()}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
