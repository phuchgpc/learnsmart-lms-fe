import {useState, type ReactNode} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {useToast} from '@astryxdesign/core/Toast';
import {useQuery} from '@tanstack/react-query';
import {Clock, Link2Off, WifiOff} from 'lucide-react';
import {useNavigate} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {hasErrorCode, isApiError} from '@/lib/api/errors';
import {LoadingState} from '@/shared/components/LoadingState';
import {useEmailLink} from '../hooks/useEmailLink';
import type {EmailLink} from '../model/types';
import {AuthPanel} from './AuthPanel';
import {BackToLoginLink} from './BackToLoginLink';
import {NewPasswordForm} from './NewPasswordForm';

export interface EmailLinkPasswordFlowProps {
  /** Distinguishes the validation query of each flow. */
  flow: 'reset-password' | 'invitation';
  validate: (link: EmailLink) => Promise<void>;
  submit: (link: EmailLink, newPassword: string) => Promise<void>;
  /** Error code for a bad / used / expired link. */
  invalidLinkCode: string;
  copy: {
    heading: string;
    description?: string;
    submit: string;
    success: string;
    invalidLink: {heading: string; description: string};
  };
  /** Action on the invalid-link screen (e.g. request a new link). */
  invalidLinkAction?: ReactNode;
}

/**
 * Emailed-link password page (integration doc §3.4, §5): checks the link once on open,
 * then shows the form; success returns to sign-in (no automatic sign-in).
 */
export function EmailLinkPasswordFlow({
  flow,
  validate,
  submit,
  invalidLinkCode,
  copy,
  invalidLinkAction,
}: EmailLinkPasswordFlowProps) {
  const link = useEmailLink();
  const navigate = useNavigate();
  const showToast = useToast();
  const [isRejectedOnSubmit, setIsRejectedOnSubmit] = useState(false);

  // Validation shares a 5 / 30 min throttle: run exactly once per link — never on
  // re-render, focus or StrictMode's double mount.
  const validation = useQuery({
    queryKey: ['auth', flow, 'validate', link?.uid, link?.token],
    queryFn: async () => {
      await validate(link as EmailLink);
      return true;
    },
    enabled: link !== null,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const isInvalid =
    !link ||
    isRejectedOnSubmit ||
    hasErrorCode(validation.error, invalidLinkCode, 'validation_error');

  if (isInvalid) {
    return (
      <AuthPanel
        icon={Link2Off}
        title={copy.invalidLink.heading}
        description={copy.invalidLink.description}
        footer={<BackToLoginLink />}
      >
        {invalidLinkAction}
      </AuthPanel>
    );
  }

  if (validation.isPending) return <LoadingState label={content.auth.linkCheck.checking} />;

  if (validation.isError) {
    const error = validation.error;
    const isThrottled = isApiError(error) && error.status === 429;
    return (
      <AuthPanel
        icon={isThrottled ? Clock : WifiOff}
        title={
          isThrottled
            ? content.auth.linkCheck.throttledHeading
            : content.auth.linkCheck.failedHeading
        }
        description={isApiError(error) ? error.message : content.errors.network.description}
        footer={<BackToLoginLink />}
      >
        {!isThrottled && (
          <Button
            variant="primary"
            size="lg"
            width="100%"
            className="h-14 rounded-full font-bold"
            label={content.common.actions.retry}
            clickAction={async () => {
              await validation.refetch();
            }}
          />
        )}
      </AuthPanel>
    );
  }

  const handleSubmit = async ({newPassword}: {newPassword: string}) => {
    try {
      await submit(link, newPassword);
    } catch (error) {
      // The link can expire between opening the page and submitting.
      if (hasErrorCode(error, invalidLinkCode)) {
        setIsRejectedOnSubmit(true);
        return;
      }
      throw error;
    }
    showToast({body: copy.success, uniqueID: `${flow}-done`});
    navigate(paths.login, {replace: true});
  };

  return (
    <AuthPanel title={copy.heading} description={copy.description} footer={<BackToLoginLink />}>
      <NewPasswordForm submitLabel={copy.submit} onSubmit={handleSubmit} />
    </AuthPanel>
  );
}
