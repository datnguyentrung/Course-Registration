import type { PeriodProfile } from '../../src/domain/models';

/**
 * MOCK TEST FIXTURE ONLY — NOT official PTIT period hours.
 * Used exclusively in automated unit/integration/E2E tests to verify scheduling,
 * conflict detection, and calendar rendering engines.
 */
export const MOCK_TEST_PERIOD_PROFILE: PeriodProfile = {
  id: 'mock-test-profile',
  name: 'Mock Test Profile (50m/tiết)',
  updatedAt: '2026-01-01T00:00:00.000Z',
  periods: [
    { period: 1, startMinute: 7 * 60, endMinute: 7 * 60 + 50 }, // 07:00 - 07:50
    { period: 2, startMinute: 8 * 60, endMinute: 8 * 60 + 50 }, // 08:00 - 08:50
    { period: 3, startMinute: 9 * 60, endMinute: 9 * 60 + 50 }, // 09:00 - 09:50
    { period: 4, startMinute: 10 * 60, endMinute: 10 * 60 + 50 }, // 10:00 - 10:50
    { period: 5, startMinute: 11 * 60, endMinute: 11 * 60 + 50 }, // 11:00 - 11:50
    { period: 6, startMinute: 12 * 60, endMinute: 12 * 60 + 50 }, // 12:00 - 12:50
    { period: 7, startMinute: 13 * 60, endMinute: 13 * 60 + 50 }, // 13:00 - 13:50
    { period: 8, startMinute: 14 * 60, endMinute: 14 * 60 + 50 }, // 14:00 - 14:50
    { period: 9, startMinute: 15 * 60, endMinute: 15 * 60 + 50 }, // 15:00 - 15:50
    { period: 10, startMinute: 16 * 60, endMinute: 16 * 60 + 50 }, // 16:00 - 16:50
    { period: 11, startMinute: 17 * 60, endMinute: 17 * 60 + 50 }, // 17:00 - 17:50
    { period: 12, startMinute: 18 * 60, endMinute: 18 * 60 + 50 }, // 18:00 - 18:50
    { period: 13, startMinute: 19 * 60, endMinute: 19 * 60 + 50 }, // 19:00 - 19:50
    { period: 14, startMinute: 20 * 60, endMinute: 20 * 60 + 50 }, // 20:00 - 20:50
  ],
};
