import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import api from '../services/api';
import TweetCard from '../components/TweetCard';
import { useLanguage } from '../context/LanguageContext';

export default function Explore() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQ);
  const [tweets, setTweets] = useState([]);
  const [loading, setLoading] = useState(false);

  const searchTweets = async (q) => {
    setLoading(true);
    try {
      const { data } = await api.get('/tweets', { params: { search: q } });
      setTweets(data.tweets || []);
    } catch (_err) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
    searchTweets(q);
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams(query.trim() ? { q: query.trim() } : {});
  };

  return (
    <div>
      <header className="sticky top-0 z-20 bg-black/85 backdrop-blur border-b border-xborder p-3">
        <form onSubmit={handleSubmit} className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full pl-11 pr-4 py-2 rounded-full bg-xdark border border-xborder focus:border-xblue text-sm text-white focus:outline-none"
          />
        </form>
        <div className="flex items-center gap-2 mt-2.5 overflow-x-auto pb-1">
          {['cricket', 'science', 'MERN', 'Audio'].map((tag) => (
            <button
              key={tag}
              onClick={() => setSearchParams({ q: tag })}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                query.toLowerCase() === tag.toLowerCase()
                  ? 'bg-xblue border-xblue text-white'
                  : 'border-xborder text-slate-300 hover:bg-white/5'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <div className="p-8 text-center text-slate-500 text-sm">Searching posts...</div>
      ) : tweets.length === 0 ? (
        <div className="p-8 text-center text-slate-500 text-sm">No matching tweets found.</div>
      ) : (
        tweets.map((tweet) => (
          <TweetCard
            key={tweet._id}
            tweet={tweet}
            onDelete={(id) => setTweets((prev) => prev.filter((item) => item._id !== id))}
          />
        ))
      )}
    </div>
  );
}
