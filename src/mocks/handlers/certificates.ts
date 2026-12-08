import {HttpResponse, http} from 'msw';
import type {GroupCertificate} from '@/features/admin-groups/model/types';
import type {Certificate, DownloadLink} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {CertificateRecord, UserRecord} from '../data/records';
import {db, findUser} from '../db';
import {resolveGroup} from '../lib/groupAccess';
import {apiError, apiPath, paginate, permissionDenied, queryParams} from '../lib/http';
import {isLearner, ruleGroupOf} from '../lib/learning';
import {withUser} from '../lib/session';

/** Certificates: the learner's own, and the ones issued in a group (group admin only). */

const LINK_TTL_MS = 5 * 60_000;

const notFound = () => apiError(404, 'certificate_not_found', 'Không tìm thấy chứng chỉ.');

function toCertificate(record: CertificateRecord, user: UserRecord, groupId: string): Certificate {
  return {
    id: record.id,
    course_id: record.course_id,
    course_title: db.courses.find(c => c.id === record.course_id)?.title ?? '',
    group_id: groupId,
    full_name: user.full_name,
    completed_on: record.issued_at.slice(0, 10),
    issued_at: record.issued_at,
    status: 'ready',
  };
}

/** The mock has no PDF renderer: the "file" is a small text blob. */
function mockPdfLink(record: CertificateRecord, user: UserRecord): DownloadLink {
  const course = db.courses.find(c => c.id === record.course_id);
  const body = `Chứng chỉ\n${user.full_name}\n${course?.title ?? ''}\n${record.issued_at}\n`;
  const url = URL.createObjectURL(new Blob([body], {type: 'application/pdf'}));
  setTimeout(() => URL.revokeObjectURL(url), LINK_TTL_MS);
  return {url, expires_at: new Date(Date.now() + LINK_TTL_MS).toISOString()};
}

export const certificateHandlers = [
  http.get(
    apiPath(endpoints.certificates),
    withUser(({request, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const certificates = db.certificates
        .filter(certificate => certificate.user_id === user.id)
        .sort((a, b) => b.issued_at.localeCompare(a.issued_at))
        .map(certificate =>
          toCertificate(certificate, user, ruleGroupOf(user, certificate.course_id)?.id ?? ''),
        );
      return paginate(request, certificates);
    }),
  ),

  http.get(
    apiPath(endpoints.certificateDownload(':certificateId')),
    withUser<{certificateId: string}>(({params, user}) => {
      const certificate = db.certificates.find(
        candidate => candidate.id === params.certificateId && candidate.user_id === user.id,
      );
      if (!certificate) return notFound();
      return HttpResponse.json(mockPdfLink(certificate, user));
    }),
  ),

  // Group admin only (course staff do not see certificates).
  http.get(
    apiPath(endpoints.groupCertificates(':groupId')),
    withUser<{groupId: string}>(({request, params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'oversee');
      if (error) return error;
      const course = queryParams(request).get('course');
      const granted = new Set(
        db.assignments.filter(a => a.group_id === group.id).map(a => a.course_id),
      );
      const rows = db.certificates
        .filter(
          certificate =>
            granted.has(certificate.course_id) &&
            (!course || certificate.course_id === course) &&
            db.memberships.some(m => m.group_id === group.id && m.user_id === certificate.user_id),
        )
        .sort((a, b) => b.issued_at.localeCompare(a.issued_at))
        .flatMap((certificate): GroupCertificate[] => {
          const learner = findUser(certificate.user_id);
          if (!learner) return [];
          return [
            {
              ...toCertificate(certificate, learner, group.id),
              learner_id: learner.id,
              learner_email: learner.email,
            },
          ];
        });
      return paginate(request, rows);
    }),
  ),

  http.get(
    apiPath(endpoints.groupCertificateDownload(':groupId', ':certificateId')),
    withUser<{groupId: string; certificateId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'oversee');
      if (error) return error;
      const certificate = db.certificates.find(
        candidate =>
          candidate.id === params.certificateId &&
          db.memberships.some(m => m.group_id === group.id && m.user_id === candidate.user_id),
      );
      const learner = certificate && findUser(certificate.user_id);
      if (!certificate || !learner) return notFound();
      return HttpResponse.json(mockPdfLink(certificate, learner));
    }),
  ),
];
