import {HttpResponse, http} from 'msw';
import type {Certificate, DownloadLink} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import {db} from '../db';
import {renderCertificatePdf} from '../lib/certificatePdf';
import {effectiveTemplate} from '../lib/certificateTemplates';
import {apiError, apiPath, paginate, permissionDenied} from '../lib/http';
import {isLearner} from '../lib/learning';
import {withUser} from '../lib/session';

/** Phase 3 (proposed API, docs/phase3-api-de-xuat.md): the learner's certificates. */

const LINK_TTL_MS = 10 * 60_000;

export const certificateHandlers = [
  http.get(
    apiPath(endpoints.certificates),
    withUser(({request, user}) => {
      if (!isLearner(user)) return permissionDenied();
      const certificates = db.certificates
        .filter(certificate => certificate.user_id === user.id)
        .sort((a, b) => b.issued_at.localeCompare(a.issued_at))
        .map((certificate): Certificate => ({
          id: certificate.id,
          course_id: certificate.course_id,
          course_title: db.courses.find(c => c.id === certificate.course_id)?.title ?? '',
          issued_at: certificate.issued_at,
        }));
      return paginate(request, certificates);
    }),
  ),

  // Short-lived link to the PDF (the real backend: presigned R2 URL of the generated file).
  http.get(
    apiPath(endpoints.certificateDownload(':certificateId')),
    withUser<{certificateId: string}>(async ({params, user}) => {
      const certificate = db.certificates.find(
        candidate => candidate.id === params.certificateId && candidate.user_id === user.id,
      );
      if (!certificate) {
        return apiError(404, 'certificate_not_found', 'Không tìm thấy chứng chỉ.');
      }
      const course = db.courses.find(c => c.id === certificate.course_id);
      if (!course) {
        return apiError(404, 'certificate_not_found', 'Không tìm thấy chứng chỉ.');
      }
      // Drawn from the course's current template (proposed catalog API §7).
      const pdf = await renderCertificatePdf({
        template: await effectiveTemplate(course),
        learnerName: user.full_name,
        employeeCode: user.employee_code ?? null,
        issuedAt: certificate.issued_at,
      });
      const url = URL.createObjectURL(pdf);
      setTimeout(() => URL.revokeObjectURL(url), LINK_TTL_MS);
      const link: DownloadLink = {
        url,
        expires_at: new Date(Date.now() + LINK_TTL_MS).toISOString(),
      };
      return HttpResponse.json(link);
    }),
  ),
];
