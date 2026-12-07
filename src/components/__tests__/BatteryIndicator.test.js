import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import BatteryIndicator from '../BatteryIndicator';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));

const texts = (level) => {
  let renderer;
  act(() => {
    renderer = TestRenderer.create(<BatteryIndicator level={level} lowText="LOW" />);
  });
  return renderer.root.findAllByType(Text).map((t) => t.props.children);
};

test('shows the low battery warning at 30% and below', () => {
  expect(texts(30)).toContain('LOW');
  expect(texts(5)).toContain('LOW');
});

test('no warning above 30%', () => {
  expect(texts(31)).not.toContain('LOW');
  expect(texts(80)).not.toContain('LOW');
});

test('unknown battery shows -- and no warning', () => {
  const t = texts(null);
  expect(t).toContain('--');
  expect(t).not.toContain('LOW');
});
