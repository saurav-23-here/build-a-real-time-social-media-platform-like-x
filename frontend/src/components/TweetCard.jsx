import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Repeat2, MessageCircle, Trash2, Volume2, Send } from 'lucide-react';
import api, { API_BASE_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TweetCard({ tweet, onDelete, onUpdate }) {
  const { user } = useAuth();
  const [likes, setLikes] = useState(tweet.likes || []);
  const [retweets, setRetweets] = useState(tweet.retweets || []);
  const [replies, setReplies] = useState(tweet.replies || []);
  const [showReplies, setShowReplies] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);

  const isLiked = likes.includes(user?._id);
  const isRetweeted = retweets.includes(user?._id);
  const isOwner = String(tweet.author?._id) === String(user?._id);

  const resolveMediaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `${API_BASE_URL}${url}`;
  };

  const handleLike = async () => {
    try {
      const { data } = await api.post(`/tweets/${tweet._id}/like`);
      setLikes(data.likes);
    } catch (_err) {}
  };

  const handleRetweet = async () => {
    try {
      const { data } = await api.post(`/tweets/${tweet._id}/retweet`);
      setRetweets(data.retweets);
    } catch (_err) {}
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setReplying(true);
    try {
      const { data } = await api.post(`/tweets/${tweet._id}/reply`, { content: replyText });
      setReplies(data.tweet.replies || []);
      setReplyText('');
      onUpdate?.(data.tweet);
    } catch (_err) {
    } finally {
      setReplying(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/tweets/${tweet._id}`);
      onDelete?.(tweet._id);
    } catch (_err) {}
  };

  const planBadgeColors = {
    free: 'bg-slate-800 text-slate-400',
    bronze: 'bg-amber-900/50 text-amber-300',
    silver: 'bg-slate-600/40 text-slate-200',
    gold: 'bg-yellow-500/20 text-yellow-300',
  };

  return (
    <article className="border-b border-xborder p-4 hover:bg-white/[0.02] transition">
      <div className="flex gap-3">
        <Link
          to={`/profile/${tweet.author?.username}`}
          className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-white shrink-0"
        >
          {tweet.author?.name?.charAt(0)?.toUpperCase() || 'U'}
        </Link>

        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <Link to={`/profile/${tweet.author?.username}`} className="font-bold text-white hover:underline truncate">
                {tweet.author?.name}
              </Link>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                  planBadgeColors[tweet.author?.subscriptionPlan || 'free']
                }`}
              >
                {tweet.author?.subscriptionPlan || 'free'}
              </span>
              <span className="text-xs text-slate-500 truncate">@{tweet.author?.username}</span>
              <span className="text-xs text-slate-600">•</span>
              <span className="text-xs text-slate-500">
                {new Date(tweet.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            {isOwner && (
              <button
                onClick={handleDelete}
                title="Delete post"
                className="p-1.5 rounded-full text-slate-500 hover:text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Tweet Text */}
          {tweet.content && (
            <p className="mt-1.5 text-[15px] text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
              {tweet.content}
            </p>
          )}

          {/* Image Attachment */}
          {tweet.imageUrl && (
            <div className="mt-3 rounded-2xl overflow-hidden border border-xborder">
              <img src={resolveMediaUrl(tweet.imageUrl)} alt="Tweet attachment" className="w-full max-h-96 object-cover" />
            </div>
          )}

          {/* Audio Tweet Player (Task 4) */}
          {tweet.isAudioTweet && tweet.audioUrl && (
            <div className="mt-3 p-3.5 rounded-2xl bg-gradient-to-r from-sky-950/70 to-indigo-950/70 border border-sky-700/40 space-y-2">
              <div className="flex items-center justify-between text-xs text-sky-300">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Volume2 className="w-4 h-4" />
                  Voice / Audio Tweet
                </span>
                {tweet.audioDuration > 0 && (
                  <span className="font-mono text-[11px] text-slate-300">
                    {Math.floor(tweet.audioDuration / 60)}m {tweet.audioDuration % 60}s
                  </span>
                )}
              </div>
              <audio controls src={resolveMediaUrl(tweet.audioUrl)} className="w-full h-10" />
            </div>
          )}

          {/* Action Bar */}
          <div className="flex items-center justify-between max-w-md mt-3 text-slate-500">
            <button
              onClick={() => setShowReplies((prev) => !prev)}
              className="flex items-center gap-1.5 text-xs hover:text-sky-400 transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{replies.length}</span>
            </button>

            <button
              onClick={handleRetweet}
              className={`flex items-center gap-1.5 text-xs transition ${
                isRetweeted ? 'text-emerald-400 font-bold' : 'hover:text-emerald-400'
              }`}
            >
              <Repeat2 className="w-4 h-4" />
              <span>{retweets.length}</span>
            </button>

            <button
              onClick={handleLike}
              className={`flex items-center gap-1.5 text-xs transition ${
                isLiked ? 'text-rose-500 font-bold' : 'hover:text-rose-500'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500' : ''}`} />
              <span>{likes.length}</span>
            </button>
          </div>

          {/* Replies Section */}
          {showReplies && (
            <div className="mt-3 pt-3 border-t border-xborder space-y-3">
              <form onSubmit={handleReply} className="flex gap-2">
                <input
                  type="text"
                  maxLength={280}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Post your reply..."
                  className="flex-1 px-3.5 py-2 rounded-full bg-xdark border border-xborder text-xs text-white focus:outline-none focus:border-xblue"
                />
                <button
                  type="submit"
                  disabled={replying || !replyText.trim()}
                  className="px-3.5 py-2 rounded-full bg-xblue hover:bg-xbluehover text-white text-xs font-bold disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              {replies.map((r, i) => (
                <div key={r._id || i} className="pl-3 border-l-2 border-xborder text-xs space-y-0.5">
                  <div className="font-bold text-slate-200">
                    {r.user?.name || 'User'}{' '}
                    <span className="font-normal text-slate-500">@{r.user?.username || 'user'}</span>
                  </div>
                  <p className="text-slate-300">{r.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
