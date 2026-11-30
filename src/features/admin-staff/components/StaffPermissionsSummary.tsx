import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import {STAFF_MODULE_CONFIG} from '../config/staffModules';
import {STAFF_MODULES, type StaffMember} from '../model/types';

const copy = content.staff;

/** One line per granted module: icon, module name, the groups or courses it covers. */
export function StaffPermissionsSummary({member}: {member: StaffMember}) {
  const lines = STAFF_MODULES.map(module => ({
    module,
    ...STAFF_MODULE_CONFIG[module],
    names: STAFF_MODULE_CONFIG[module].scopeNames(member),
  })).filter(line => line.names.length > 0);

  if (lines.length === 0) return <Text color="secondary">{copy.noPermission}</Text>;

  return (
    <VStack as="ul" gap={1}>
      {lines.map(line => (
        <HStack as="li" key={line.module} gap={2} vAlign="start">
          <AppIcon icon={line.icon} size="sm" color="secondary" />
          <Text>
            <Text as="span" weight="medium">
              {line.label}
            </Text>
            <Text as="span" color="secondary">
              {copy.scopeSuffix(line.names)}
            </Text>
          </Text>
        </HStack>
      ))}
    </VStack>
  );
}
