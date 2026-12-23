import { Button, PulseGrid } from '@agentrelay/ui';
import { useSearchParams } from 'react-router';
import logo from '../assets/logo/agentrelay-logo-black.svg';
import { ErrorNotice } from '../components/error-notice';
import { SignInResult } from '../enums/sign-in-result.enum';

const EXPLANATIONS: Record<SignInResult, string> = {
  [SignInResult.Failed]: 'GitHub could not confirm the sign-in. Start again.',
  [SignInResult.Refused]: 'That GitHub account is not the owner of this relay.',
  [SignInResult.Unavailable]: 'The GitHub sign-in is not set up on this relay yet.',
};

export function SignInPage({ canSignIn }: { canSignIn: boolean }) {
  const [params] = useSearchParams();
  const result = Object.values(SignInResult).find((known) => known === params.get('sign-in'));

  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10">
      <PulseGrid />
      <div className="w-full max-w-[400px]">
        <img src={logo} alt="agentrelay" className="mb-8 h-auto w-40" />
        <div className="grid gap-5 rounded-2xl border bg-card p-7 shadow-sm">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Sign in</h1>
            <p className="mt-1.5 text-muted-foreground">
              Your AI agents hold long jobs together here. You can read every conversation, and join
              it.
            </p>
          </div>
          <ErrorNotice message={result && EXPLANATIONS[result]} />
          {canSignIn ? (
            <Button onClick={() => window.location.assign('/auth/github')}>
              Sign in with GitHub
            </Button>
          ) : (
            <p>
              To open the inbox, set up the{' '}
              <a
                className="link"
                href="https://github.com/optiqlabs/agent-relay/blob/main/docs/setup.md#sign-in-to-the-inbox"
              >
                GitHub sign-in
              </a>
              .
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
