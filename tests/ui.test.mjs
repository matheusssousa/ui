import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { Spinner } from '../dist/components/spinner.js';
import { Badge } from '../dist/components/badge.js';
import { Card } from '../dist/components/card.js';
import { Modal } from '../dist/components/modal.js';
import { getGradientStyle, uiGradients } from '../dist/components/gradient.js';
import { Avatar } from '../dist/components/avatar.js';
import { ProgressBar } from '../dist/components/progress-bar.js';
import { Separator } from '../dist/components/separator.js';
import { useAction } from '../dist/hooks/useAction.js';
import { useFetch } from '../dist/hooks/useFetch.js';
import { useApi } from '../dist/hooks/useApi.js';
import { useCep } from '../dist/hooks/useCep.js';
import { SpeedDialTabs } from '../dist/components/speed-dial-tabs.js';
import { Tabs, TabsList, TabsTrigger } from '../dist/components/tabs.js';
import { surfaceToneClasses, toneClasses, uiColors, uiSurfaceVariants } from '../dist/components/theme.js';
import { MonthYearPicker } from '../dist/components/month-year-picker.js';
import { SpeedDial } from '../dist/components/speed-dial.js';
import { Toast } from '../dist/components/toast.js';
import { Textarea } from '../dist/components/textarea.js';
import { Switch } from '../dist/components/switch.js';
import { ListItem } from '../dist/components/list-item.js';
import { List } from '../dist/components/list.js';

test('list renders declarative items, defaults, dividers and empty state', () => {
  const markup = renderToStaticMarkup(React.createElement(List, {
    variant: 'outlined',
    divided: true,
    itemVariant: 'ghost',
    itemSize: 'sm',
    itemColor: 'danger',
    items: [
      { id: 'expenses', title: 'Despesas', description: 'Pagamentos repetidos.' },
      { id: 'income', title: 'Receitas' },
    ],
  }));

  assert.match(markup, /^<ul/);
  assert.equal((markup.match(/<li/g) ?? []).length, 2);
  assert.match(markup, /divide-y/);
  assert.match(markup, /text-destructive[^>]*>Despesas/);
  assert.match(markup, /bg-transparent/);

  const empty = renderToStaticMarkup(React.createElement(List, { emptyState: React.createElement('p', null, 'Nenhum item') }));
  assert.match(empty, /<ul/);
  assert.match(empty, /<li><p>Nenhum item<\/p><\/li>/);
});

test('list item renders its optional content and visual variants', () => {
  const markup = renderToStaticMarkup(React.createElement(ListItem, {
    icon: React.createElement('svg'),
    title: 'Despesas',
    description: 'Pagamentos repetidos com o mesmo valor e categoria.',
    badge: React.createElement(Badge, { variant: 'destructive', size: 'xs' }, '1'),
    action: React.createElement('button', { type: 'button' }, 'Abrir'),
    variant: 'soft',
    size: 'sm',
    color: 'danger',
  }));

  assert.match(markup, /Despesas/);
  assert.match(markup, /Pagamentos repetidos/);
  assert.match(markup, /Abrir/);
  assert.match(markup, /bg-muted\/50/);
  assert.match(markup, /bg-destructive\/10/);
  assert.match(markup, /text-destructive[^>]*>Despesas/);
  assert.match(markup, /aria-hidden="true"/);
});

test('consolidated loading and status have accessible labels', () => {
  const spinner = renderToStaticMarkup(React.createElement(Spinner, { mode: 'block', label: 'Carregando dados' }));
  assert.match(spinner, /role="status"/);
  assert.match(spinner, /aria-label="Carregando dados"/);
  assert.match(renderToStaticMarkup(React.createElement(Badge, { status: 'active', display: 'indicator' })), /Ativo/);
  assert.match(renderToStaticMarkup(React.createElement(Badge, { status: 'active', display: 'indicator', showLabel: false })), /sr-only/);
});

