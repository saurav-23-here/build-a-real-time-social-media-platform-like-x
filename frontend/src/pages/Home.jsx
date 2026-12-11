import React, { useEffect, useState } from 'react';
import api from '../services/api';
import TweetComposer from '../components/TweetComposer';
import TweetCard from '../components/TweetCard';
import { useLanguage } from '../context/LanguageContext';
import { useSocket } from '../context/SocketContext';

export default function Home() {
  const { t } = useLanguage();
  const { latestTweet } = useSocket();
  const [tab, setTab] = useState('for-you'); // 'for-you' | 'following'
  const [tweets, setTweets] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTweets = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tweets', {
        params: { followingOnly: tab === 'following' },
      });
      setTweets(data.tweets || []);
    } catch (_err) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTweets();
  }, [tab]);

  // Append incoming real-time Socket.IO tweets without duplicating
  useEffect(() => {
    if (!latestTweet) return;
    setTweets((prev) => {
      if (prev.some((item) => item._id === latestTweet._id)) return prev;
      return [latestTweet, ...prev];
    });
  }, [latestTweet]);

  const handleTweetCreated = (newTweet) => {
    setTweets((prev) => {
      if (prev.some((item) => item._id === newTweet._id)) return prev;
      return [newTweet, ...prev];
    });
  };

  const handleTweetDeleted = (tweetId) => {
    setTweets((prev) => prev.filter((t) => t._id !== tweetId));
  };

  return (
    <div>
      {/* Sticky Top Feed Tabs */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur border-b border-xborder">
        <div className="grid grid-cols-2">
          <button
            onClick={() => setTab('for-you')}
            className="py-3.5 text-sm font-bold hover:bg-white/5 transition relative"
          >
            <span className={tab === 'for-you' ? 'text-white' : 'text-slate-500'}>{t('forYou')}</span>
            {tab === 'for-you' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-xblue" />
            )}
          </button>
          <button
            onClick={() => setTab('following')}
            className="py-3.5 text-sm font-bold hover:bg-white/5 transition relative"
          >
            <span className={tab === 'following' ? 'text-white' : 'text-slate-500'}>{t('following')}</span>
            {tab === 'following' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-xblue" />
            )}
          </button>
        </div>
      </header>

      <TweetComposer onTweetCreated={handleTweetCreated} />

      {loading ? (
        <div className="p-8 text-center text-slate-500 text-sm">Loading real-time feed...</div>
      ) : tweets.length === 0 ? (
        <div className="p-8 text-center text-slate-500 text-sm">
          No posts yet. Post your first tweet above (try including "cricket" or "science" to test keyword alerts)!
        </div>
      ) : (
        tweets.map((tweet) => (
          <TweetCard key={tweet._id} tweet={tweet} onDelete={handleTweetDeleted} />
        ))
      )}
    </div>
  );
}
