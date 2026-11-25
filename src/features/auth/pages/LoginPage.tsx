import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {LoginForm} from '../components/LoginForm';
import {useAuth} from '../hooks/useAuth';

/**
 * Sign-in. After success, RequireGuest redirects by role (learner → dashboard, staff → admin).
 * TODO(design): restyle from the login design image.
 */
export default function LoginPage() {
  const {login} = useAuth();
  const copy = content.auth.login;

  return (
    <Card>
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={1}>{copy.heading}</Heading>
          <Text color="secondary">{copy.description}</Text>
        </VStack>
        <LoginForm onSubmit={login} />
        <Text type="supporting" color="secondary">
          {copy.noSelfSignUp}
        </Text>
      </VStack>
    </Card>
  );
}