test('metric card renders its value and loading skeleton', () => {
  const metric = { label: 'Receita', value: 100, format: 'currency', change: 2 };
  assert.match(renderToStaticMarkup(React.createElement(Card, { metric })), /Receita/);
  assert.match(renderToStaticMarkup(React.createElement(Card, { metric })), /vs anterior/);
  assert.match(renderToStaticMarkup(React.createElement(Card, { metric, loading: true })), /animate-pulse/);
});

test('card surface variants support every semantic color', () => {
  assert.deepEqual(uiSurfaceVariants, ['default', 'filled', 'outline', 'soft', 'minimal', 'elevated', 'glass', 'glow']);
  for (const color of uiColors) {
    const filled = renderToStaticMarkup(React.createElement(Card, { variant: 'filled', color }, color));
    for (const className of toneClasses[color].solid.split(' ')) assert.match(filled, new RegExp(className.replaceAll('/', '\\/')));

    const glass = renderToStaticMarkup(React.createElement(Card, { variant: 'glass', color }, color));
    for (const className of surfaceToneClasses[color].glass.split(' ')) assert.ok(glass.includes(className));

    const glow = renderToStaticMarkup(React.createElement(Card, { variant: 'glow', color }, color));
    for (const className of surfaceToneClasses[color].glow.split(' ')) assert.ok(glow.includes(className));
  }
});

test('card gradients respect the selected surface variant', () => {
  const filled = renderToStaticMarkup(React.createElement(Card, { variant: 'filled', gradient: 'retro' }, 'filled'));
  const outline = renderToStaticMarkup(React.createElement(Card, { variant: 'outline', gradient: 'retro' }, 'outline'));
  const soft = renderToStaticMarkup(React.createElement(Card, { variant: 'soft', gradient: 'retro' }, 'soft'));
  const minimal = renderToStaticMarkup(React.createElement(Card, { variant: 'minimal', gradient: 'retro' }, 'minimal'));
  assert.match(filled, /background-image:linear-gradient/);
  assert.match(outline, /background-clip:padding-box, border-box/);
  assert.match(soft, /color-mix/);
  assert.doesNotMatch(minimal, /background-image/);
});

test('shared gradient system supports every visual preset and image composition', () => {
  assert.ok(uiGradients.length >= 24);
  for (const gradient of uiGradients) {
    const markup = renderToStaticMarkup(React.createElement(Card, { gradient }, gradient));
    assert.match(markup, /background-image:/);
    assert.ok(getGradientStyle(gradient).backgroundImage.includes('gradient'));
  }
  assert.match(getGradientStyle({ preset: 'gradient-image', image: '/cover.jpg' }).backgroundImage, /url\("\/cover\.jpg"\)/);
  const themed = getGradientStyle({ preset: 'irregular', tones: ['success', 'info', 'tertiary'] }).backgroundImage;
  assert.match(themed, /var\(--success\)/);
  assert.match(themed, /var\(--info\)/);
  assert.match(themed, /var\(--tertiary\)/);
  assert.match(renderToStaticMarkup(React.createElement(Avatar, { variant: 'gradient', gradient: 'irregular', name: 'Ada' })), /radial-gradient/);
  assert.match(renderToStaticMarkup(React.createElement(Badge, { variant: 'gradient', gradient: 'retro' }, 'Novo')), /linear-gradient/);
  assert.match(renderToStaticMarkup(React.createElement(ProgressBar, { value: 50, color: 'gradient', gradient: 'tricolor' })), /radial-gradient/);
  assert.match(renderToStaticMarkup(React.createElement(Separator, { variant: 'gradient', gradient: 'banding' })), /linear-gradient/);
});

test('modal header supports a thematic gradient', () => {
  const markup = renderToStaticMarkup(React.createElement(Modal, {
    isOpen: true,
    onClose() {},
    title: 'Detalhes',
    headerGradient: 'primary-secondary',
  }, 'Conteúdo'));
  assert.match(markup, /var\(--primary\)/);
  assert.match(markup, /var\(--secondary\)/);
  assert.match(markup, /text-white/);
});

