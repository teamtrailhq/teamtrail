import { SECTION_SCOPE } from './sectionScope';
import { SettingRow } from './SettingRow';
import type { SettingsData, SettingsSectionId } from './types';
import { useBasicsNow } from './useBasicsNow';

/**
 * Settings → Basics: what most projects set once, one row each with what it is now and when a change applies. Edit
 * opens that setting on its own; the agent row opens setup at its step. Run setup again starts over.
 */
export function BasicsGroup(props: { data: SettingsData; open: (section: SettingsSectionId) => void }) {
  const { data, open } = props;
  const now = useBasicsNow(data);
  const tag = (id: SettingsSectionId) => SECTION_SCOPE[id]?.tag;
  return (
    <>
      <ul className="set-rows">
        <SettingRow
          title="Checks"
          now={now.checks}
          scope={tag('verification')}
          action="Edit"
          onOpen={() => open('verification')}
        />
        <SettingRow
          title="Your agent"
          now={now.agent}
          scope="Applies now"
          action={data.agentConnected ? 'Change' : 'Connect'}
          onOpen={() => data.onOpenSetup('agent')}
        />
        <SettingRow
          title="Where agents work"
          now={now.workspaces}
          scope={tag('workspaces')}
          action="Change"
          onOpen={() => open('workspaces')}
        />
        <SettingRow
          title="Slack"
          now={now.slack}
          scope={tag('slack')}
          action={now.slack === 'Connected' ? 'Change' : 'Connect'}
          onOpen={() => open('slack')}
        />
        {!now.managed && (
          <SettingRow
            title="Where trails are kept"
            now={now.tracker}
            scope={tag('tracker')}
            action="Change"
            onOpen={() => open('tracker')}
          />
        )}
      </ul>
      <p className="t-meta">
        Start over?{' '}
        <button type="button" className="d-more" onClick={() => data.onOpenSetup()}>
          Run setup again
        </button>
      </p>
    </>
  );
}
