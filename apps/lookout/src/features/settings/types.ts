import type { AnsweredQuestion, LookoutMode, MapDoc, MapMode, MapSnapshot, ModelMatching } from '@teamtrail/core';
import type { Prefs, TrackerChoice } from '../../lib';

/** The groups of the Settings page, in side-nav order. */
export type SettingsGroupId = 'basics' | 'advanced' | 'trail' | 'project' | 'alerts' | 'you' | 'projects';

/** One section inside a group; `?settings=<section>` opens its group scrolled to it. */
export type SettingsSectionId =
  | 'mode'
  | 'verification'
  | 'rules'
  | 'gates'
  | 'models'
  | 'trail-guides'
  | 'setup'
  | 'approvals'
  | 'readiness'
  | 'tracker'
  | 'workspaces'
  | 'check-variables'
  | 'proof'
  | 'remote-agents'
  | 'policy'
  | 'guides'
  | 'labels'
  | 'attention'
  | 'slack'
  | 'trip-report'
  | 'hands'
  | 'appearance'
  | 'transcript'
  | 'agent'
  | 'devices'
  | 'projects';

/** Where a section's setting lives: committed with the repo, in this machine's config, or in this browser. */
export type SettingsStorage = 'repo' | 'machine' | 'browser';

export interface SettingsGroup {
  id: SettingsGroupId;
  label: string;
  /** The short intro line under the group heading. */
  intro: string;
  /** Shorter still: the group's line in the phone's list of groups. */
  blurb: string;
  /** Each section, with what it decides (its card's headline). */
  sections: { id: SettingsSectionId; title: string; decides: string }[];
}

/**
 * Settings while open, as the URL says it: the group shown (none yet on a phone, which lists the groups first)
 * and the section a deep link asked for.
 */
export interface SettingsRoute {
  group?: SettingsGroupId;
  section?: SettingsSectionId;
  /** The section is shown on its own, opened from Basics or Advanced, with a way back there. */
  from?: 'basics' | 'advanced';
}

/** What the sections need from the app: preferences, the tracker, the trail on screen and its actions. */
export interface SettingsData {
  prefs: Prefs;
  update: (p: Partial<Prefs>) => void;
  activeTracker: TrackerChoice;
  location: string;
  map?: MapDoc;
  onMapMode: (m: MapMode) => void;
  /** Every trail and the answered questions, for the delivery hints next to model tiers. */
  snaps: MapSnapshot[];
  answered: AnsweredQuestion[];
  onModelMatching: (value: ModelMatching) => void;
  /** This person's Hands-off or Hands-on, and switching it. */
  lookoutMode: { mode: LookoutMode; setMode: (mode: LookoutMode) => void };
  /** Opens the setup wizard at a step (its first by default), leaving Settings. */
  onOpenSetup: (step?: 'checks' | 'agent' | 'trail') => void;
  /** An agent is working with this Lookout now. */
  agentConnected: boolean;
  /** Opens a ticket on the map, leaving Settings. */
  onOpenTicket: (mapId: string, ticketId: string) => void;
}
