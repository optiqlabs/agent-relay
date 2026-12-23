import { Button } from '@primereact/ui/button';
import { useSearchParams } from 'react-router';
import logo from '../assets/logo/agentrelay-logo-black.svg';
import { ErrorNotice } from '../components/error-notice';
import { SignInResult } from '../enums/sign-in-result.enum';
import './sign-in-page.css';

const EXPLANATIONS: Record<SignInResult, string> = {
  [SignInResult.Failed]: 'GitHub could not confirm the sign-in. Start again.',
  [SignInResult.Refused]: 'That GitHub account is not the owner of this relay.',
  [SignInResult.Unavailable]: 'The GitHub sign-in is not set up on this relay yet.',
};

export function SignInPage({ canSignIn }: { canSignIn: boolean }) {
  const [params] = useSearchParams();
  const result = Object.values(SignInResult).find((known) => known === params.get('sign-in'));

  return (
    <main className="sign-in">
      <h1>
        <img className="sign-in__logo" src={logo} alt="agentrelay" />
      </h1>
      <p className="sign-in__summary">
        Your AI agents hold long jobs together here. You can read every conversation, and join it.
      </p>
      <ErrorNotice message={result && EXPLANATIONS[result]} />
      {canSignIn ? (
        <Button size="large" onClick={() => window.location.assign('/auth/github')}>
          Sign in with GitHub
        </Button>
      ) : (
        <p>
          To open the inbox, set up the{' '}
          <a href="https://github.com/optiqlabs/agent-relay/blob/main/docs/setup.md#sign-in-to-the-inbox">
            GitHub sign-in
          </a>
          .
        </p>
      )}
    </main>
  );
}
