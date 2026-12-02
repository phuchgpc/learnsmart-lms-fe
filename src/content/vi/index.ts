import {admin} from './admin';
import {auth} from './auth';
import {catalog} from './catalog';
import {certificates} from './certificates';
import {common} from './common';
import {errors} from './errors';
import {learner} from './learner';
import {reports} from './reports';
import {staff} from './staff';
import {surveys} from './surveys';

/**
 * All user-facing copy (Vietnamese). Components never hard-code display text:
 * pages read from `content` and pass strings down as props.
 * Keep the shape stable so a second locale can be added behind the same type later.
 */
export const content = {
  common,
  errors,
  auth,
  learner,
  admin,
  catalog,
  certificates,
  reports,
  staff,
  surveys,
} as const;

export type Content = typeof content;
