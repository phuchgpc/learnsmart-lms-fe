import {Button} from '@astryxdesign/core/Button';
import {Award} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {ErrorState, LoadingState, Page, StateMessage} from '@/shared/components';
import {useNotify} from '@/shared/hooks/useNotify';
import {useCertificates, useDownloadCertificate} from '../api/queries';
import {CertificateList} from '../components/CertificateList';
import type {Certificate} from '../model/types';

/** B5 — the learner's certificates (phase 3), one per completed course. */
export default function CertificatesPage() {
  const copy = content.learner.certificates;
  const {data, isPending, error, refetch} = useCertificates();
  const download = useDownloadCertificate();
  const notify = useNotify();

  const onDownload = (certificate: Certificate) =>
    download.mutate(
      {certificateId: certificate.id, filename: copy.filename(certificate.course_title)},
      {onError: notify.error},
    );

  return (
    <Page width="wide" title={copy.pageTitle} description={copy.description}>
      {isPending ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.results.length === 0 ? (
        <StateMessage
          icon={Award}
          title={copy.empty.title}
          description={copy.empty.description}
          actions={
            <Button variant="primary" label={content.learner.nav.dashboard} href={paths.home} />
          }
        />
      ) : (
        <CertificateList
          certificates={data.results}
          onDownload={onDownload}
          pendingId={download.isPending ? download.variables?.certificateId : undefined}
        />
      )}
    </Page>
  );
}
