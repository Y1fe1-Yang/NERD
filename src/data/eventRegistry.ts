
import { GameEvent } from '../types';
import { ACADEMIC_EVENTS } from './events/academicEvents';
import { CIVIL_EVENTS } from './events/civilEvents';
import { CORPORATE_EVENTS } from './events/corporateEvents';
import { COMMON_EVENTS } from './events/commonEvents';

export const EVENTS: Record<string, GameEvent> = {
  ...ACADEMIC_EVENTS,
  ...CIVIL_EVENTS,
  ...CORPORATE_EVENTS,
  ...COMMON_EVENTS
};
