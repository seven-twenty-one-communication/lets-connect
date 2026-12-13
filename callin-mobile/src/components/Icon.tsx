import React from 'react';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Colors} from '../theme/colors';

export type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export function Icon({name, size = 24, color = Colors.textPrimary}: {name: IconName; size?: number; color?: string}) {
  return <MaterialIcons name={name} size={size} color={color} allowFontScaling={false} accessible={false} />;
}
