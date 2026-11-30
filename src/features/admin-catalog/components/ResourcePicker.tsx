import type {SearchSource} from '@astryxdesign/core/Typeahead';
import {Typeahead} from '@astryxdesign/core/Typeahead';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import {RESOURCE_KIND_STYLES, resourceSummary} from '../config/resources';
import {toResourceOption, type ResourceOption} from '../hooks/useResourceSearch';
import type {CatalogResource, UploadKind} from '../model/types';

const copy = content.catalog.lesson;

export interface ResourcePickerProps {
  kind: UploadKind;
  searchSource: SearchSource<ResourceOption>;
  value: CatalogResource | null;
  onChange: (resource: CatalogResource | null) => void;
  error?: string | null;
  isDisabled?: boolean;
}

/** Pick a ready video / SCORM package from the library, searching by file name. */
export function ResourcePicker({
  kind,
  searchSource,
  value,
  onChange,
  error,
  isDisabled,
}: ResourcePickerProps) {
  return (
    <Typeahead
      label={copy.pick[kind]}
      description={copy.pickHint}
      placeholder={copy.pickPlaceholder}
      startIcon={<AppIcon icon={RESOURCE_KIND_STYLES[kind].icon} />}
      searchSource={searchSource}
      value={value ? toResourceOption(value) : null}
      onChange={option => onChange(option?.auxiliaryData ?? null)}
      hasEntriesOnFocus
      emptySearchText={copy.pickEmpty}
      isDisabled={isDisabled}
      status={error ? {type: 'error', message: error} : undefined}
      renderItem={option =>
        option.auxiliaryData ? (
          <VStack gap={0.5}>
            <Text weight="medium">{option.label}</Text>
            <Text type="supporting" color="secondary">
              {content.catalog.meta(
                resourceSummary(option.auxiliaryData),
                option.auxiliaryData.uploaded_by.full_name,
              )}
            </Text>
          </VStack>
        ) : (
          option.label
        )
      }
    />
  );
}
