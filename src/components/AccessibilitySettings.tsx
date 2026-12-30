import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RangeField, ToggleField } from '@/components/fields';

export interface AccessibilityPreferences {
  highContrast: boolean;
  reducedMotion: boolean;
  fontSize: number; // 1.0 = 100%, 1.5 = 150%
  focusIndicatorStyle: 'default' | 'bold';
}

const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  highContrast: false,
  reducedMotion: false,
  fontSize: 1.0,
  focusIndicatorStyle: 'default',
};

export default function AccessibilitySettings({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(() => {
    const saved = localStorage.getItem('Vizor-accessibility');
    return saved ? JSON.parse(saved) : DEFAULT_PREFERENCES;
  });

  useEffect(() => {
    applyAccessibilityPreferences(preferences);
    localStorage.setItem('Vizor-accessibility', JSON.stringify(preferences));
  }, [preferences]);

  const update = (patch: Partial<AccessibilityPreferences>) => setPreferences(prev => ({ ...prev, ...patch }));

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('accessibility.title')}</DialogTitle>
          <DialogDescription>{t('accessibility.intro')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <ToggleField label={t('accessibility.contrast')} checked={preferences.highContrast} onChange={highContrast => update({ highContrast })} />
          <ToggleField label={t('accessibility.motion')} checked={preferences.reducedMotion} onChange={reducedMotion => update({ reducedMotion })} />
          <ToggleField label={t('accessibility.focus')} checked={preferences.focusIndicatorStyle !== 'default'}
            onChange={bold => update({ focusIndicatorStyle: bold ? 'bold' : 'default' })} />
          <RangeField label={t('accessibility.size')} value={Math.round(preferences.fontSize * 100)} min={80} max={150} step={10} unit=" %"
            onChange={v => update({ fontSize: v / 100 })} />
          <Button variant="outline" className="w-full" onClick={() => setPreferences(DEFAULT_PREFERENCES)}>{t('accessibility.reset')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Apply accessibility preferences to the document
 */
export function applyAccessibilityPreferences(preferences: AccessibilityPreferences) {
  const root = document.documentElement;

  // High Contrast Mode
  if (preferences.highContrast) {
    root.classList.add('high-contrast');
  } else {
    root.classList.remove('high-contrast');
  }

  // Reduced Motion
  if (preferences.reducedMotion) {
    root.classList.add('reduce-motion');
  } else {
    root.classList.remove('reduce-motion');
  }

  // Font Size
  root.style.fontSize = preferences.fontSize === 1 ? '' : `${preferences.fontSize * 100}%`;

  // Focus Indicator Style
  root.setAttribute('data-focus-style', preferences.focusIndicatorStyle === 'default' ? 'default' : 'bold');
}

/**
 * Load and apply saved accessibility preferences on app start
 */
export function initializeAccessibility() {
  const saved = localStorage.getItem('Vizor-accessibility');
  const preferences: AccessibilityPreferences = saved
    ? JSON.parse(saved)
    : DEFAULT_PREFERENCES;

  applyAccessibilityPreferences(preferences);

  // Also check system preferences
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prefersHighContrast = window.matchMedia('(prefers-contrast: more)').matches;

  if (prefersReducedMotion && !preferences.reducedMotion) {
    preferences.reducedMotion = true;
    applyAccessibilityPreferences(preferences);
  }

  if (prefersHighContrast && !preferences.highContrast) {
    preferences.highContrast = true;
    applyAccessibilityPreferences(preferences);
  }
}
