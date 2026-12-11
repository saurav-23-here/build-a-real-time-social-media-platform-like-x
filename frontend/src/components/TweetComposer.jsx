import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Image, Mic, Square, Upload, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { triggerKeywordBrowserNotification } from '../context/SocketContext';

const MAX_AUDIO_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_AUDIO_SECONDS = 300; // 5 minutes

export default function TweetComposer({ onTweetCreated }) {
  const { user, updateUser } = useAuth();
  const { t } = useLanguage();

  const [mode, setMode] = useState('text'); // 'text' | 'audio'
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  // Audio states (Task 4)
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState('');
  const [audioDuration, setAudioDuration] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioOtpSent, setAudioOtpSent] = useState(false);
  const [audioOtpCode, setAudioOtpCode] = useState('');
  const [audioOtpMeta, setAudioOtpMeta] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const tweetLimit = user?.tweetLimit ?? 1;
  const usedCount = user?.tweetsPostedCount ?? 0;
  const quotaReached = tweetLimit !== -1 && usedCount >= tweetLimit;

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Start Live Audio Recording
  const startRecording = async () => {
    setError('');
    setInfo('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      setRecordSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());
        if (blob.size > MAX_AUDIO_BYTES) {
          setError('Recorded audio exceeds 100 MB limit.');
          return;
        }
        setAudioBlob(blob);
        setAudioPreviewUrl(URL.createObjectURL(blob));
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => {
          const next = prev + 1;
          setAudioDuration(next);
          if (next >= MAX_AUDIO_SECONDS) {
            stopRecording();
          }
          return next;
        });
      }, 1000);
    } catch (_err) {
      setError('Microphone permission denied or unavailable. You can upload an audio file instead.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  // Handle Audio File Upload & Client Duration / Size Check
  const handleAudioFileUpload = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_AUDIO_BYTES) {
      setError('Audio file exceeds the maximum allowed size of 100 MB.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const tempAudio = new Audio(objectUrl);
    tempAudio.onloadedmetadata = () => {
      const dur = Math.round(tempAudio.duration || 0);
      if (dur > MAX_AUDIO_SECONDS) {
        setError(`Audio duration (${dur}s) exceeds the maximum limit of 5 minutes (300 seconds).`);
        URL.revokeObjectURL(objectUrl);
        return;
      }
      setAudioDuration(dur);
      setAudioBlob(file);
      setAudioPreviewUrl(objectUrl);
    };
    tempAudio.onerror = () => {
      setAudioBlob(file);
      setAudioPreviewUrl(objectUrl);
    };
  };

  // Step 1 of Audio Tweet: Request Email OTP (enforces 2:00 PM - 7:00 PM IST window)
  const handleSendAudioOtp = async () => {
    setError('');
    setInfo('');
    if (!audioBlob) {
      setError('Please record or upload an audio clip first.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/tweets/audio/send-otp');
      setAudioOtpSent(true);
      setAudioOtpMeta(data);
      setInfo(data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send audio upload OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Text/Image Tweet OR Verified Audio Tweet
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (quotaReached) {
      setError('Tweet quota exceeded for your current subscription plan.');
      return;
    }

    if (mode === 'text') {
      if (!content.trim() && !imageFile) return;
      setSubmitting(true);
      try {
        const formData = new FormData();
        formData.append('content', content);
        if (imageFile) formData.append('image', imageFile);

        const { data } = await api.post('/tweets', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        updateUser({ tweetsPostedCount: data.tweetsPostedCount });
        triggerKeywordBrowserNotification(data.tweet, user?.keywordNotificationsEnabled);
        setContent('');
        setImageFile(null);
        setImagePreview('');
        onTweetCreated?.(data.tweet);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to post tweet.');
      } finally {
        setSubmitting(false);
      }
    } else {
      // Audio Tweet Upload
      if (!audioBlob) {
        setError('Please record or upload an audio file.');
        return;
      }
      if (!audioOtpCode.trim()) {
        setError('Please enter the Email OTP sent to your registered email.');
        return;
      }
      setSubmitting(true);
      try {
        const formData = new FormData();
        formData.append('audio', audioBlob, audioBlob.name || 'voice-tweet.webm');
        formData.append('content', content);
        formData.append('otp', audioOtpCode.trim());
        formData.append('clientDuration', String(audioDuration || recordSeconds));

        const { data } = await api.post('/tweets/audio', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        updateUser({ tweetsPostedCount: data.tweetsPostedCount });
        triggerKeywordBrowserNotification(data.tweet, user?.keywordNotificationsEnabled);
        setContent('');
        setAudioBlob(null);
        setAudioPreviewUrl('');
        setAudioDuration(0);
        setRecordSeconds(0);
        setAudioOtpSent(false);
        setAudioOtpCode('');
        setAudioOtpMeta(null);
        setInfo('Audio tweet published!');
        onTweetCreated?.(data.tweet);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to publish audio tweet.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  const formatDuration = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="border-b border-xborder p-4">
      {/* Mode Switch Tabs */}
      <div className="flex items-center justify-between mb-3">
        <div className="inline-flex rounded-full bg-xdark p-1 border border-xborder">
          <button
            type="button"
            onClick={() => {
              setMode('text');
              setError('');
            }}
            className={`px-3.5 py-1 rounded-full text-xs font-bold transition ${
              mode === 'text' ? 'bg-xblue text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t('textTweet')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('audio');
              setError('');
            }}
            className={`px-3.5 py-1 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
              mode === 'audio' ? 'bg-xblue text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            {t('audioTweet')}
          </button>
        </div>

        <span className="text-xs text-slate-400">
          Quota:{' '}
          <strong className={quotaReached ? 'text-red-400' : 'text-sky-400'}>
            {usedCount} / {tweetLimit === -1 ? '∞' : tweetLimit}
          </strong>
        </span>
      </div>

      {/* Quota Reached Banner */}
      {quotaReached && (
        <div className="mb-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs text-amber-200">
            You have reached your <strong>{(user?.subscriptionPlan || 'free').toUpperCase()}</strong> plan limit (
            {tweetLimit} tweet{tweetLimit === 1 ? '' : 's'}).
          </div>
          <Link
            to="/subscriptions"
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-xblue hover:bg-xbluehover text-white text-xs font-bold shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {t('upgradePlan')}
          </Link>
        </div>
      )}

      {error && (
        <div className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {info && (
        <div className="mb-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-xs">
          {info}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-white shrink-0">
          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
        </div>

        <div className="flex-1 min-w-0 space-y-3">
          <textarea
            rows={2}
            maxLength={280}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              mode === 'audio'
                ? 'Add a caption for your audio tweet (try mentioning "cricket" or "science")...'
                : t('whatsHappening')
            }
            className="w-full bg-transparent text-base sm:text-lg text-white placeholder-slate-500 resize-none focus:outline-none"
          />

          {/* Image Preview in Text Mode */}
          {mode === 'text' && imagePreview && (
            <div className="relative rounded-2xl overflow-hidden border border-xborder max-h-72">
              <img src={imagePreview} alt="Preview" className="w-full object-cover max-h-72" />
              <button
                type="button"
                onClick={() => {
                  setImageFile(null);
                  setImagePreview('');
                }}
                className="absolute top-2 right-2 bg-black/75 text-white rounded-full px-2.5 py-1 text-xs font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* Audio Recorder / Uploader Panel (Task 4) */}
          {mode === 'audio' && (
            <div className="p-3.5 rounded-2xl bg-xdark border border-xborder space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>Allowed Window: <strong className="text-sky-400">2:00 PM – 7:00 PM IST</strong></span>
                <span>Limits: <strong className="text-slate-200">Max 5 mins • Max 100 MB</strong></span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    {t('recordVoice')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-500 text-black text-xs font-bold animate-pulse"
                  >
                    <Square className="w-3.5 h-3.5" />
                    {t('stopRecording')} ({formatDuration(recordSeconds)} / 05:00)
                  </button>
                )}

                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-xborder hover:bg-white/5 text-xs font-semibold text-slate-200 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-sky-400" />
                  {t('uploadAudio')}
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleAudioFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {audioPreviewUrl && (
                <div className="space-y-2 pt-1">
                  <audio controls src={audioPreviewUrl} className="w-full h-10" />
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Duration: {formatDuration(audioDuration || recordSeconds)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAudioBlob(null);
                        setAudioPreviewUrl('');
                        setAudioOtpSent(false);
                        setAudioOtpCode('');
                      }}
                      className="text-red-400 hover:underline"
                    >
                      Remove audio
                    </button>
                  </div>
                </div>
              )}

              {/* Mandatory Email OTP Step before Audio Upload */}
              {audioBlob && !audioOtpSent && (
                <button
                  type="button"
                  disabled={submitting || quotaReached}
                  onClick={handleSendAudioOtp}
                  className="w-full py-2 rounded-xl bg-sky-500/20 border border-sky-500/50 hover:bg-sky-500/30 text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {submitting ? 'Sending OTP...' : t('sendAudioOtp')}
                </button>
              )}

              {audioOtpSent && (
                <div className="p-3 rounded-xl bg-black/60 border border-sky-500/40 space-y-2">
                  <div className="text-xs text-sky-300">
                    Enter the Email OTP sent to <strong>{audioOtpMeta?.maskedEmail}</strong>:
                  </div>
                  {audioOtpMeta?.demoOtp && (
                    <div className="text-xs font-mono text-amber-300">
                      Sandbox Email OTP: <strong>{audioOtpMeta.demoOtp}</strong>
                    </div>
                  )}
                  <input
                    type="text"
                    maxLength={6}
                    value={audioOtpCode}
                    onChange={(e) => setAudioOtpCode(e.target.value)}
                    placeholder="Enter 6-digit Email OTP"
                    className="w-full px-3 py-2 rounded-lg bg-xdark border border-xborder text-sm font-mono tracking-widest text-white focus:outline-none focus:border-xblue"
                  />
                </div>
              )}
            </div>
          )}

          {/* Footer Toolbar */}
          <div className="flex items-center justify-between pt-2 border-t border-xborder">
            <div className="flex items-center gap-2">
              {mode === 'text' && (
                <label className="p-2 rounded-full hover:bg-xblue/15 text-xblue cursor-pointer transition" title="Add Image">
                  <Image className="w-5 h-5" />
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
              )}
              <span className="text-xs text-slate-500">{content.length}/280</span>
            </div>

            <button
              type="submit"
              disabled={
                submitting ||
                quotaReached ||
                (mode === 'text' && !content.trim() && !imageFile) ||
                (mode === 'audio' && (!audioBlob || !audioOtpSent || !audioOtpCode.trim()))
              }
              className="px-5 py-2 rounded-full bg-xblue hover:bg-xbluehover text-white text-sm font-bold disabled:opacity-40 transition"
            >
              {submitting ? 'Posting...' : mode === 'audio' ? t('verifyAndPostAudio') : t('post')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
