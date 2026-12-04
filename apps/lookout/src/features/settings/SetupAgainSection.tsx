import { Button } from '../../components/ui';
import { SectionIntro } from './SectionIntro';
import { SettingsSection } from './SettingsSection';

/** Settings → Project → Setup: the first-run steps again, from checks to Slack. */
export function SetupAgainSection(props: { onOpen: () => void }) {
  return (
    <SettingsSection title="Setup">
      <SectionIntro lead="Walk through setup again: what done must pass, branches, your agent and Slack." />
      <div>
        <Button onClick={props.onOpen}>Open setup</Button>
      </div>
    </SettingsSection>
  );
}
