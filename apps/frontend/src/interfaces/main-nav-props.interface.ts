export interface MainNavProps {
  /** Tells the two navigations apart, so that the marker moves inside one of them. */
  id: 'rail' | 'drawer';
  login: string;
  /** The path of the open part of the app. */
  section: string;
  onSignedOut: () => void;
  onNavigate?: () => void;
}
