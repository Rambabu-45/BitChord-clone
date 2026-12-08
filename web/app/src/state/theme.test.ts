// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { applyThemeToDom, THEME_PRESETS, useTheme } from './theme';

describe('theme state', () => {
  beforeEach(() => {
    localStorage.clear();
    useTheme.setState({ preset: 'obsidian', appearance: 'dark' });
    applyThemeToDom('obsidian', 'dark');
  });

  it('defaults to obsidian dark on document root', () => {
    expect(useTheme.getState().preset).toBe('obsidian');
    expect(useTheme.getState().appearance).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('obsidian');
    expect(document.documentElement.dataset.appearance).toBe('dark');
    expect(document.documentElement.dataset.colorMode).toBe('dark');
  });

  it('switches presets and color mode on root element', () => {
    for (const preset of THEME_PRESETS) {
      useTheme.getState().setPreset(preset.id);
      expect(document.documentElement.dataset.theme).toBe(preset.id);
    }

    useTheme.getState().setAppearance('light');
    expect(document.documentElement.dataset.appearance).toBe('light');
    expect(document.documentElement.dataset.colorMode).toBe('light');

    const stored = JSON.parse(localStorage.getItem('pulsewave:theme')!);
    expect(stored.state.preset).toBe(THEME_PRESETS[THEME_PRESETS.length - 1]!.id);
    expect(stored.state.appearance).toBe('light');
  });
});
