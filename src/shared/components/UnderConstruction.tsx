import {Construction} from 'lucide-react';
import {content} from '@/content/vi';
import {StateMessage} from './StateMessage';

/** Placeholder body for pages whose detailed design has not been built yet. */
export function UnderConstruction() {
  const {underConstructionTitle, underConstructionDescription} = content.common.states;
  return (
    <StateMessage
      icon={Construction}
      title={underConstructionTitle}
      description={underConstructionDescription}
    />
  );
}
