import {
  AnimationPreset,
  CanvasArtboardSettings,
  CssStyleMap,
  HtmlElementNode,
  InteractiveCssMap,
} from '../types/studio';

export const VOID_TAGS = new Set(['img', 'input', 'hr']);

export const CONTAINER_TAGS = new Set([
  'div',
  'section',
  'header',
  'nav',
  'main',
  'footer',
  'article',
  'form',
]);

export const KEYFRAMES_DEFINITIONS: Record<Exclude<AnimationPreset, 'none'>, string> = {
  fadeIn: `@keyframes domFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}`,
  slideUp: `@keyframes domSlideUp {
  from { opacity: 0; transform: translateY(24px); }
  to { opacity: 1; transform: translateY(0); }
}`,
  slideDown: `@keyframes domSlideDown {
  from { opacity: 0; transform: translateY(-24px); }
  to { opacity: 1; transform: translateY(0); }
}`,
  scaleIn: `@keyframes domScaleIn {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}`,
  pulse: `@keyframes domPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.04); }
}`,
  float: `@keyframes domFloat {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-8px); }
}`,
  bounceIn: `@keyframes domBounceIn {
  0% { opacity: 0; transform: scale(0.82); }
  60% { opacity: 1; transform: scale(1.04); }
  100% { opacity: 1; transform: scale(1); }
}`,
  shimmer: `@keyframes domShimmer {
  0% { filter: brightness(1); }
  50% { filter: brightness(1.18); }
  100% { filter: brightness(1); }
}`,
  shake: `@keyframes domShake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}`,
  spin: `@keyframes domSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}`,
};

export const KEYFRAME_NAME_MAP: Record<Exclude<AnimationPreset, 'none'>, string> = {
  fadeIn: 'domFadeIn',
  slideUp: 'domSlideUp',
  slideDown: 'domSlideDown',
  scaleIn: 'domScaleIn',
  pulse: 'domPulse',
  float: 'domFloat',
  bounceIn: 'domBounceIn',
  shimmer: 'domShimmer',
  shake: 'domShake',
  spin: 'domSpin',
};

function camelToKebab(str: string): string {
  return str.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatCssRuleBlock(
  selector: string,
  props: Record<string, string | undefined>
): string {
  const entries = Object.entries(props).filter(
    ([, val]) => val !== undefined && val !== ''
  );
  if (entries.length === 0) return '';

  const lines = entries.map(([key, val]) => `  ${camelToKebab(key)}: ${val};`);
  return `${selector} {\n${lines.join('\n')}\n}`;
}

function collectNodes(nodes: HtmlElementNode[]): HtmlElementNode[] {
  const list: HtmlElementNode[] = [];
  for (const node of nodes) {
    list.push(node);
    if (node.children.length > 0) {
      list.push(...collectNodes(node.children));
    }
  }
  return list;
}

export function sanitizeClassName(raw: string, fallback = 'element'): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `el-${cleaned}` : cleaned;
}

export function generateHtmlMarkup(
  nodes: HtmlElementNode[],
  indent = 2
): string {
  const pad = ' '.repeat(indent);
  const lines: string[] = [];

  for (const node of nodes) {
    const cls = sanitizeClassName(node.className, node.id);
    const attrs: string[] = [`class="${cls}"`];

    if (!node.visible) {
      attrs.push('hidden');
    }

    if (node.tag === 'a' && node.attributes?.href) {
      attrs.push(`href="${escapeHtml(node.attributes.href)}"`);
    }
    if (node.tag === 'input') {
      attrs.push(`type="${escapeHtml(node.attributes?.type || 'text')}"`);
      if (node.attributes?.placeholder) {
        attrs.push(`placeholder="${escapeHtml(node.attributes.placeholder)}"`);
      }
    }
    if (node.tag === 'textarea' && node.attributes?.placeholder) {
      attrs.push(`placeholder="${escapeHtml(node.attributes.placeholder)}"`);
    }
    if (node.tag === 'img') {
      attrs.push(`src="${escapeHtml(node.attributes?.src || '')}"`);
      attrs.push(`alt="${escapeHtml(node.attributes?.alt || node.name)}"`);
    }

    const attrStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';

    if (VOID_TAGS.has(node.tag)) {
      lines.push(`${pad}<${node.tag}${attrStr} />`);
      continue;
    }

    if (node.tag === 'select') {
      const options = (node.attributes?.options || 'Вариант 1, Вариант 2, Вариант 3')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      lines.push(`${pad}<select${attrStr}>`);
      for (const opt of options) {
        lines.push(`${pad}  <option>${escapeHtml(opt)}</option>`);
      }
      lines.push(`${pad}</select>`);
      continue;
    }

    if (node.children.length === 0) {
      const textContent = node.text ? escapeHtml(node.text) : '';
      lines.push(`${pad}<${node.tag}${attrStr}>${textContent}</${node.tag}>`);
    } else {
      lines.push(`${pad}<${node.tag}${attrStr}>`);
      if (node.text) {
        lines.push(`${pad}  ${escapeHtml(node.text)}`);
      }
      lines.push(generateHtmlMarkup(node.children, indent + 2));
      lines.push(`${pad}</${node.tag}>`);
    }
  }

  return lines.join('\n');
}

