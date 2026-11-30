import type {DownloadLink} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {
  CertificateTemplate,
  CertificateTemplateSummary,
  TemplateInput,
  TemplateListParams,
} from '../model/types';

/** Certificate templates (proposed catalog API §7). Master admins only (403 otherwise). */
export const certificateTemplatesApi = {
  /** Every course with its template kind, sorted by course title. */
  list({search, template, ...page}: TemplateListParams = {}) {
    return apiRequest<Paginated<CertificateTemplateSummary>>(
      endpoints.catalogCertificateTemplates,
      {query: {search, template, ...toPageQuery(page)}},
    );
  },

  /** The template in use: the course's own, or the default one (`is_default`). */
  get(courseId: string) {
    return apiRequest<CertificateTemplate>(endpoints.catalogCertificateTemplate(courseId));
  },

  /** Background (multipart `background`, optional once uploaded) and fields (JSON in `fields`). */
  save(courseId: string, {background, fields}: TemplateInput) {
    const body = new FormData();
    if (background) body.append('background', background);
    body.append('fields', JSON.stringify(fields));
    return apiRequest<CertificateTemplate>(endpoints.catalogCertificateTemplate(courseId), {
      method: 'PUT',
      body,
    });
  },

  /** Back to the default template. */
  reset(courseId: string) {
    return apiRequest<void>(endpoints.catalogCertificateTemplate(courseId), {method: 'DELETE'});
  },

  /** PDF of the saved template with a sample name and today's date. */
  preview(courseId: string) {
    return apiRequest<DownloadLink>(endpoints.catalogCertificateTemplatePreview(courseId), {
      method: 'POST',
    });
  },
};
