import { useEffect, useState } from 'react';
import { useCheckSuggestions } from '../settings/useCheckSuggestions';
import { useVerificationConfig } from '../settings/useVerificationConfig';
import { type CheckChoice, checkChoices, ownChoice } from './checkChoices';

/**
 * Setup's checks as the person ticks them: built once from the saved checks and what reading the repo suggests,
 * then theirs to change. `changed` says whether saving would write anything: always with no checks file yet (the
 * ticked suggestions are the file to write) or one waiting for approval here.
 */
export function useCheckChoices() {
  const { view } = useVerificationConfig();
  const suggestions = useCheckSuggestions();
  const [choices, setChoices] = useState<CheckChoice[]>();
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (view === undefined || touched) return;
    setChoices(checkChoices(view?.config, suggestions));
  }, [view, suggestions, touched]);
  const change = (next: CheckChoice[]) => {
    setTouched(true);
    setChoices(next);
  };
  const all = choices ?? [];
  return {
    loading: view === undefined,
    base: view?.approval?.base ?? 'none',
    waiting: !!view?.approval?.waiting,
    choices: all,
    changed: touched || ((!!view?.approval?.waiting || view?.exists === false) && all.some((c) => c.on)),
    toggle: (key: string) => change(all.map((c) => (c.key === key ? { ...c, on: !c.on } : c))),
    addOwn: (command: string, folder: string) =>
      change([
        ...all,
        ownChoice(
          command,
          folder,
          all.map((c) => c.name),
        ),
      ]),
  };
}