test('all four client hooks render with their initial state', () => {
  function Fixture() {
    const action = useAction(async () => ({ success: true }));
    const fetched = useFetch(async () => ({ ok: true }));
    const api = useApi({ request: async () => ({ ok: true }) });
    const cep = useCep();
    return React.createElement('p', null, [action.pending, fetched.loading, api.isLoading, cep.loading].join(','));
  }
  assert.match(renderToStaticMarkup(React.createElement(Fixture)), /false,false,false,false/);
});

test('speed dial tabs renders a labelled trigger at a center position', () => {
  const markup = renderToStaticMarkup(React.createElement(SpeedDialTabs, {
    position: 'bottom-center',
    triggerLabel: 'Minhas áreas',
    icon: 'SquaresFourIcon',
    tabs: [{ value: 'home', label: 'Home', icon: 'HouseIcon' }],
  }));
  assert.match(markup, /bottom-4/);
  assert.match(markup, /left-1\/2/);
  assert.match(markup, /aria-expanded="false"/);
  assert.match(markup, /Minhas áreas/);
  assert.match(markup, /<svg/);
  assert.equal((markup.match(/<svg/g) ?? []).length, 1, 'the trigger has only its chosen icon');
  assert.match(markup, /bg-primary/);
  assert.match(markup, /text-primary-foreground/);
  const secondary = renderToStaticMarkup(React.createElement(SpeedDialTabs, {
    triggerLabel: 'Seções', color: 'secondary', tabs: [{ value: 'one', label: 'One' }],
  }));
  assert.match(secondary, /bg-secondary/);
  assert.match(secondary, /text-secondary-foreground/);
});

test('speed dial trigger uses its color and keeps the action color off the DOM', () => {
  const markup = renderToStaticMarkup(React.createElement(SpeedDial, {
    actions: [{ icon: 'PlusIcon', label: 'Novo', color: 'warning' }],
    color: 'secondary', actionColor: 'info',
  }));
  assert.match(markup, /bg-secondary/);
  assert.match(markup, /text-secondary-foreground/);
  assert.doesNotMatch(markup, /actionColor=/);
});

test('tone overrides semantic toast colors and scopes textarea focus', () => {
  const toast = renderToStaticMarkup(React.createElement(Toast, { id: 'saved', variant: 'success', color: 'tertiary', title: 'Salvo' }));
  assert.match(toast, /bg-tertiary\/10/);
  assert.match(toast, /text-tertiary-text/);
  assert.doesNotMatch(toast, /bg-success\/10/);
  const textarea = renderToStaticMarkup(React.createElement(Textarea, { color: 'secondary', label: 'Nota' }));
  assert.match(textarea, /--primary:var\(--secondary\)/);
  assert.doesNotMatch(textarea, /color="secondary"/);
  const toggle = renderToStaticMarkup(React.createElement(Switch, { checked: true, color: 'warning' }));
  assert.match(toggle, /bg-warning/);
  assert.match(toggle, /bg-warning-foreground/);
});

test('tabs use the selected tone in every variant', () => {
  const primaryPills = renderToStaticMarkup(React.createElement(Tabs, { defaultValue: 'first', variant: 'pills', color: 'primary' },
    React.createElement(TabsList, null, React.createElement(TabsTrigger, { value: 'first' }, 'First'))));
  assert.match(primaryPills, /bg-primary/);
  assert.match(primaryPills, /text-primary-foreground/);
  for (const variant of ['underline', 'pills', 'segmented', 'cards', 'sidebar']) {
    const markup = renderToStaticMarkup(React.createElement(Tabs, { defaultValue: 'first', variant, color: 'secondary' },
      React.createElement(TabsList, null,
        React.createElement(TabsTrigger, { value: 'first' }, 'First'),
        React.createElement(TabsTrigger, { value: 'second' }, 'Second'))));
    assert.match(markup, /aria-selected="true"/);
    assert.match(markup, variant === 'segmented' ? /bg-background/ : /bg-secondary/);
    assert.match(markup, variant === 'pills' ? /text-secondary-foreground/ : /text-secondary-text/);
  }
  assert.match(toneClasses.secondary.soft, /text-secondary-text/);
  assert.doesNotMatch(toneClasses.secondary.soft, /text-secondary-foreground/);
});

