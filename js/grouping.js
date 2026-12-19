// Step 1 of the pipeline: group related raw events.
//
// Two events are "related" when they share a group key: the same type on the
// same post (e.g. likes on "Sunset from the pier"). Follows have no post, so
// all follows share one key.
//
// A group opens with its first event and stays open for `windowMinutes`.
// Any related event inside that window joins the group; the first one after
// it starts a new group. When the window closes the group is ready to send.
// A window of 0 turns grouping off: every event becomes its own notification.

export function groupKey(event) {
  return event.post ? `${event.type}:${event.post}` : event.type;
}

export function groupEvents(events, windowMinutes) {
  const groups = [];
  const openGroupByKey = new Map(); // key -> most recent group for that key
  const groupByEventId = new Map(); // event id -> the group it landed in
  const repeatEventIds = new Set(); // events from someone already in the group

  for (const event of events) {
    const key = groupKey(event);
    let group = openGroupByKey.get(key);
    const stillOpen = group && event.minute < group.startMinute + windowMinutes;

    if (!stillOpen) {
      group = {
        id: groups.length + 1,
        key,
        type: event.type,
        post: event.post,
        startMinute: event.minute,
        readyMinute: event.minute + windowMinutes, // when the window closes
        actors: [], // unique people, in order of arrival
        eventIds: [],
      };
      groups.push(group);
      openGroupByKey.set(key, group);
    }

    group.eventIds.push(event.id);
    groupByEventId.set(event.id, group);

    // Dedupe: the same person liking twice should not count as two people.
    if (group.actors.includes(event.actor)) {
      repeatEventIds.add(event.id);
    } else {
      group.actors.push(event.actor);
    }
  }

  return { groups, groupByEventId, repeatEventIds };
}
