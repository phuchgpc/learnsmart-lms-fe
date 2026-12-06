import {Text} from '@astryxdesign/core/Text';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {AuthPanel} from '../components/AuthPanel';
import {LoginForm} from '../components/LoginForm';
import {useAuth} from '../hooks/useAuth';

/** A1 — sign in. On success RequireGuest redirects by role (or to the first-sign-in step). */
export default function LoginPage() {
  const {login} = useAuth();
  return (
    <AuthPanel
      title={content.auth.login.heading}
      description={content.auth.login.description}
      footer={
        <Text type="supporting" color="secondary" justify="center">
          {content.auth.login.noAccount}
        </Text>
      }
    >
      <LoginForm onSubmit={login} forgotPasswordHref={paths.forgotPassword} />
    </AuthPanel>
  );
}
