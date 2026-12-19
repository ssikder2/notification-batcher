// Made-up sample data: one fictional user's 24-hour activity stream.
// Every name and post here is invented. Times are "minutes after midnight"
// (0 = 00:00, 720 = 12:00, 1439 = 23:59), which keeps all the math simple.

export const USER_NAME = 'Jordan';

// Post id -> title shown in notification text.
export const POSTS = {
  concert: 'Concert night',
  run: 'Morning run by the river',
  vacation: 'Vacation in Lisbon',
  sunset: 'Sunset from the pier',
  album: 'Maya’s album “Lake weekend”',
};

const FIRST_NAMES = [
  'Priya', 'Leo', 'Sam', 'Maya', 'Theo', 'Ines', 'Kofi', 'Lena', 'Ravi', 'Nora',
  'Diego', 'Aiko', 'Felix', 'Zara', 'Omar', 'Hana', 'Jonas', 'Lucia', 'Mateo', 'Elif',
  'Bruno', 'Yara', 'Nico', 'Tess', 'Ivan', 'Mira', 'Arlo', 'Suki', 'Owen', 'Dina',
];

// A friend Jordan knows, picked by number so the data is the same every load.
function friend(index) {
  return FIRST_NAMES[index % FIRST_NAMES.length];
}

// Strangers who find the viral photo: first name plus a last initial,
// so we can make many distinct people from a short list.
function stranger(index) {
  const initial = 'ABCDEFGH'[Math.floor(index / FIRST_NAMES.length) % 8];
  return `${FIRST_NAMES[index % FIRST_NAMES.length]} ${initial}.`;
}

function at(hours, minutes) {
  return hours * 60 + minutes;
}

function buildEvents() {
  const events = [];
  const add = (minute, type, actor, post) => events.push({ minute, type, actor, post });

  // 1. After midnight: leftover activity on last night's post (quiet hours).
  for (let i = 0; i < 8; i++) add(at(0, 10) + i * 17, 'like', friend(i + 3), 'concert');
  add(at(1, 5), 'comment', 'Theo', 'concert');
  add(at(2, 40), 'comment', 'Ines', 'concert');
  add(at(5, 50), 'follow', 'Kofi', null);

  // 2. Morning: a few new followers and likes on a run photo.
  add(at(7, 35), 'follow', 'Lena', null);
  add(at(7, 48), 'follow', 'Ravi', null);
  add(at(8, 20), 'follow', 'Nora', null);
  for (let i = 0; i < 5; i++) add(at(8, 0) + i * 6, 'like', friend(i + 10), 'run');

  // 3. A comment thread on the vacation post: 7 friends chatting back and forth.
  for (let i = 0; i < 20; i++) add(at(9, 0) + i * 6, 'comment', friend(i % 7), 'vacation');
  for (let i = 0; i < 10; i++) add(at(9, 5) + i * 11, 'like', friend(i + 12), 'vacation');

  // 4. The viral photo: a burst of 60 likes in about two hours, plus comments.
  for (let i = 0; i < 60; i++) add(at(12, 0) + i * 2 + (i % 3), 'like', stranger(i), 'sunset');
  add(at(12, 31), 'like', stranger(4), 'sunset'); // unliked and liked again: a repeat
  for (let i = 0; i < 6; i++) add(at(12, 30) + i * 15, 'comment', friend(i + 20), 'sunset');

  // 5. Tagged in a friend's album (Maya tags Jordan twice).
  add(at(15, 2), 'tag', 'Maya', 'album');
  add(at(15, 4), 'tag', 'Maya', 'album');
  add(at(15, 9), 'tag', 'Priya', 'album');

  // 6. Afternoon followers, spread out.
  for (let i = 0; i < 5; i++) add(at(16, 0) + i * 23, 'follow', friend(i + 22), null);

  // 7. Evening: the vacation post picks up again.
  for (let i = 0; i < 10; i++) add(at(18, 0) + i * 9, 'like', friend(i + 5), 'vacation');
  for (let i = 0; i < 8; i++) add(at(19, 30) + i * 12, 'comment', friend(i % 4), 'vacation');

  // 8. Late night, inside quiet hours (22:00 onward).
  for (let i = 0; i < 10; i++) add(at(22, 5) + i * 9, 'like', stranger(i + 60), 'sunset');
  for (let i = 0; i < 4; i++) add(at(22, 40) + i * 20, 'comment', friend(i + 15), 'sunset');
  add(at(23, 10), 'follow', 'Arlo', null);
  add(at(23, 45), 'follow', 'Suki', null);

  // Sort by time, then give each event a stable id.
  events.sort((a, b) => a.minute - b.minute);
  return events.map((event, index) => ({ id: index + 1, ...event }));
}

export const SAMPLE_EVENTS = buildEvents();
