import {useId} from 'react';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import {ErrorState, LoadingState, Page, SectionHeader} from '@/shared/components';
import {useSupportContacts} from '../api/queries';
import {ContactList} from '../components/ContactList';
import {FaqList} from '../components/FaqList';

/** Certificates are mock-only for now: their question waits for the API. */
const FAQ = content.support.faq.items.filter(
  item => features.certificates || item.id !== 'certificates',
);

/** Support: frequently asked questions, then the learner's group admins to write to. */
export default function SupportPage() {
  const copy = content.support;
  const faqId = useId();
  const contactsId = useId();
  const contacts = useSupportContacts({isEnabled: features.supportContacts});

  return (
    <Page width="readable" gap={10} title={copy.pageTitle}>
      <VStack as="section" gap={4} aria-labelledby={faqId}>
        <SectionHeader id={faqId} title={copy.faq.title} />
        <FaqList items={FAQ} />
      </VStack>

      <VStack as="section" gap={4} aria-labelledby={contactsId}>
        <SectionHeader
          id={contactsId}
          title={copy.contacts.title}
          description={copy.contacts.description}
        />
        {!features.supportContacts ? (
          <Text color="secondary">{copy.contacts.fallback}</Text>
        ) : contacts.isPending ? (
          <LoadingState />
        ) : contacts.error ? (
          <ErrorState error={contacts.error} onRetry={() => void contacts.refetch()} />
        ) : contacts.data.results.length === 0 ? (
          <Text color="secondary">{copy.contacts.empty}</Text>
        ) : (
          <ContactList contacts={contacts.data.results} />
        )}
      </VStack>
    </Page>
  );
}
