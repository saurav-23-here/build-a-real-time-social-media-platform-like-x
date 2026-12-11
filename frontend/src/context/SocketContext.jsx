import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { API_BASE_URL } from '../services/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

/**
 * Task 5: Keyword Browser Notification API
 * Triggers a browser Notification popup displaying the FULL tweet content
 * whenever a tweet contains "cricket" or "science" AND the user has enabled
 * keyword notifications on their profile.
 */
export function triggerKeywordBrowserNotification(tweet, userEnabled) {
  if (!userEnabled) return;
  const content = (tweet?.content || '').trim();
  if (!content) return;

  const lower = content.toLowerCase();
  const matchedCricket = lower.includes('cricket');
  const matchedScience = lower.includes('science');

  if (!matchedCricket && !matchedScience) return;

  const matchedTag = matchedCricket && matchedScience
    ? 'Cricket & Science'
    : matchedCricket
    ? 'Cricket'
    : 'Science';

  const authorName = tweet?.author?.name || 'X User';
  const authorHandle = tweet?.author?.username ? `@${tweet.author.username}` : '';

  if ('Notification' in window) {
    if (Notification.permission === 'granted') {
      new Notification(`X Alert (${matchedTag}) • ${authorName} ${authorHandle}`, {
        body: content, // Displays full tweet content
        tag: `tweet-${tweet._id || Date.now()}`,
      });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          new Notification(`X Alert (${matchedTag}) • ${authorName} ${authorHandle}`, {
            body: content,
          });
        }
      });
    }
  }
}

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [latestTweet, setLatestTweet] = useState(null);
  const [toastAlert, setToastAlert] = useState(null);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const socket = io(API_BASE_URL, {
      transports: ['websocket', 'polling'],
    });

    socket.on('new_tweet', (tweet) => {
      setLatestTweet(tweet);

      const enabled = userRef.current?.keywordNotificationsEnabled ?? true;
      const content = (tweet?.content || '').trim();
      const lower = content.toLowerCase();

      if (enabled && (lower.includes('cricket') || lower.includes('science'))) {
        triggerKeywordBrowserNotification(tweet, true);
        setToastAlert({
          id: tweet._id || Date.now(),
          author: tweet.author?.name || 'User',
          content,
        });
        setTimeout(() => {
          setToastAlert(null);
        }, 7000);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user?._id]);

  return (
    <SocketContext.Provider value={{ latestTweet, toastAlert, dismissToast: () => setToastAlert(null) }}>
      {children}
      {toastAlert && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm bg-slate-900 border border-sky-500/60 shadow-2xl rounded-2xl p-4 text-sm animate-bounce">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
              Keyword Alert • {toastAlert.author}
            </span>
            <button onClick={() => setToastAlert(null)} className="text-slate-400 hover:text-white text-xs">
              ✕
            </button>
          </div>
          <p className="text-slate-100 whitespace-pre-wrap break-words">{toastAlert.content}</p>
        </div>
      )}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
