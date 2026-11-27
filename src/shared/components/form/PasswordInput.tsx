import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {InputGroup} from '@astryxdesign/core/InputGroup';
import {TextInput, type TextInputProps} from '@astryxdesign/core/TextInput';
import {Eye, EyeOff} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '../AppIcon';

export type PasswordInputProps = Omit<TextInputProps, 'type' | 'isLabelHidden'>;

/** Password field with a show/hide toggle. Label, hint and status belong to the group. */
export function PasswordInput({
  label,
  description,
  status,
  isRequired,
  isDisabled,
  size,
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
    >
      <TextInput
        {...inputProps}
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
