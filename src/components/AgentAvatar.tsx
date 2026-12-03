import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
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

const BOT_STYLES: Record<
  Exclude<AgentKey, 'luma'>,
  {
    gradient: [string, string, string];
    shadow: string;
    expression: 'calm' | 'grin' | 'wow';
  }
> = {
  planner: {
    gradient: ['#C8EBFF', '#7DCBFF', '#3F8FC9'],
    shadow: 'rgba(75, 166, 222, 0.38)',
    expression: 'calm',
  },
  runner: {
    gradient: ['#FFE0AF', '#FFB168', '#DE7834'],
    shadow: 'rgba(224, 124, 54, 0.38)',
    expression: 'grin',
  },
  scheduler: {
    gradient: ['#E9DEFF', '#C4A7FF', '#8D6BD9'],
    shadow: 'rgba(139, 104, 217, 0.38)',
    expression: 'wow',
  },
};

function Face({ expression }: { expression: 'calm' | 'grin' | 'wow' }) {
  return (
    <Svg width="72%" height="72%" viewBox="0 0 24 24">
      {expression === 'grin' ? (
        <>
          <Path
            d="M5.5 9.2c.8-1.3 1.8-2 3-2s2.2.7 3 2"
            stroke={colors.dark}
            strokeWidth={1.5}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M12.5 9.2c.8-1.3 1.8-2 3-2s2.2.7 3 2"
            stroke={colors.dark}
            strokeWidth={1.5}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M7.3 13.2h9.4c-.4 3-2.2 4.7-4.7 4.7s-4.3-1.7-4.7-4.7Z"
            fill={colors.dark}
          />
          <Path
            d="M9.4 15.3c.7.7 1.6 1 2.6 1s1.9-.3 2.6-1"
            stroke="#FF9C81"
            strokeWidth={1.1}
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : expression === 'wow' ? (
        <>
          <Circle cx="8.1" cy="9.1" r="1.9" fill={colors.dark} />
          <Circle cx="15.9" cy="9.1" r="1.9" fill={colors.dark} />
          <Circle cx="8.1" cy="8.5" r="0.55" fill="#FFFFFF" />
          <Circle cx="15.9" cy="8.5" r="0.55" fill="#FFFFFF" />
          <Circle
            cx="12"
            cy="15.2"
            r="2.3"
            stroke={colors.dark}
            strokeWidth={1.5}
            fill="none"
          />
        </>
      ) : (
        <>
          <Ellipse cx="8.1" cy="9.2" rx="1.55" ry="1.75" fill={colors.dark} />
          <Ellipse cx="15.9" cy="9.2" rx="1.55" ry="1.75" fill={colors.dark} />
          <Path
            d="M7.8 14c1.3 1.7 2.7 2.5 4.2 2.5s2.9-.8 4.2-2.5"
            stroke={colors.dark}
            strokeWidth={1.6}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx="5.4" cy="13.1" r="1.2" fill="rgba(247,113,96,0.25)" />
          <Circle cx="18.6" cy="13.1" r="1.2" fill="rgba(247,113,96,0.25)" />
        </>
      )}
    </Svg>
  );
}

export function AgentAvatar({ agent, size = 34 }: { agent: Agent; size?: number }) {
  if (agent.key === 'luma') {
    return <Orb size={size} />;
  }

  const config = BOT_STYLES[agent.key];
  const depth = Platform.select({
    web: { boxShadow: `0 3px 9px ${config.shadow}` },
    default: {
      shadowColor: config.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.8,
      shadowRadius: 5,
      elevation: 4,
    },
  });

  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2 }, depth]}>
      <LinearGradient
        colors={config.gradient}
        start={{ x: 0.22, y: 0.12 }}
        end={{ x: 0.82, y: 0.95 }}
        style={[
          styles.sphere,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      >
        <View
          style={[
            styles.highlight,
            {
              width: size * 0.52,
              height: size * 0.27,
              borderRadius: size * 0.2,
              top: size * 0.1,
              left: size * 0.14,
            },
          ]}
        />
        <View
          style={[
            styles.glint,
            {
              width: size * 0.1,
              height: size * 0.1,
              borderRadius: size,
              top: size * 0.19,
              left: size * 0.22,
            },
          ]}
        />
        <LinearGradient
          colors={['transparent', 'rgba(22,16,9,0.22)']}
          start={{ x: 0.5, y: 0.35 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.bottomShade}
        />
        <View style={styles.face}>
          <Face expression={config.expression} />
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  sphere: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.36)',
  },
  highlight: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.38)',
    transform: [{ rotate: '-18deg' }],
  },
  glint: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.78)',
  },
  bottomShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '62%',
  },
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: '7%',
  },
});
