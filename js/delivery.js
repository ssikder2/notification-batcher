// Step 2 of the pipeline: decide when each grouped notification is delivered.
//
// Walk the groups in the order their windows close. For each one:
//   - during quiet hours        -> hold it until quiet hours end
//   - hourly cap already hit    -> hold it until the next allowed hour
//   - otherwise                 -> send it right away
// Everything held is rolled into one summary digest, sent at the release time.
//
// Each group moves through: grouping -> (held) -> sent.

const MINUTES_PER_DAY = 24 * 60;

export function isQuietTime(minute, rules) {
  if (!rules.quietEnabled || rules.quietStart === rules.quietEnd) return false;
  const minuteOfDay = minute % MINUTES_PER_DAY;
  const start = rules.quietStart * 60;
  const end = rules.quietEnd * 60;
  if (start < end) return minuteOfDay >= start && minuteOfDay < end;
  return minuteOfDay >= start || minuteOfDay < end; // e.g. 22:00 -> 07:00 wraps midnight
}

// The first minute at or after `minute` that is outside quiet hours.
export function nextOpenMinute(minute, rules) {
  if (!isQuietTime(minute, rules)) return minute;
  const minuteOfDay = minute % MINUTES_PER_DAY;
  const dayStart = minute - minuteOfDay;
  const end = rules.quietEnd * 60;
  return minuteOfDay < end ? dayStart + end : dayStart + MINUTES_PER_DAY + end;
}

export function planDelivery(groups, rules) {
  const ordered = [...groups].sort((a, b) => a.readyMinute - b.readyMinute || a.id - b.id);
  const notifications = [];
  const sentPerHour = new Map(); // hour number -> notifications sent in it
  let held = [];
  let releaseMinute = null;

  const hourOf = (minute) => Math.floor(minute / 60);
  const sentInHour = (minute) => sentPerHour.get(hourOf(minute)) || 0;
  const countSent = (minute) => sentPerHour.set(hourOf(minute), sentInHour(minute) + 1);

  function hold(group, reason, release) {
    group.holdReason = reason;
    held.push(group);
    if (releaseMinute === null) releaseMinute = release;
  }

  function releaseDigest() {
    for (const group of held) group.sentMinute = releaseMinute;
    notifications.push({ kind: 'digest', groups: held, sentMinute: releaseMinute });
    countSent(releaseMinute);
    held = [];
    releaseMinute = null;
  }

  for (const group of ordered) {
    const minute = group.readyMinute;
    if (held.length > 0 && minute >= releaseMinute) releaseDigest();

    if (isQuietTime(minute, rules)) {
      hold(group, 'quiet hours', nextOpenMinute(minute, rules));
    } else if (sentInHour(minute) >= rules.hourlyCap) {
      const nextHour = (hourOf(minute) + 1) * 60;
      hold(group, 'hourly cap', nextOpenMinute(nextHour, rules));
    } else {
      group.sentMinute = minute;
      notifications.push({ kind: 'single', groups: [group], sentMinute: minute });
      countSent(minute);
    }
  }
  if (held.length > 0) releaseDigest();

  return notifications;
}

// Where a group is in its life at a given moment on the timeline.
export function groupStatusAt(group, now) {
  if (now < group.readyMinute) return 'grouping';
  if (now < group.sentMinute) return 'held';
  return 'sent';
}

// Whole-day numbers for the stats bar.
export function summarize(events, grouping, notifications) {
  const eventsIn = events.length;
  const notificationsOut = notifications.length;
  const heldGroups = grouping.groups.filter((group) => group.holdReason);
  return {
    eventsIn,
    notificationsOut,
    percentReduced: eventsIn === 0 ? 0 : Math.round((1 - notificationsOut / eventsIn) * 100),
    repeatsMerged: grouping.repeatEventIds.size,
    heldForQuiet: heldGroups.filter((group) => group.holdReason === 'quiet hours').length,
    heldForCap: heldGroups.filter((group) => group.holdReason === 'hourly cap').length,
    digests: notifications.filter((n) => n.kind === 'digest' && n.groups.length > 1).length,
  };
}
