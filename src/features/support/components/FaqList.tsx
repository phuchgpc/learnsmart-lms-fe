import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {Text} from '@astryxdesign/core/Text';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FaqListProps {
  items: readonly FaqItem[];
}

/**
 * Questions and answers, one open at a time (Astryx "Collapsible - FAQ" block): questions in
 * body semibold, answers in secondary body, so no row reads as a heading.
 */
export function FaqList({items}: FaqListProps) {
  return (
    <CollapsibleGroup type="single" hasDividers>
      {items.map(item => (
        <Collapsible
          key={item.id}
          value={item.id}
          trigger={
            <Text type="body" weight="semibold">
              {item.question}
            </Text>
          }
        >
          <Text type="body" color="secondary" textWrap="pretty">
            {item.answer}
          </Text>
        </Collapsible>
      ))}
    </CollapsibleGroup>
  );
}
