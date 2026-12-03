import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../theme';

type Props = {
  size?: number;
  glow?: boolean;
  sparkleColor?: string;
};

/**
 * Luma's bot mark: a white keycap with a black face.
 */
export function Orb({ size = 36, glow = false }: Props) {
  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {glow ? (
        <View
          style={[
            styles.halo,
            {
              width: size + 8,
              height: size + 8,
              borderRadius: (size + 8) * 0.3,
              top: -4,
              left: -4,
            },
          ]}
        />
      ) : null}
      <View
        style={[
          styles.tile,
          {
            width: size,
            height: size,
            borderRadius: size * 0.28,
          },
        ]}
      >
        <Svg width={size * 0.64} height={size * 0.64} viewBox="0 0 24 24">
          <Circle cx="8.2" cy="9.1" r="1.45" fill={colors.dark} />
          <Circle cx="15.8" cy="9.1" r="1.45" fill={colors.dark} />
          <Path
            d="M7.4 14.3c1.2 2.2 2.7 3.3 4.6 3.3s3.4-1.1 4.6-3.3"
            stroke={colors.dark}
            strokeWidth={1.7}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </View>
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
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  tile: {
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