export function generateFullHtmlDocument(
  nodes: HtmlElementNode[],
  title: string
): string {
  const bodyContent = generateHtmlMarkup(nodes, 4);
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="canvas-root">
${bodyContent}
  </main>
</body>
</html>`;
}

export function generateStylesheet(
  nodes: HtmlElementNode[],
  artboard: CanvasArtboardSettings,
  includeCanvasRoot = true
): string {
  const allNodes = collectNodes(nodes);
  const blocks: string[] = [];
  const usedAnimations = new Set<Exclude<AnimationPreset, 'none'>>();

  if (includeCanvasRoot) {
    blocks.push(`* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: ${artboard.fontFamily};
  background-color: ${artboard.backgroundColor};
  ${artboard.backgroundImage ? `background-image: ${artboard.backgroundImage};` : ''}
}

.canvas-root {
  position: relative;
  width: 100%;
  min-height: ${artboard.minHeight}px;
  padding: ${artboard.padding};
}`);
  }

  const seenClasses = new Set<string>();

  for (const node of allNodes) {
    const cls = sanitizeClassName(node.className, node.id);
    if (seenClasses.has(cls)) continue;
    seenClasses.add(cls);

    const stylePayload: CssStyleMap & { animation?: string } = { ...node.styles };

    if (!node.visible) {
      stylePayload.display = 'none';
    }

    if (node.animation && node.animation.preset !== 'none') {
      const preset = node.animation.preset;
      usedAnimations.add(preset);
      const kfName = KEYFRAME_NAME_MAP[preset];
      const fill = node.animation.iteration === 'infinite' ? '' : ' both';
      stylePayload.animation = `${kfName} ${node.animation.duration}s ${node.animation.timing} ${node.animation.delay}s ${node.animation.iteration}${fill}`;
    }

    const baseRule = formatCssRuleBlock(
      `.${cls}`,
      stylePayload as Record<string, string | undefined>
    );
    if (baseRule) blocks.push(baseRule);

    if (node.hoverStyles) {
      const hoverRule = formatCssRuleBlock(
        `.${cls}:hover`,
        node.hoverStyles as Record<string, string | undefined>
      );
      if (hoverRule) blocks.push(hoverRule);
    }

    if (node.activeStyles) {
      const activeRule = formatCssRuleBlock(
        `.${cls}:active`,
        node.activeStyles as Record<string, string | undefined>
      );
      if (activeRule) blocks.push(activeRule);
    }
  }

  if (usedAnimations.size > 0) {
    blocks.push('/* Анимации (@keyframes) */');
    for (const preset of usedAnimations) {
      blocks.push(KEYFRAMES_DEFINITIONS[preset]);
    }
  }

  return blocks.join('\n\n');
}

export function generateCombinedSingleHtml(
  nodes: HtmlElementNode[],
  artboard: CanvasArtboardSettings,
  title: string
): string {
  const css = generateStylesheet(nodes, artboard, true);
  const bodyContent = generateHtmlMarkup(nodes, 4);
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
${css
  .split('\n')
  .map((l) => `    ${l}`)
  .join('\n')}
  </style>
</head>
<body>
  <main class="canvas-root">
${bodyContent}
  </main>
</body>
</html>`;
}

export function getInlineAnimationStyle(
  node: HtmlElementNode
): { animation?: string } {
  if (!node.animation || node.animation.preset === 'none') {
    return {};
  }
  const kfName = KEYFRAME_NAME_MAP[node.animation.preset];
  const fill = node.animation.iteration === 'infinite' ? '' : ' both';
  return {
    animation: `${kfName} ${node.animation.duration}s ${node.animation.timing} ${node.animation.delay}s ${node.animation.iteration}${fill}`,
  };
}

export function generatePreviewScopedCss(nodes: HtmlElementNode[]): string {
  const allNodes = collectNodes(nodes);
  const blocks: string[] = [];
  const usedAnimations = new Set<Exclude<AnimationPreset, 'none'>>();

  for (const node of allNodes) {
    if (node.animation && node.animation.preset !== 'none') {
      usedAnimations.add(node.animation.preset);
    }
    const selector = `[data-node-id="${node.id}"]`;
    if (node.hoverStyles) {
      const hoverRule = formatCssRuleBlock(
        `${selector}:hover`,
        node.hoverStyles as Record<string, string | undefined>
      );
      if (hoverRule) blocks.push(hoverRule);
    }
    if (node.activeStyles) {
      const activeRule = formatCssRuleBlock(
        `${selector}:active`,
        node.activeStyles as Record<string, string | undefined>
      );
      if (activeRule) blocks.push(activeRule);
    }
  }

  for (const preset of usedAnimations) {
    blocks.push(KEYFRAMES_DEFINITIONS[preset]);
  }

  return blocks.join('\n');
}

export function mergeInteractiveStyles(
  base: CssStyleMap,
  override?: InteractiveCssMap
): CssStyleMap {
  if (!override) return base;
  return { ...base, ...override };
}
