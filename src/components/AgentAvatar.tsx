import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CalendarDays, Check, Clock3 } from 'lucide-react-native';
import type { TabKey } from './TabBar';
import { colors } from '../theme';
import { Orb } from './Orb';

export type AgentKey = 'luma' | 'planner' | 'runner' | 'scheduler';

export type Agent = {
  key: AgentKey;
  name: string;
  role: string;
  color: string;
  tab: TabKey;
};

export const AGENTS: Agent[] = [
  {
    key: 'luma',
    name: 'Luma',
    role: 'General assistant',
    color: colors.white,
    tab: 'assistant',
  },
  {
    key: 'planner',
    name: 'Planner',
    role: 'Shapes your day',
    color: colors.blue,
    tab: 'today',
  },
  {
    key: 'runner',
    name: 'Runner',
    role: 'Tasks & follow-through',
    color: colors.peach,
    tab: 'tasks',
  },
  {
    key: 'scheduler',
    name: 'Scheduler',
    role: 'Calendar & time',
    color: colors.lavender,
    tab: 'calendar',
  },
];

export function AgentAvatar({ agent, size = 34 }: { agent: Agent; size?: number }) {
  if (agent.key === 'luma') {
    return <Orb size={size} />;
  }

  const iconSize = size * 0.44;
  const Icon =
    agent.key === 'planner' ? CalendarDays : agent.key === 'runner' ? Check : Clock3;

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: agent.color,
        },
      ]}
    >
      <Icon size={iconSize} color={colors.dark} strokeWidth={2.2} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
