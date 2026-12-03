import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, fonts } from '../theme';
import { Orb } from './Orb';
import { Txt } from './Txt';

type Props = {
  size?: number;
  light?: boolean;
};

export function Wordmark({ size = 23, light = false }: Props) {
  return (
    <View style={styles.row}>
      <Orb size={Math.round(size * 0.88)} />
      <Txt
        style={[
          styles.word,
          {
            fontSize: size,
            lineHeight: size * 1.05,
            color: light ? colors.white : colors.ink,
          },
        ]}
      >
        luma
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  word: {
    fontFamily: fonts.wordmark,
    letterSpacing: -1.1,
  },
});
