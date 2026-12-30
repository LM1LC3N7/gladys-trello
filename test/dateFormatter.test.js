// -----------------------------------------------------------------------------
// Date formatters are created once and reused: a new Intl.DateTimeFormat at
// every call keeps native memory, freed too late for a small container.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardsWidget, formatDue } from '../src/widget.js';

const START = Date.parse('2026-10-14T12:05:00.000Z');
const HOUR = 3_600_000;

/** How many formatters `run` creates over 200 calls, one hour apart. */
function created(run) {
  const Original = Intl.DateTimeFormat;
  let count = 0;
  Intl.DateTimeFormat = class extends Original {
    constructor(...args) {
      super(...args);
      count += 1;
    }
  };
  try {
    for (let i = 0; i < 200; i += 1) run(START + i * HOUR);
  } finally {
    Intl.DateTimeFormat = Original;
  }
  return count;
}

test('the due date', () => {
  const count = created((at) => formatDue(at, 'Europe/Paris', 'fr'));
  assert.ok(count <= 1, `${count} formatters created`);
});

test('the cards widget', () => {
  const count = created((at) =>
    cardsWidget({
      boards: [
        {
          name: 'Home',
          lists: new Map([['l', 'To do']]),
          cards: new Map([['c', { id: 'c', name: 'Bins', idList: 'l', due: at + 30 * HOUR }]]),
        },
      ],
      now: at,
      soonHours: 48,
      timeZone: 'Europe/Paris',
      language: 'fr',
    }),
  );
  assert.ok(count <= 4, `${count} formatters created`);
});

test('an unknown time zone still throws', () => {
  assert.throws(() => formatDue(START, 'Not/AZone', 'fr'), RangeError);
  assert.throws(() => formatDue(START, 'Not/AZone', 'fr'), RangeError);
});
