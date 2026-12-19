// Wires the controls to the pipeline:
//   raw events -> groupEvents (window + dedupe) -> planDelivery (cap + quiet hours) -> render

import { USER_NAME, POSTS, SAMPLE_EVENTS } from './data.js';
import { groupEvents } from './grouping.js';
import { planDelivery, summarize } from './delivery.js';
import { formatClock } from './format.js';
import { renderStats, renderEventFeed, renderWaiting, renderInbox } from './render.js';

const REPLAY_STEP_MINUTES = 10; // how far the timeline moves per tick
const REPLAY_TICK_MS = 40;

const byId = (id) => document.getElementById(id);
const inputs = {
  window: byId('window-input'),
  cap: byId('cap-input'),
  quietEnabled: byId('quiet-enabled'),
  quietStart: byId('quiet-start'),
  quietEnd: byId('quiet-end'),
  time: byId('time-input'),
};

let result = null; // latest pipeline output
let replayTimer = null;

function readRules() {
  return {
    windowMinutes: Number(inputs.window.value),
    hourlyCap: Number(inputs.cap.value),
    quietEnabled: inputs.quietEnabled.checked,
    quietStart: Number(inputs.quietStart.value),
    quietEnd: Number(inputs.quietEnd.value),
  };
}

function runPipeline(rules) {
  const grouping = groupEvents(SAMPLE_EVENTS, rules.windowMinutes);
  const notifications = planDelivery(grouping.groups, rules);
  const stats = summarize(SAMPLE_EVENTS, grouping, notifications);
  return { grouping, notifications, stats };
}

// Rules changed: rerun the whole pipeline, then redraw.
function recompute() {
  const rules = readRules();
  byId('window-value').textContent = rules.windowMinutes === 0 ? 'off' : `${rules.windowMinutes} min`;
  byId('cap-value').textContent = `${rules.hourlyCap} per hour`;
  inputs.quietStart.disabled = !rules.quietEnabled;
  inputs.quietEnd.disabled = !rules.quietEnabled;
  result = runPipeline(rules);
  renderStats(byId('stats'), result.stats);
  redraw();
}

// Timeline moved: redraw the columns for the new moment.
function redraw() {
  const now = Number(inputs.time.value);
  byId('time-value').textContent = formatClock(now);
  const arrived = renderEventFeed(byId('event-list'), SAMPLE_EVENTS, result.grouping, now, POSTS);
  renderWaiting(byId('waiting-list'), result.grouping.groups, now, POSTS);
  const delivered = renderInbox(byId('inbox-list'), result.notifications, now, POSTS);
  byId('events-count').textContent = `${arrived} of ${SAMPLE_EVENTS.length}`;
  byId('inbox-count').textContent = `${delivered} of ${result.notifications.length}`;
}

function stopReplay() {
  clearInterval(replayTimer);
  replayTimer = null;
  byId('play-button').textContent = '▶ Replay day';
}

function startReplay() {
  if (Number(inputs.time.value) >= Number(inputs.time.max)) inputs.time.value = 0;
  byId('play-button').textContent = '❚❚ Pause';
  replayTimer = setInterval(() => {
    const next = Number(inputs.time.value) + REPLAY_STEP_MINUTES;
    inputs.time.value = Math.min(next, Number(inputs.time.max));
    redraw();
    if (next >= Number(inputs.time.max)) stopReplay();
  }, REPLAY_TICK_MS);
}

function fillHourSelect(select, selectedHour) {
  for (let hour = 0; hour < 24; hour++) {
    const option = new Option(formatClock(hour * 60), String(hour));
    option.selected = hour === selectedHour;
    select.append(option);
  }
}

function setup() {
  byId('user-name').textContent = USER_NAME;
  fillHourSelect(inputs.quietStart, 22);
  fillHourSelect(inputs.quietEnd, 7);

  for (const name of ['window', 'cap', 'quietEnabled', 'quietStart', 'quietEnd']) {
    inputs[name].addEventListener('input', recompute);
  }
  inputs.time.addEventListener('input', () => {
    stopReplay();
    redraw();
  });
  byId('play-button').addEventListener('click', () => (replayTimer ? stopReplay() : startReplay()));

  recompute();
}

setup();
