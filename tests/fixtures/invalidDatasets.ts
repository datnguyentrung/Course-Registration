import { SMALL_SCHEDULE_FIXTURE } from './smallScheduleFixture';

export const INVALID_SCHEMA_VERSION = {
  ...SMALL_SCHEDULE_FIXTURE,
  schemaVersion: 99,
};

export const INVALID_IMPOSSIBLE_DATE = {
  ...SMALL_SCHEDULE_FIXTURE,
  dataset: {
    ...SMALL_SCHEDULE_FIXTURE.dataset,
    startDate: '2027-02-30',
  },
};

export const INVALID_UNKNOWN_SUBJECT = {
  ...SMALL_SCHEDULE_FIXTURE,
  groups: [
    ...SMALL_SCHEDULE_FIXTURE.groups,
    {
      ...SMALL_SCHEDULE_FIXTURE.groups[0],
      id: 'UNKNOWN:1:-',
      subjectCode: 'DOES_NOT_EXIST',
      scheduleRules: [],
    },
  ],
};

export const INVALID_DUPLICATE_GROUP_ID = {
  ...SMALL_SCHEDULE_FIXTURE,
  groups: [
    ...SMALL_SCHEDULE_FIXTURE.groups,
    {
      ...SMALL_SCHEDULE_FIXTURE.groups[0],
      scheduleRules: [],
    },
  ],
};
