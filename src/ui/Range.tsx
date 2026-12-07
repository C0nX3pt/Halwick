import Slider from '@react-native-community/slider';
import { View } from 'react-native';
import palette from './palette';

/** Native stand-in for `<input type="range">`. */
export function Range({ min, max, step, value, onChange, tone = 'moss', className, label }: {
  min: number; max: number; step: number; value: number; onChange: (v: number) => void; tone?: 'moss' | 'gold'; className?: string; label?: string;
}) {
  const color = tone === 'gold' ? palette.gold[400] : palette.moss[600];
  return (
    <View className={className ?? 'w-full'}>
      <Slider
        minimumValue={min}
        maximumValue={max}
        step={step}
        value={value}
        onValueChange={onChange}
        minimumTrackTintColor={color}
        maximumTrackTintColor="rgba(95,64,39,0.3)"
        thumbTintColor={color}
        accessibilityLabel={label}
        style={{ height: 32 }}
      />
    </View>
  );
}
