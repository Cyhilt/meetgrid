// Slot index 0 is 09:00 China Standard Time. The end index is exclusive.
const slots = 24;
const pad = n => String(n).padStart(2, '0');
const clock = i => pad(9 + Math.floor(i / 2)) + (i % 2 ? ':30' : ':00');

function rank(members, minutes) {
  const length = minutes / 30;
  if (!Number.isInteger(length) || length < 1 || length > slots)
    throw new RangeError('Invalid duration');
  const options = [];
  for (let i = 0; i <= slots - length; i++) {
    const available = [], missing = [];
    for (const member of members) {
      let fits = true;
      for (let k = i; k < i + length; k++) {
        if (!member.free[k]) { fits = false; break; }
      }
      (fits ? available : missing).push(member);
    }
    if (available.length && !missing.some(p => p.required))
      options.push({start:i, end:i+length, available, missing});
  }
  return options.sort((a,b) => b.available.length - a.available.length || a.start - b.start);
}

const utc = date => date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
function calendar(day, option, now = new Date()) {
  const start = Date.parse(day + 'T09:00:00+08:00');
  const time = i => utc(new Date(start + i * 1800000));
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MeetGrid//Schedule//ZH',
    'BEGIN:VEVENT','UID:'+time(option.start)+'-'+now.getTime()+'@meetgrid.local',
    'DTSTAMP:'+utc(now),'DTSTART:'+time(option.start),'DTEND:'+time(option.end),
    'SUMMARY:小组会议','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
if (typeof module !== 'undefined') module.exports = {rank, calendar, clock, slots};
