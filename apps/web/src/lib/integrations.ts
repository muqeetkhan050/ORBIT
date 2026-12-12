// The single list of apps Orbit can connect to.
//
// The sidebar, the Integrations page and each app's own page all read from here,
// so adding an app (or connecting a new backend) means editing ONE list.

import {
  CalendarDays,
  FileText,
  GitBranch,
  Mail,
  MailOpen,
  MessageSquare,
  SquareKanban,
  type LucideIcon,
} from 'lucide-react';
import { apiFetch } from '@/src/lib/api';

export type Integration = {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  color: string; // icon tile colour, e.g. bg-violet-300
  // Backend routes (has /status and /connect). Missing = no backend yet ("coming soon").
  apiPath?: string;
  // Own page in the sidebar's "Apps" section. Gmail/Calendar don't need one:
  // they already have the Inbox and Calendar pages.
  href?: string;
  // What the app's page will show once it's connected (shown as a preview list).
  features?: string[];
};

export const INTEGRATIONS: Integration[] = [
  {
    id: 'calendar',
    name: 'Google Calendar',
    description: 'Your meetings on the Today page, and booking events from chat.',
    icon: CalendarDays,
    color: 'bg-rose-300',
    apiPath: '/api/v1/integrations/google',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Email priorities, meeting prep, and sending emails from chat.',
    icon: Mail,
    color: 'bg-sky-300',
    apiPath: '/api/v1/integrations/gmail',
  },
  {
    id: 'slack',
    name: 'Slack',
    description: 'Messages and mentions that need your reply.',
    icon: MessageSquare,
    color: 'bg-violet-300',
    apiPath: '/api/v1/integrations/slack',
    href: '/dashboard/slack',
    features: [
      'A summary of your DMs and mentions',
      'Messages that are waiting for your reply',
      'Reminders and deadlines people mentioned',
      'Send messages as you from the assistant, after you confirm',
    ],
  },
  {
    id: 'notion',
    name: 'Notion',
    description: 'Your notes and docs, used as context for prep and answers.',
    icon: FileText,
    color: 'bg-lime-300',
    href: '/dashboard/notion',
    features: [
      'Recently edited pages',
      'Docs linked to your meetings, used in meeting prep',
      'Ask the assistant questions about your notes',
    ],
  },
  {
    id: 'outlook',
    name: 'Microsoft Outlook',
    description: 'Work email and calendar for Microsoft 365 accounts.',
    icon: MailOpen,
    color: 'bg-blue-300',
    href: '/dashboard/outlook',
    features: [
      'Your Outlook inbox, with the emails that need action first',
      'Your Outlook calendar on the Today page',
      'Send emails and book meetings from the assistant',
    ],
  },
  {
    id: 'jira',
    name: 'Jira',
    description: "Tickets assigned to you, what's overdue, and what's blocked.",
    icon: SquareKanban,
    color: 'bg-indigo-300',
    href: '/dashboard/jira',
    features: [
      'Tickets assigned to you, sorted by due date',
      'Overdue and blocked tickets',
      'Update a ticket status or add a comment from the assistant',
    ],
  },
  {
    id: 'github',
    name: 'GitHub',
    description: 'Pull requests waiting for your review, failing checks, and your issues.',
    icon: GitBranch,
    color: 'bg-orange-300',
    href: '/dashboard/github',
    features: [
      'Pull requests waiting for your review',
      'Your pull requests with failing checks',
      'Issues assigned to you',
    ],
  },
];

export function findIntegration(id: string): Integration {
  const item = INTEGRATIONS.find((i) => i.id === id);
  if (!item) throw new Error(`Unknown integration: ${id}`);
  return item;
}

export type IntegrationStatus = { connected: boolean; workspace?: string | null };

// Asks the backend whether this app is connected. Apps without a backend are "not connected".
export async function fetchIntegrationStatus(item: Integration): Promise<IntegrationStatus> {
  if (!item.apiPath) return { connected: false };
  const res = await apiFetch(`${item.apiPath}/status`);
  const data = await res.json();
  return { connected: Boolean(data.connected), workspace: data.workspace ?? null };
}

// Gets the provider's login URL from the backend (it includes the signed state),
// then sends the browser there. Throws if the app has no backend yet.
export async function startConnect(item: Integration): Promise<void> {
  if (!item.apiPath) throw new Error(`${item.name} isn't available yet. It's coming soon.`);
  const res = await apiFetch(`${item.apiPath}/connect`);
  const data = await res.json();
  window.location.href = data.url;
}

// Really disconnects: the backend deletes the saved token, so Orbit stops reading this app.
export async function disconnect(item: Integration): Promise<void> {
  if (!item.apiPath) return;
  const res = await apiFetch(`${item.apiPath}/disconnect`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`Couldn't disconnect ${item.name}. Try again.`);
}
