import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Item} from '@astryxdesign/core/Item';
import {List} from '@astryxdesign/core/List';
import {Award, Download} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {formatDate} from '@/lib/format/date';
import {AppIcon, IconTile} from '@/shared/components';
import type {Certificate} from '../model/types';

export interface CertificateListProps {
  certificates: Certificate[];
  onDownload: (certificate: Certificate) => void;
  /** The certificate whose download link is being fetched. */
  pendingId?: string;
}

/** The learner's certificates: course, issue date, open the course, download the PDF. */
export function CertificateList({certificates, onDownload, pendingId}: CertificateListProps) {
  const copy = content.learner.certificates;
  return (
    <List hasDividers aria-label={copy.listLabel}>
      {certificates.map(certificate => (
        <Item
          key={certificate.id}
          as="li"
          startContent={<IconTile icon={Award} size="lg" />}
          label={certificate.course_title}
          description={
            certificate.status === 'pending'
              ? copy.pendingHint
              : copy.completedOn(formatDate(certificate.completed_on))
          }
          endContent={
            <HStack gap={2} wrap="wrap" hAlign="end" vAlign="center">
              {certificate.status !== 'ready' && (
                <Badge
                  variant={certificate.status === 'failed' ? 'error' : 'neutral'}
                  label={copy.status[certificate.status]}
                />
              )}
              <Button
                variant="ghost"
                label={copy.openCourse}
                href={paths.course(certificate.course_id)}
              />
              <Button
                variant="secondary"
                label={copy.download}
                aria-label={copy.downloadFor(certificate.course_title)}
                icon={<AppIcon icon={Download} />}
                isDisabled={certificate.status !== 'ready'}
                isLoading={pendingId === certificate.id}
                onClick={() => onDownload(certificate)}
              />
            </HStack>
          }
        />
      ))}
    </List>
  );
}
