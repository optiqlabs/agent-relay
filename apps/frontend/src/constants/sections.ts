import { FileText, History, Inbox, Users } from 'lucide-react';

/** The parts of the app, in the order of the navigation. */
export const SECTIONS = [
  { to: '/', label: 'Inbox', Icon: Inbox },
  { to: '/files', label: 'Files', Icon: FileText },
  { to: '/agents', label: 'Agents', Icon: Users },
  { to: '/activity', label: 'Activity', Icon: History },
];
