// Drawing the page. These functions only read pipeline results; they never
// change them. Text is always set with textContent, never as HTML.

import { formatClock, describeEvent, describeGroup, describeDigest } from './format.js';
import { groupStatusAt } from './delivery.js';

const TYPE_LETTERS = { like: 'L', comment: 'C', follow: 'F', tag: 'T' };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function typeBadge(type) {
  const badge = el('span', `badge badge-${type}`, TYPE_LETTERS[type]);
  badge.title = type;
  return badge;
}

function chip(label, kind) {
  return el('span', `chip chip-${kind}`, label);
}

function emptyRow(text) {
  return el('li', 'empty', text);
}

export function renderStats(container, stats) {
  const items = [
    ['Events in', stats.eventsIn],
    ['Notifications out', stats.notificationsOut],
    ['Reduced', `${stats.percentReduced}%`],
    ['Repeats merged', stats.repeatsMerged],
    ['Held: quiet hours', stats.heldForQuiet],
    ['Held: hourly cap', stats.heldForCap],
    ['Digests', stats.digests],
  ];
  container.replaceChildren(
    ...items.map(([label, value]) => {
      const box = el('div', 'stat');
      box.append(el('div', 'stat-value', String(value)), el('div', 'stat-label', label));
      return box;
    }),
  );
}

// Left column: every raw event that has arrived by `now`, newest first.
export function renderEventFeed(list, events, grouping, now, posts) {
  const arrived = events.filter((event) => event.minute <= now).reverse();
  if (arrived.length === 0) {
    list.replaceChildren(emptyRow('No events yet. Move the timeline forward.'));
    return arrived.length;
  }
  list.replaceChildren(
    ...arrived.map((event) => {
      const group = grouping.groupByEventId.get(event.id);
      const status = groupStatusAt(group, now);
      const row = el('li', 'row');
      const body = el('div', 'row-body');
      body.append(el('div', 'row-text', describeEvent(event, posts)), el('div', 'row-meta', formatClock(event.minute)));
      const chips = el('div', 'row-chips');
      if (grouping.repeatEventIds.has(event.id)) chips.append(chip('repeat', 'repeat'));
      chips.append(chip(status, status));
      row.append(typeBadge(event.type), body, chips);
      return row;
    }),
  );
  return arrived.length;
}

// Right column, top: groups that have started but are not delivered yet.
export function renderWaiting(list, groups, now, posts) {
  const waiting = groups.filter((group) => group.startMinute <= now && group.sentMinute > now);
  if (waiting.length === 0) {
    list.replaceChildren(emptyRow('Nothing waiting right now.'));
    return;
  }
  list.replaceChildren(
    ...waiting.map((group) => {
      const status = groupStatusAt(group, now);
      const when = status === 'grouping'
        ? `window closes ${formatClock(group.readyMinute)}`
        : `held for ${group.holdReason}, releases ${formatClock(group.sentMinute)}`;
      const row = el('li', 'row');
      const body = el('div', 'row-body');
      body.append(el('div', 'row-text', describeGroup(group, posts)), el('div', 'row-meta', when));
      row.append(typeBadge(group.type), body, chip(status, status));
      return row;
    }),
  );
}

// Right column, bottom: what Jordan has actually received by `now`.
export function renderInbox(list, notifications, now, posts) {
  const delivered = notifications.filter((n) => n.sentMinute <= now).reverse();
  if (delivered.length === 0) {
    list.replaceChildren(emptyRow('Inbox is empty so far.'));
    return delivered.length;
  }
  list.replaceChildren(
    ...delivered.map((notification) => {
      const row = el('li', 'row notification');
      const body = el('div', 'row-body');
      const first = notification.groups[0];

      if (notification.groups.length > 1) {
        row.classList.add('digest');
        row.append(el('span', 'badge badge-digest', 'Σ'));
        body.append(
          el('div', 'row-text', `While notifications were paused: ${describeDigest(notification.groups)}`),
          el('div', 'row-meta', `Summary of ${notification.groups.length} notifications · ${formatClock(notification.sentMinute)}`),
        );
        row.append(body);
      } else {
        row.append(typeBadge(first.type));
        const count = first.eventIds.length;
        const meta = `${formatClock(notification.sentMinute)}${count > 1 ? ` · from ${count} events` : ''}`;
        body.append(el('div', 'row-text', describeGroup(first, posts)), el('div', 'row-meta', meta));
        row.append(body);
        if (notification.kind === 'digest') row.append(chip(`delayed: ${first.holdReason}`, 'held'));
      }
      return row;
    }),
  );
  return delivered.length;
}
