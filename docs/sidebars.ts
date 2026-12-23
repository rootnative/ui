import type { SidebarsConfig } from '@docusaurus/plugin-content-docs'

const sidebars: SidebarsConfig = {
  docs: [
    { type: 'doc', id: 'index', label: 'Introduction' },
    { type: 'doc', id: 'quick-start', label: 'Quick Start' },
    { type: 'doc', id: 'installation', label: 'Installation' },
    {
      type: 'doc',
      id: 'react-native-paper',
      label: 'vs React Native Paper',
    },
    {
      type: 'category',
      label: 'Guides',
      collapsed: false,
      items: [
        { type: 'doc', id: 'theming', label: 'Theming' },
        { type: 'doc', id: 'fonts', label: 'Fonts' },
        { type: 'doc', id: 'icons', label: 'Icons' },
        { type: 'doc', id: 'motion', label: 'Motion' },
        { type: 'doc', id: 'responsive', label: 'Responsive' },
        { type: 'doc', id: 'accessibility', label: 'Accessibility' },
        { type: 'doc', id: 'web-without-expo', label: 'Web without Expo' },
      ],
    },
    // The guide moved to the docs of `@rootnative/web`. The other three pages of `seo/` stay
    // out of the sidebar: each one points to its new page, so an old link still lands.
    { type: 'doc', id: 'seo/why', label: 'SEO' },
    {
      type: 'category',
      label: 'Reference',
      collapsed: false,
      items: [
        { type: 'doc', id: 'cli', label: 'CLI' },
        { type: 'doc', id: 'api-stability', label: 'API Stability' },
        { type: 'doc', id: 'llms', label: 'For AI Agents' },
      ],
    },
    {
      type: 'category',
      label: 'Layout',
      collapsed: false,
      items: [
        'components/box',
        'components/row',
        'components/column',
        'components/container',
        'components/grid',
        'components/layout',
      ],
    },
    {
      type: 'category',
      label: 'Inputs',
      collapsed: false,
      items: [
        'components/button',
        'components/button-group',
        'components/checkbox',
        'components/chip',
        'components/fab',
        'components/fab-menu',
        'components/icon-button',
        'components/radio',
        'components/search-bar',
        'components/search-view',
        'components/slider',
        'components/split-button',
        'components/switch',
        'components/text-field',
      ],
    },
    {
      type: 'category',
      label: 'Data Display',
      collapsed: false,
      items: [
        'components/avatar',
        'components/badge',
        'components/card',
        'components/carousel',
        'components/divider',
        'components/list',
        'components/loading-indicator',
        'components/icon',
        'components/progress',
        'components/skeleton',
        'components/typography',
      ],
    },
    {
      type: 'category',
      label: 'Surfaces',
      collapsed: false,
      items: [
        'components/appbar',
        'components/bottom-app-bar',
        'components/bottom-sheet',
        'components/dialog',
        'components/keyboard-avoiding-wrapper',
        'components/menu',
        'components/portal',
        'components/side-sheet',
        'components/snackbar',
        'components/toolbar',
        'components/tooltip',
      ],
    },
    {
      type: 'category',
      label: 'Navigation',
      collapsed: false,
      items: [
        'components/tabs',
        'components/navigation-bar',
        'components/navigation-rail',
        'components/navigation-drawer',
      ],
    },
  ],
}

export default sidebars
