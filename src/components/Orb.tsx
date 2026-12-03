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
 * Luma's bot mark: a glossy white keycap with a friendly black face.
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
        colors={['#FFFFFF', '#F7F7F2', '#E7E7DF']}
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
        <Svg width={size * 0.68} height={size * 0.68} viewBox="0 0 24 24">
          <Circle cx="8.2" cy="9.1" r="1.5" fill={colors.dark} />
          <Circle cx="15.8" cy="9.1" r="1.5" fill={colors.dark} />
          <Path
            d="M7.4 14.3c1.2 2.2 2.7 3.3 4.6 3.3s3.4-1.1 4.6-3.3"
            stroke={colors.dark}
            strokeWidth={1.7}
            strokeLinecap="round"
            fill="none"
          />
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
    borderColor: 'rgba(255, 255, 255, 0.22)',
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
