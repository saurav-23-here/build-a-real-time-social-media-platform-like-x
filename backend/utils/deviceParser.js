/**
 * Parses User-Agent, Client Hints, and IP address into structured login metadata:
 * - browser (e.g., Google Chrome, Microsoft Edge, Internet Explorer, Firefox, Safari)
 * - os (e.g., Windows, macOS, Android, iOS, Linux)
 * - deviceCategory ('desktop' | 'laptop' | 'mobile')
 * - ipAddress
 */

function parseDeviceInfo(req) {
  const ua = (req.headers['user-agent'] || '').toString();
  const clientDeviceHint = (req.headers['x-device-category'] || req.body?.deviceCategory || '').toLowerCase();
  const screenWidth = Number(req.headers['x-screen-width'] || req.body?.screenWidth || 0);

  // 1. Browser detection
  let browser = 'Unknown Browser';
  let isMicrosoftBrowser = false;
  let isGoogleChrome = false;

  if (/Edg\//i.test(ua) || /Edge\//i.test(ua)) {
    browser = 'Microsoft Edge';
    isMicrosoftBrowser = true;
  } else if (/MSIE|Trident\//i.test(ua)) {
    browser = 'Internet Explorer';
    isMicrosoftBrowser = true;
  } else if (/OPR\/|Opera/i.test(ua)) {
    browser = 'Opera';
  } else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) {
    browser = 'Google Chrome';
    isGoogleChrome = true;
  } else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) {
    browser = 'Apple Safari';
  } else if (/Firefox\//i.test(ua)) {
    browser = 'Mozilla Firefox';
  }

  // 2. Operating System detection
  let os = 'Unknown OS';
  if (/Windows NT 10\.0/i.test(ua)) os = 'Windows 10/11';
  else if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  // 3. Device Category detection ('desktop' | 'laptop' | 'mobile')
  let deviceCategory = 'desktop';
  const isMobileUA = /Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);

  if (['desktop', 'laptop', 'mobile'].includes(clientDeviceHint)) {
    deviceCategory = clientDeviceHint;
  } else if (isMobileUA) {
    deviceCategory = 'mobile';
  } else if (screenWidth > 0 && screenWidth <= 1440 && /Mac OS X|Windows|Linux/i.test(ua)) {
    // Typical laptop viewport widths (1024px - 1440px) vs external desktop monitors (>1440px)
    deviceCategory = 'laptop';
  } else if (/Macintosh/i.test(ua) && screenWidth === 0) {
    deviceCategory = 'laptop';
  } else {
    deviceCategory = 'desktop';
  }

  // 4. IP Address extraction
  const forwarded = req.headers['x-forwarded-for'];
  let ipAddress = forwarded
    ? forwarded.split(',')[0].trim()
    : req.socket?.remoteAddress || req.ip || '127.0.0.1';

  if (ipAddress.startsWith('::ffff:')) {
    ipAddress = ipAddress.replace('::ffff:', '');
  }
  if (ipAddress === '::1') {
    ipAddress = '127.0.0.1';
  }

  return {
    browser,
    os,
    deviceCategory,
    ipAddress,
    isMicrosoftBrowser,
    isGoogleChrome,
  };
}

module.exports = { parseDeviceInfo };
