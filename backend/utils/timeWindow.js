/**
 * Accurate IST (Asia/Kolkata, UTC+5:30) time inspection utilities.
 * Works identically regardless of the cloud server's local timezone.
 */

function getISTComponents(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const map = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const hour = parseInt(map.hour, 10) % 24;
  const minute = parseInt(map.minute, 10);
  const second = parseInt(map.second, 10);
  const dateString = `${map.year}-${map.month}-${map.day}`; // YYYY-MM-DD in IST
  const formattedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} IST`;

  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour,
    minute,
    second,
    dateString,
    formattedTime,
    totalMinutes: hour * 60 + minute,
  };
}

/**
 * Checks if current IST time falls within [startHour:startMinute, endHour:endMinute).
 * Example: 10:00 AM to 11:00 AM => startHour=10, startMinute=0, endHour=11, endMinute=0.
 */
function isWithinISTWindow(startHour, startMinute, endHour, endMinute, date = new Date()) {
  const ist = getISTComponents(date);
  const startTotal = startHour * 60 + startMinute;
  const endTotal = endHour * 60 + endMinute;
  const allowed = ist.totalMinutes >= startTotal && ist.totalMinutes < endTotal;
  return {
    allowed,
    currentIST: ist.formattedTime,
    dateString: ist.dateString,
  };
}

module.exports = {
  getISTComponents,
  isWithinISTWindow,
};
