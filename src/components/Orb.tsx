import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme';

type Props = {
  size?: number;
  glow?: boolean;
  sparkleColor?: string;
};

/**
 * Luma's brand mark: a glossy keycap with an angular L and an orbital lime dot.
 */
export function Orb({ size = 36, glow = false }: Props) {
  return (
    <View
      style={[
        styles.wrap,
        { width: size, height: size, borderRadius: size * 0.3 },
        Platform.select({
          web: { boxShadow: '0 4px 12px rgba(0,0,0,0.35)' },
          default: {
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.32,
            shadowRadius: 6,
            elevation: 4,
          },
        }),
      ]}
    >
      {glow ? (
        <View
          style={[
            styles.halo,
            {
              width: size + 10,
              height: size + 10,
              borderRadius: (size + 10) * 0.32,
              top: -5,
              left: -5,
            },
          ]}
        />
      ) : null}
      <LinearGradient
        colors={['#FFFFFF', '#F6F6F1', '#E4E4DC']}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={[
          styles.tile,
          {
            width: size,
            height: size,
            borderRadius: size * 0.3,
          },
        ]}
      >
        <View
          style={[
            styles.keycapHighlight,
            {
              width: size * 0.56,
              height: size * 0.22,
              borderRadius: size * 0.12,
              top: size * 0.08,
              left: size * 0.12,
            },
          ]}
        />
        <Svg width={size * 0.7} height={size * 0.7} viewBox="0 0 24 24">
          <Path
            d="M8.4 5.9v10.3c0 1.15.93 2.08 2.08 2.08h6.1"
            stroke={colors.dark}
            strokeWidth={2.35}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <Circle cx="18.15" cy="7.25" r="1.9" fill={colors.lime} />
          <Circle cx="17.55" cy="6.65" r="0.55" fill="rgba(255,255,255,0.75)" />
        </Svg>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(184, 246, 93, 0.34)',
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.65)',
  },
  keycapHighlight: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    transform: [{ rotate: '-8deg' }],
  },
});
