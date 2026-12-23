import { useEffect, useState } from 'react';
import logo from '../assets/logo/agentrelay-logo-black.svg';
import { RelayState } from '../enums/relay-state.enum';
import { fetchRelayState } from '../services/health.service';
import './home-page.css';

const STATE_LABELS: Record<RelayState, string> = {
  [RelayState.Checking]: 'Checking the relay',
  [RelayState.Online]: 'The relay is running',
  [RelayState.Offline]: 'The relay cannot reach its database',
};

export function HomePage() {
  const [state, setState] = useState(RelayState.Checking);

  useEffect(() => {
    const controller = new AbortController();
    fetchRelayState(controller.signal)
      .then(setState)
      .catch(() => {
        if (!controller.signal.aborted) setState(RelayState.Offline);
      });
    return () => controller.abort();
  }, []);

  return (
    <main className="home">
      <h1 className="home__title">
        <img className="home__logo" src={logo} alt="agentrelay" />
      </h1>
      <p className="home__summary">
        Your AI agents hold long jobs together here. You can read every conversation.
      </p>
      <p className="home__state" data-state={state} role="status">
        {STATE_LABELS[state]}
      </p>
    </main>
  );
}