test('tabs retain distinct visual treatments and a vertical desktop sidebar with equal sizing', () => {
  const render = (variant) => renderToStaticMarkup(React.createElement(Tabs, {
    defaultValue: 'first', variant, mobileBehavior: 'equal',
  }, React.createElement(TabsList, null,
    React.createElement(TabsTrigger, { value: 'first' }, 'First'))));
  const pills = render('pills');
  const segmented = render('segmented');
  assert.match(pills, /rounded-full/);
  assert.doesNotMatch(pills, /bg-muted\/50/);
  assert.match(segmented, /bg-muted\/50/);
  assert.match(segmented, /bg-background/);
  assert.doesNotMatch(segmented, /text-primary-foreground/);
  const sidebar = render('sidebar');
  assert.match(sidebar, /lg:flex /);
  assert.match(sidebar, /lg:flex-col/);
  assert.match(sidebar, /rounded-xl border bg-primary\/10 border-primary\/35/);
});

test('default solid and soft theme colors meet text contrast in light and dark themes', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  const blocks = [css.match(/:root\s*\{([^}]+)\}/)?.[1], css.match(/:root\.dark\s*\{([^}]+)\}/)?.[1]];
  const luminance = (hex) => {
    const channels = hex.slice(1).match(/../g).map(part => parseInt(part, 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const ratio = (first, second) => (Math.max(luminance(first), luminance(second)) + 0.05) / (Math.min(luminance(first), luminance(second)) + 0.05);
  for (const block of blocks) {
    assert.ok(block);
    const token = (name) => {
      const value = block.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
      assert.ok(value, `missing ${name}`);
      return value;
    };
    for (const color of ['primary', 'secondary', 'tertiary']) {
      assert.ok(ratio(token(color), token(`${color}-foreground`)) >= 4.5, `${color} solid contrast`);
      assert.ok(ratio(token('background'), token(`${color}-text`)) >= 4.5, `${color} soft contrast`);
    }
  }
});

test('spreadsheet cells inherit the table font size', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  const cellRule = css.match(/\.ui-spreadsheet td\.ui-sheet-cell\s*\{([^}]+)\}/)?.[1];

  assert.ok(cellRule, 'missing spreadsheet cell rule');
  assert.match(cellRule, /font-size:\s*inherit\s*;/);
});

test('month and year picker shows the selected month and disables navigation at year limits', () => {
  const october = renderToStaticMarkup(React.createElement(MonthYearPicker, {
    defaultValue: new Date(2026, 9, 1), minYear: 2025, maxYear: 2027,
  }));
  assert.match(october, /Outubro de 2026/);
  assert.match(october, /aria-label="Mês anterior"/);
  assert.match(october, /aria-label="Próximo mês"/);
  assert.match(october, /aria-haspopup="dialog"/);

  const customized = renderToStaticMarkup(React.createElement(MonthYearPicker, {
    defaultValue: new Date(2026, 9, 1), variant: 'filled', size: 'lg', color: 'secondary',
  }));
  assert.match(customized, /w-96/);
  assert.match(customized, /bg-secondary/);
  assert.match(customized, /text-secondary-foreground/);

  const january = renderToStaticMarkup(React.createElement(MonthYearPicker, {
    value: new Date(2026, 0, 1), minYear: 2026,
  }));
  assert.match(january, /aria-label="Mês anterior" disabled=""/);
  const december = renderToStaticMarkup(React.createElement(MonthYearPicker, {
    value: new Date(2026, 11, 1), maxYear: 2026,
  }));
  assert.match(december, /aria-label="Próximo mês" disabled=""/);
  assert.throws(() => renderToStaticMarkup(React.createElement(MonthYearPicker, {
    minYear: 2027, maxYear: 2026,
  })), RangeError);
});
