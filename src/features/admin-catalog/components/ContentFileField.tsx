import {FileInput} from '@astryxdesign/core/FileInput';
import {content} from '@/content/vi';
import {ProgressMeter} from '@/shared/components';
import {acceptFor} from '../config/lessonKinds';
import type {ContentUpload} from '../hooks/useContentUpload';
import type {UploadKind} from '../model/types';

const copy = content.catalog.lesson;

export interface ContentFileFieldProps {
  kind: UploadKind;
  upload: ContentUpload;
  label: string;
  description: string;
  isDisabled?: boolean;
}

/** Drop zone for a video / SCORM file, then the upload's progress. */
export function ContentFileField({
  kind,
  upload,
  label,
  description,
  isDisabled,
}: ContentFileFieldProps) {
  return (
    <>
      <FileInput
        label={label}
        description={description}
        mode="dropzone"
        accept={acceptFor(kind)}
        value={upload.file}
        onChange={upload.choose}
        isDisabled={isDisabled}
        status={upload.error ? {type: 'error', message: upload.error} : undefined}
      />
      {upload.percent !== null && (
        <ProgressMeter
          label={copy.progressLabel}
          value={upload.percent}
          formatValue={value => copy.uploading(value)}
        />
      )}
    </>
  );
}
