import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

type Props = {
  size?: number;
  glow?: boolean;
  sparkleColor?: string;
};

/**
 * Luma's brand mark: an electric-orange tile with a black four-point spark.
 * The name is historical; it is intentionally flat and geometric.
 */
export function Orb({ size = 36, glow = false, sparkleColor = colors.dark }: Props) {
  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {glow ? (
        <View
          style={[
            styles.halo,
            {
              width: size + 8,
              height: size + 8,
              borderRadius: (size + 8) * 0.28,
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
            borderRadius: size * 0.22,
          },
        ]}
      >
        <Svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24">
          <Path
            d="M12 1.5 16.4 7.6 22.5 12 16.4 16.4 12 22.5 7.6 16.4 1.5 12 7.6 7.6Z"
            fill={sparkleColor}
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
    borderColor: 'rgba(245, 80, 54, 0.28)',
  },
  tile: {
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
