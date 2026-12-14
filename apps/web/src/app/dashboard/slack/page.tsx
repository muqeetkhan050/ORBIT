import { AppPage } from '@/src/components/integrations/app-page';
import { SlackDigest } from '@/src/components/integrations/slack-digest';

export default function Page() {
  return (
    <AppPage id="slack">
      <SlackDigest />
    </AppPage>
  );
}
