import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';

/** Short facts under a hero title (white on the hero's dark overlay). */
export function HeroStats({items}: {items: readonly string[]}) {
  return (
    <HStack as="ul" gap={5} wrap="wrap">
      {items.map(item => (
        <HStack as="li" key={item}>
          <Text type="label" color="inherit" weight="semibold">
            {item}
          </Text>
        </HStack>
      ))}
    </HStack>
  );
}
