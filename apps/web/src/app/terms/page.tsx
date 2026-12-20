// The Terms of Service: the rules for using Orbit, in plain words.

import Link from 'next/link';
import { LegalPage } from '@/src/components/landing/legal-page';
import { CONTACT_EMAIL } from '@/src/lib/site';

export const metadata = { title: 'Terms of Service · Orbit' };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms apply when you use Orbit. By creating an account, you agree to them. Please also read our{' '}
        <Link href="/privacy">Privacy Policy</Link>, which explains how your data is handled.
      </p>

      <h2>What Orbit is</h2>
      <p>
        Orbit connects to apps you choose (such as Gmail, Google Calendar and Slack), summarizes what needs your
        attention, and can send emails, messages or calendar events for you when you ask and confirm.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You must be at least 16 years old to use Orbit.</li>
        <li>Keep your password safe. You are responsible for what happens in your account.</li>
        <li>Only connect accounts that you own or are allowed to use.</li>
      </ul>

      <h2>You stay in control of actions</h2>
      <p>
        Orbit shows you every email, message or event before it is sent or created, and does nothing until you
        click Confirm or Send. <strong>You are responsible for checking it first</strong>, including who it goes
        to and what it says.
      </p>

      <h2>AI can make mistakes</h2>
      <p>
        Summaries, priorities and suggested replies are written by AI. They can be incomplete or wrong, so
        don&apos;t rely on them alone for important, legal, medical or financial decisions. Check the original
        email or message when it matters.
      </p>

      <h2>Acceptable use</h2>
      <p>Don&apos;t use Orbit to:</p>
      <ul>
        <li>send spam, harassment, or anything illegal;</li>
        <li>access accounts or data you don&apos;t have permission to use;</li>
        <li>break, overload or try to get around Orbit&apos;s security or usage limits.</li>
      </ul>
      <p>We may suspend accounts that do.</p>

      <h2>Other services</h2>
      <p>
        When you connect Google or Slack, their own terms also apply to your use of them. Orbit isn&apos;t
        responsible for those services being available, or for changes they make.
      </p>

      <h2>Availability and changes</h2>
      <p>
        Orbit is provided &quot;as is&quot;. We work to keep it running and correct, but we can&apos;t promise it
        will always be available or error-free, and we may change or stop features. If we change these terms, we
        will update the date at the top and tell you in the app about important changes.
      </p>

      <h2>Limit of liability</h2>
      <p>
        As far as the law allows, Orbit is not liable for indirect or consequential losses, or for actions you
        confirmed, arising from your use of the service.
      </p>

      <h2>Ending your use</h2>
      <p>
        You can stop using Orbit at any time: disconnect your apps, and email us to delete your account. We may
        close accounts that break these terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
    </LegalPage>
  );
}
