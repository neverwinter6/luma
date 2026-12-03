import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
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

function Face({ variant }: { variant: AgentKey }) {
  if (variant === 'runner') {
    return (
      <Svg width="62%" height="62%" viewBox="0 0 24 24">
        <Circle cx="8.5" cy="9.5" r="1.5" fill={colors.dark} />
        <Circle cx="15.5" cy="9.5" r="1.5" fill={colors.dark} />
        <Path
          d="M8 14.2c1.3 1.9 2.6 2.8 4 2.8s2.7-.9 4-2.8"
          stroke={colors.dark}
          strokeWidth={1.8}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    );
  }
  if (variant === 'scheduler') {
    return (
      <Svg width="62%" height="62%" viewBox="0 0 24 24">
        <Circle cx="8.2" cy="9.2" r="1.5" fill={colors.dark} />
        <Circle cx="15.8" cy="9.2" r="1.5" fill={colors.dark} />
        <Circle
          cx="12"
          cy="15.4"
          r="2.2"
          stroke={colors.dark}
          strokeWidth={1.6}
          fill="none"
        />
      </Svg>
    );
  }
  return (
    <Svg width="62%" height="62%" viewBox="0 0 24 24">
      <Circle cx="8.4" cy="9.3" r="1.45" fill={colors.dark} />
      <Circle cx="15.6" cy="9.3" r="1.45" fill={colors.dark} />
      <Path
        d="M8 14.5c1.2 1.8 2.5 2.7 4 2.7s2.8-.9 4-2.7"
        stroke={colors.dark}
        strokeWidth={1.7}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

export function AgentAvatar({ agent, size = 34 }: { agent: Agent; size?: number }) {
  if (agent.key === 'luma') {
    return <Orb size={size} />;
  }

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
      <Face variant={agent.key} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
