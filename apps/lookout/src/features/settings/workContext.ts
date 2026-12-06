import type { MapSnapshot } from '@teamtrail/core';
import { createContext } from 'react';

/** What Settings knows of the work under way: every trail, the one on screen, and how to open a ticket. */
export const WorkContext = createContext<{
  snaps: MapSnapshot[];
  mapId?: string;
  onOpenTicket?: (mapId: string, ticketId: string) => void;
}>({ snaps: [] });
