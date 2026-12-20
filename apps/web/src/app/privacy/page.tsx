// The Privacy Policy. Google's OAuth review compares it with the permissions the app asks
// for, so every statement here must match what the code really does. Edit both together.

import { LegalPage } from '@/src/components/landing/legal-page';
import { CONTACT_EMAIL } from '@/src/lib/site';

export const metadata = { title: 'Privacy Policy · Orbit' };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        Orbit is a personal AI workspace. You connect your own Gmail, Google Calendar and Slack, and Orbit
        summarizes what needs your attention and, when you ask and then confirm, acts for you. This policy
        explains what data Orbit uses, why, where it is kept, and how you control it.
      </p>

      <h2>The short version</h2>
      <ul>
        <li>Orbit reads your connected apps only to show you your own brief, digests and assistant answers.</li>
        <li>Nothing is sent, booked or posted for you until you click <strong>Confirm</strong>.</li>
        <li>We don&apos;t sell your data, show ads, or use your data to train AI models.</li>
        <li>You can disconnect any app, clear your chat, or ask us to delete your account at any time.</li>
      </ul>

      <h2>Your account</h2>
      <p>
        To create an account we store your email address and a password. Passwords are handled by our login
        provider, Supabase, which stores them in a hashed form that no one can read. A login cookie keeps you
        signed in on your browser.
      </p>

      <h2>Data from apps you connect</h2>
      <p>Orbit only accesses an app after you connect it and approve its permissions.</p>
      <ul>
        <li>
          <strong>Google account:</strong> your name and email address, to show which account is connected.
        </li>
        <li>
          <strong>Gmail:</strong> Orbit reads your recent emails to list your priorities and answer your
          questions. It sends an email only when you ask the assistant to and click Confirm.
        </li>
        <li>
          <strong>Google Calendar:</strong> Orbit reads your events to build your daily schedule. It creates or
          changes an event only when you ask the assistant to and click Confirm.
        </li>
        <li>
          <strong>Slack:</strong> Orbit reads your direct messages, group messages and the channels you belong
          to, searches messages and looks up names, to show who is waiting on you. It sends a message only when
          you click Send or Confirm.
        </li>
      </ul>

      <h2>What we store, and for how long</h2>
      <ul>
        <li>
          <strong>App connections:</strong> the access tokens that let Orbit reach your apps, stored{' '}
          <strong>encrypted</strong>. Deleted when you disconnect the app.
        </li>
        <li>
          <strong>Tasks</strong> you create. Kept until you delete them.
        </li>
        <li>
          <strong>Your assistant chat:</strong> your messages, the assistant&apos;s answers, and the email,
          calendar or Slack details the assistant looked up to answer you. Kept so the conversation survives a
          page reload, until you click <strong>New chat</strong>.
        </li>
        <li>
          <strong>Daily brief and Slack summary:</strong> kept only in server memory for up to 10 minutes, so
          pages load quickly. Not saved in our database.
        </li>
      </ul>
      <p>
        We do not keep copies of your mailbox, calendar or Slack workspace. Orbit fetches what it needs at the
        moment you use it.
      </p>

      <h2>How AI is used</h2>
      <p>
        To write your brief, summaries and assistant answers, Orbit sends the relevant content (for example,
        the text of recent emails or messages) to Google&apos;s Gemini API. The content is used only to produce
        your answer, and is not used to train AI models.
      </p>

      <h2>Who processes your data</h2>
      <p>We use these service providers to run Orbit. Each handles data only to provide its service to us:</p>
      <ul>
        <li><strong>Supabase:</strong> database and login.</li>
        <li><strong>Render:</strong> hosting for Orbit&apos;s server, in the United States.</li>
        <li><strong>Vercel:</strong> hosting for the website.</li>
        <li><strong>Google (Gemini API):</strong> the AI that writes summaries and answers.</li>
      </ul>
      <p>
        We do not sell or rent your data, share it with advertisers or data brokers, or use it for advertising.
        We disclose data only if the law requires it.
      </p>

      <h2>Google user data</h2>
      <p>
        Orbit&apos;s use and transfer of information received from Google APIs to any other app will adhere to
        the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements. Google user data is used only to provide the features you
        see in Orbit, is never used for advertising, and is never read by people, except with your permission,
        for security reasons, or to comply with the law.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>
          <strong>Disconnect an app:</strong> on the Integrations page. This deletes its saved tokens right away.
          You can also remove Orbit&apos;s access from your{' '}
          <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">
            Google account settings
          </a>{' '}
          or your Slack app settings.
        </li>
        <li>
          <strong>Clear your chat:</strong> click New chat on the AI Assistant page.
        </li>
        <li>
          <strong>Delete your account:</strong> email us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>{' '}
          and we will delete your account and everything stored with it within 30 days.
        </li>
      </ul>

      <h2>Security</h2>
      <p>
        Connections use HTTPS. App tokens are encrypted in our database, secrets are kept out of our code, and
        access to each user&apos;s data is limited to that user&apos;s own requests. No system is perfectly
        secure, but we work to protect your data and will tell you about a breach that affects you.
      </p>

      <h2>Children</h2>
      <p>Orbit is not meant for anyone under 16, and we don&apos;t knowingly collect their data.</p>

      <h2>Changes</h2>
      <p>
        If we change this policy, we will update the date at the top. If a change affects how we use data you
        already gave us, we will tell you in the app first.
      </p>

      <h2>Contact</h2>
      <p>
        Questions or requests: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
    </LegalPage>
  );
}
