import {delay, http} from 'msw';
import {env} from '@/config/env';
import {apiError} from '../lib/http';
import {accountHandlers} from './account';
import {catalogHandlers} from './catalog';
import {certificateHandlers} from './certificates';
import {certificateTemplateHandlers} from './certificateTemplates';
import {courseHandlers} from './courses';
import {groupHandlers} from './groups';
import {learnerManagementHandlers} from './learners';
import {learningPathHandlers} from './learningPaths';
import {lessonHandlers} from './lessons';
import {libraryHandlers} from './library';
import {oauthHandlers} from './oauth';
import {reportHandlers} from './reports';
import {resourceHandlers} from './resources';
import {staffHandlers} from './staff';
import {surveyHandlers} from './surveys';
import {uploadHandlers} from './uploads';

/**
 * Every endpoint of docs/LMS-frontend-integration.md (+ the proposed phase 2–3, staff and
 * catalog API),
 * answered in the browser.
 * Order matters: the first matching handler wins; a handler that returns nothing falls through.
 */
export const handlers = [
  // Simulated latency for every backend call (falls through to the real handler).
  http.all(`${env.apiUrl}/*`, async () => {
    await delay(env.mockDelayMs);
  }),
  ...oauthHandlers,
  ...accountHandlers,
  ...courseHandlers,
  ...lessonHandlers,
  ...surveyHandlers,
  ...certificateHandlers,
  ...groupHandlers,
  ...learnerManagementHandlers,
  ...libraryHandlers,
  ...reportHandlers,
  ...staffHandlers,
  ...catalogHandlers,
  ...learningPathHandlers,
  ...uploadHandlers,
  ...resourceHandlers,
  ...certificateTemplateHandlers,
  // Anything else on the backend host: make the gap obvious instead of hitting the network.
  http.all(`${env.apiUrl}/*`, ({request}) =>
    apiError(
      501,
      'not_mocked',
      `Bản giả lập chưa có ${request.method} ${new URL(request.url).pathname}`,
    ),
  ),
];
