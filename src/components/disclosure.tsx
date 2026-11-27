import { type ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName, icons } from '@/components/icon';
import { colors } from '@/theme/colors';

/** A titled card section. With `collapsible`, the body opens and closes on tap. */
export function Section({
  title,
  children,
  collapsible = false,
  initiallyOpen = !collapsible,
}: {
  title: string;
  children: ReactNode;
  collapsible?: boolean;
  initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const heading = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ fontSize: 17, fontWeight: '600', color: colors.label }}>{title}</Text>
      {collapsible ? (
        <Icon
          name={icons.chevronRight}
          size={14}
          color={colors.tertiaryLabel}
          style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}
        />
      ) : null}
    </View>
  );
  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 14, borderCurve: 'continuous', padding: 14, gap: 10 }}>
      {collapsible ? (
        <Pressable
          onPress={() => setOpen(!open)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          hitSlop={8}
        >
          {heading}
        </Pressable>
      ) : (
        heading
      )}
      {open ? children : null}
    </View>
  );
}

/** A label/value row inside a section. */
export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ fontSize: 14, color: colors.secondaryLabel }}>{label}</Text>
      <Text selectable style={{ flexShrink: 1, fontSize: 14, color: colors.label, textAlign: 'right' }}>
        {value}
      </Text>
    </View>
  );
}

export function BodyText({ children }: { children: string }) {
  return (
    <Text selectable style={{ fontSize: 15, lineHeight: 21, color: colors.label }}>
      {children}
    </Text>
  );
}

/** A tappable icon + text line (address, phone). */
export function InfoLink({ icon, text, onPress }: { icon: IconName; text: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={16} color={colors.tint} />
      <Text style={{ flex: 1, fontSize: 14, color: colors.tint }}>{text}</Text>
    </Pressable>
  );
}
