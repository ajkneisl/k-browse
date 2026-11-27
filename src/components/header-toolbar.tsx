import { unstable_getMaterialSymbolSourceAsync, type AndroidSymbol } from 'expo-symbols';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import type { ImageSourcePropType } from 'react-native';

import type { IconName } from '@/components/icon';

export type ToolbarAction = {
  title: string;
  icon?: IconName;
  checked?: boolean;
  onPress: () => void;
};

export type ToolbarItem =
  | { type: 'button'; key: string; label: string; icon: IconName; disabled?: boolean; onPress: () => void }
  | { type: 'menu'; key: string; label: string; icon: IconName; sections: { title?: string; actions: ToolbarAction[] }[] };

const isIOS = process.env.EXPO_OS === 'ios';
const materialCache = new Map<AndroidSymbol, ImageSourcePropType>();

/**
 * The Android header toolbar only draws image icons, so Material Symbols are rendered to images
 * once and cached. iOS uses SF Symbols directly.
 */
function useMaterialIcons(names: AndroidSymbol[]): Partial<Record<AndroidSymbol, ImageSourcePropType>> {
  // State (not the shared cache object itself) so a finished load re-renders memoized callers.
  const [loaded, setLoaded] = useState(() => Object.fromEntries(materialCache) as Partial<Record<AndroidSymbol, ImageSourcePropType>>);
  const key = names.join(',');
  useEffect(() => {
    if (isIOS) return;
    const missing = key.split(',').filter((n) => n && !materialCache.has(n as AndroidSymbol)) as AndroidSymbol[];
    let cancelled = false;
    Promise.allSettled(
      missing.map(async (name) => {
        const source = await unstable_getMaterialSymbolSourceAsync(name, 24, '#000000');
        if (source) materialCache.set(name, source);
      }),
    ).then(() => {
      if (!cancelled) setLoaded(Object.fromEntries(materialCache));
    });
    return () => {
      cancelled = true;
    };
  }, [key]);
  return loaded;
}

/** Native header buttons and menus: UIKit bar items on iOS, Material top-bar actions on Android. */
export function HeaderToolbar({ items }: { items: ToolbarItem[] }) {
  const material = useMaterialIcons(items.map((i) => i.icon.android));
  const iconFor = (icon: IconName) => (isIOS ? icon.ios : material[icon.android]);

  return (
    <Stack.Toolbar placement="right">
      {/* Android: an item appears once its icon image is ready (the toolbar can't show it without one). */}
      {items.filter((item) => iconFor(item.icon)).map((item) =>
        item.type === 'button' ? (
          <Stack.Toolbar.Button
            key={item.key}
            icon={iconFor(item.icon)}
            disabled={item.disabled}
            accessibilityLabel={item.label}
            onPress={item.onPress}
          />
        ) : (
          <Stack.Toolbar.Menu
            key={item.key}
            icon={iconFor(item.icon)}
            accessibilityLabel={item.label}
          >
            {item.sections.map((section, i) => (
              <Stack.Toolbar.Menu key={`${item.key}-${i}`} inline title={section.title}>
                {section.actions.map((action) => (
                  <Stack.Toolbar.MenuAction
                    key={action.title}
                    icon={isIOS ? action.icon?.ios : undefined}
                    isOn={action.checked}
                    onPress={action.onPress}
                  >
                    {action.title}
                  </Stack.Toolbar.MenuAction>
                ))}
              </Stack.Toolbar.Menu>
            ))}
          </Stack.Toolbar.Menu>
        ),
      )}
    </Stack.Toolbar>
  );
}
