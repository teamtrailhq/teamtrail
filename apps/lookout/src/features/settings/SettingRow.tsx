import { Button } from '../../components/ui';

/** One setting on Basics or Advanced: its name, what it is now, when a change applies, and the button that opens it. */
export function SettingRow(props: { title: string; now?: string; scope?: string; action: string; onOpen: () => void }) {
  return (
    <li className="set-row">
      <span className="set-row-text">
        <span className="t-row-title">{props.title}</span>
        {props.now && <span className="t-meta">{props.now}</span>}
      </span>
      {props.scope && <span className="set-scope">{props.scope}</span>}
      <Button onClick={props.onOpen}>{props.action}</Button>
    </li>
  );
}
