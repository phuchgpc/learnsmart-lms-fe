import {Badge} from '@astryxdesign/core/Badge';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';

export interface HeroStat {
  /** The figure — bold: "2/6", "5". */
  value: string;
  /** Its unit — regular: "khoá hoàn thành". */
  label: string;
}

/**
 * Short facts under a hero title, each in its own white badge so they stand apart from the
 * title and description (black on white, ≥ 7:1, over the hero's dark overlay).
 */
export function HeroStats({items}: {items: readonly HeroStat[]}) {
  return (
    <HStack as="ul" gap={2} wrap="wrap">
      {items.map(({value, label}) => (
        <HStack as="li" key={label}>
          <Badge
            className="px-3 py-2 text-white bg-white/20"
            label={
              <>
                <Text type="label" color="inherit" weight="bold">
                  {value}
                </Text>{' '}
                <Text type="label" color="inherit" weight="normal">
                  {label}
                </Text>
              </>
            }
          />
        </HStack>
      ))}
    </HStack>
  );
}
