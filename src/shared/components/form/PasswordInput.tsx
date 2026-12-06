import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {InputGroup} from '@astryxdesign/core/InputGroup';
import {TextInput, type TextInputProps} from '@astryxdesign/core/TextInput';
import {Eye, EyeOff} from 'lucide-react';
import {content} from '@/content/vi';
import {cn} from '@/lib/cn';
import {AppIcon} from '../AppIcon';
import {UNDERLINE_BARE, UNDERLINE_GROUP, UNDERLINE_GROUP_ERROR} from './underline';

export interface PasswordInputProps extends Omit<TextInputProps, 'type' | 'isLabelHidden'> {
  /** Auth-screen look: a single line under the input and the eye button, no box. */
  isUnderlined?: boolean;
}

/** Password field with a show/hide toggle. Label, hint and status belong to the group. */
export function PasswordInput({
  label,
  description,
  status,
  isRequired,
  isDisabled,
  size,
  isUnderlined = false,
  controlClassName,
  ...inputProps
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);
  const {showPassword, hidePassword} = content.common.actions;

  return (
    <InputGroup
      label={label}
      description={description}
      status={status}
      isRequired={isRequired}
      isDisabled={isDisabled}
      size={size}
      className={
        isUnderlined
          ? status?.type === 'error'
            ? UNDERLINE_GROUP_ERROR
            : UNDERLINE_GROUP
          : undefined
      }
    >
      <TextInput
        {...inputProps}
        controlClassName={cn(controlClassName, isUnderlined && UNDERLINE_BARE)}
        label={label}
        isLabelHidden
        type={isVisible ? 'text' : 'password'}
        autoCapitalize="none"
        hasAutoCorrect={false}
        hasSpellCheck={false}
      />
      <Button
        isIconOnly
        variant="ghost"
        label={isVisible ? hidePassword : showPassword}
        icon={<AppIcon icon={isVisible ? EyeOff : Eye} />}
        onClick={() => setIsVisible(value => !value)}
      />
    </InputGroup>
  );
}
