import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  BEHAVIOR_SETTINGS,
  behaviorReason,
  behaviorScore,
  buildBehaviorProfile,
  decayFactor,
  interactionWeight,
  type InteractionSample,
} from './events.behavior.js';
import { relevanceScore } from './events.relevance.js';

const now = new Date('2026-12-10T00:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();

function sample(overrides: Partial<InteractionSample>): InteractionSample {
  return {
    eventId: 1,
    kind: 'view',
    value: null,
    createdAt: daysAgo(0),
    category: 'lecture',
    topics: ['security'],
    sourceId: 1,
    ...overrides,
  };
}

describe('行為偏好（#108）', () => {
  test('各種行為的權重；評分依分數決定正負，3 分不影響', () => {
    assert.equal(interactionWeight('calendar_add', null), 3);
    assert.equal(interactionWeight('calendar_hide', null), -3);
    assert.equal(interactionWeight('outbound_click', null), 2);
    assert.equal(interactionWeight('view', null), 1);
    assert.equal(interactionWeight('rating', 5), BEHAVIOR_SETTINGS.ratingHigh);
    assert.equal(interactionWeight('rating', 1), BEHAVIOR_SETTINGS.ratingLow);
    assert.equal(interactionWeight('rating', 3), 0);
  });

  test('越久以前的行為影響越小：經過一個半衰期只算一半', () => {
    assert.equal(decayFactor(daysAgo(0), now), 1);
    assert.ok(Math.abs(decayFactor(daysAgo(BEHAVIOR_SETTINGS.halfLifeDays), now) - 0.5) < 1e-9);
  });

  test('權重分給活動的每個領域，類別與來源各得四分之一', () => {
    const profile = buildBehaviorProfile(
      [sample({ kind: 'calendar_add', topics: ['security', 'it'] })],
      now,
    );
    assert.equal(profile.topics.security, 3);
    assert.equal(profile.topics.it, 3);
    assert.equal(profile.categories.lecture, 0.75);
    assert.equal(profile.sources[1], 0.75);
  });

  test('加入後又隱藏只算隱藏；評分改過只算最後一次', () => {
    const profile = buildBehaviorProfile(
      [
        sample({ kind: 'calendar_add', createdAt: daysAgo(2) }),
        sample({ kind: 'calendar_hide', createdAt: daysAgo(1) }),
        sample({ eventId: 2, kind: 'rating', value: 5, createdAt: daysAgo(3), topics: ['ai'] }),
        sample({ eventId: 2, kind: 'rating', value: 1, createdAt: daysAgo(1), topics: ['ai'] }),
      ],
      now,
    );
    assert.ok((profile.topics.security ?? 0) < 0);
    assert.ok((profile.topics.ai ?? 0) < 0);
  });

  test('分數有上下限：再多行為也不超過 +4，再多反向行為也不低於 -3', () => {
    const many = (kind: 'calendar_add' | 'calendar_hide') =>
      buildBehaviorProfile(
        Array.from({ length: 50 }, (_, i) => sample({ eventId: i + 1, kind })),
        now,
      );
    const liked = behaviorScore(many('calendar_add'), {
      category: 'lecture',
      topics: ['security'],
    });
    const disliked = behaviorScore(many('calendar_hide'), {
      category: 'lecture',
      topics: ['security'],
    });
    assert.ok(liked > 3.5 && liked <= BEHAVIOR_SETTINGS.max);
    assert.ok(disliked < -2.5 && disliked >= BEHAVIOR_SETTINGS.min);
  });

  test('少量行為就有感，但不會把不相關的活動拉高', () => {
    const profile = buildBehaviorProfile([sample({ kind: 'outbound_click' })], now);
    assert.ok(behaviorScore(profile, { category: 'lecture', topics: ['security'] }) > 0.5);
    assert.equal(behaviorScore(profile, { category: 'sports', topics: ['ball_sports'] }), 0);
  });

  test('推薦原因列出偏好最強、且達門檻的領域', () => {
    const profile = buildBehaviorProfile(
      [sample({ kind: 'calendar_add' }), sample({ eventId: 2, kind: 'view', topics: ['ai'] })],
      now,
    );
    assert.equal(
      behaviorReason(profile, { category: 'lecture', topics: ['ai', 'security'] }),
      '你常看「資安」相關活動',
    );
    assert.equal(behaviorReason(profile, { category: 'sports', topics: ['ai'] }), null);
  });

  test('行為偏好會加進相關度：同樣沒有系所與偏好領域，常看的領域分數較高', () => {
    const behavior = buildBehaviorProfile(
      [sample({ kind: 'calendar_add' }), sample({ eventId: 2, kind: 'outbound_click' })],
      now,
    );
    const profile = { department: null, grade: null, interests: [], behavior };
    const target = {
      category: 'lecture' as const,
      audiences: [],
      audienceDepartments: [],
      audienceGrades: [],
    };
    assert.ok(
      relevanceScore(profile, { ...target, topics: ['security'] }) >
        relevanceScore(profile, { ...target, topics: ['arts'] }),
    );
  });
});
