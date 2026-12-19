// Turning events, groups and digests into the sentences a user reads.

const VERBS = {
  like: 'liked',
  comment: 'commented on',
  tag: 'tagged you in',
  follow: 'started following you',
};

const COUNT_LABELS = {
  like: ['like', 'likes'],
  comment: ['comment', 'comments'],
  tag: ['tag', 'tags'],
  follow: ['new follower', 'new followers'],
};

// 75 -> "01:15", 1860 -> "07:00 (+1 day)"
export function formatClock(minute) {
  const minuteOfDay = minute % 1440;
  const hours = String(Math.floor(minuteOfDay / 60)).padStart(2, '0');
  const minutes = String(minuteOfDay % 60).padStart(2, '0');
  return `${hours}:${minutes}${minute >= 1440 ? ' (+1 day)' : ''}`;
}

// ["Priya", "Leo", "Sam", "Maya"] -> "Priya, Leo and 2 others"
export function joinNames(actors) {
  if (actors.length === 1) return actors[0];
  if (actors.length === 2) return `${actors[0]} and ${actors[1]}`;
  if (actors.length === 3) return `${actors[0]}, ${actors[1]} and ${actors[2]}`;
  return `${actors[0]}, ${actors[1]} and ${actors.length - 2} others`;
}

function target(type, post, posts) {
  if (type === 'follow') return '';
  if (type === 'tag') return ` ${posts[post]}`;
  return ` your post “${posts[post]}”`;
}

export function describeEvent(event, posts) {
  return `${event.actor} ${VERBS[event.type]}${target(event.type, event.post, posts)}`;
}

export function describeGroup(group, posts) {
  return `${joinNames(group.actors)} ${VERBS[group.type]}${target(group.type, group.post, posts)}`;
}

// "40 likes, 5 comments and 2 new followers"
export function describeDigest(groups) {
  const counts = { like: 0, comment: 0, tag: 0, follow: 0 };
  for (const group of groups) counts[group.type] += group.eventIds.length;

  const parts = Object.keys(counts)
    .filter((type) => counts[type] > 0)
    .map((type) => {
      const [singular, plural] = COUNT_LABELS[type];
      return `${counts[type]} ${counts[type] === 1 ? singular : plural}`;
    });
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}
