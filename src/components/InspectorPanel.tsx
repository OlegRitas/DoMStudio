import React, { useState } from 'react';
import {
  Palette,
  Sparkles,
  Code2,
  Copy,
  Check,
  RotateCcw,
  Upload,
  Play,
} from 'lucide-react';
import {
  AnimationPreset,
  CanvasArtboardSettings,
  CssStyleMap,
  ElementAnimation,
  HtmlElementNode,
  HtmlTagName,
  InteractiveCssMap,
} from '../types/studio';
import {
  generateCombinedSingleHtml,
  generateFullHtmlDocument,
  generateStylesheet,
  sanitizeClassName,
} from '../utils/cssGenerator';

export type InspectorTab = 'style' | 'motion' | 'code';

interface InspectorPanelProps {
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  selectedNode: HtmlElementNode | null;
  elements: HtmlElementNode[];
  artboard: CanvasArtboardSettings;
  projectTitle: string;
  onUpdateArtboard: (updater: (prev: CanvasArtboardSettings) => CanvasArtboardSettings) => void;
  onUpdateNode: (
    id: string,
    updater: (node: HtmlElementNode) => HtmlElementNode,
    commit?: boolean
  ) => void;
  onReplayAnimation: () => void;
}

const TAG_OPTIONS: HtmlTagName[] = [
  'div',
  'section',
  'header',
  'nav',
  'article',
  'form',
  'h1',
  'h2',
  'h3',
  'p',
  'span',
  'a',
  'button',
  'input',
  'textarea',
  'select',
  'img',
  'hr',
];

const ANIMATION_LABELS: { id: AnimationPreset; label: string }[] = [
  { id: 'none', label: 'Без анимации' },
  { id: 'fadeIn', label: 'Плавное появление (fadeIn)' },
  { id: 'slideUp', label: 'Всплытие снизу (slideUp)' },
  { id: 'slideDown', label: 'Выезд сверху (slideDown)' },
  { id: 'scaleIn', label: 'Масштаб (scaleIn)' },
  { id: 'bounceIn', label: 'Пружина (bounceIn)' },
  { id: 'float', label: 'Парение (float)' },
  { id: 'pulse', label: 'Пульсация (pulse)' },
  { id: 'shimmer', label: 'Перелив яркости (shimmer)' },
  { id: 'shake', label: 'Встряска (shake)' },
  { id: 'spin', label: 'Вращение (spin)' },
];

const GRADIENT_SWATCHES = [
  { label: 'Без градиента', value: '' },
  { label: 'Океан', value: 'linear-gradient(135deg, #2563eb 0%, #06b6d4 100%)' },
  { label: 'Закат', value: 'linear-gradient(135deg, #f97316 0%, #e11d48 100%)' },
  { label: 'Изумруд', value: 'linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)' },
  { label: 'Графит', value: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' },
];

const SHADOW_PRESETS = [
  { label: 'Нет', value: 'none' },
  { label: 'Мягкая', value: '0 8px 24px -8px rgba(0, 0, 0, 0.45)' },
  { label: 'Глубокая', value: '0 20px 45px -12px rgba(0, 0, 0, 0.7)' },
  { label: 'Синее свечение', value: '0 10px 28px -6px rgba(37, 99, 235, 0.6)' },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  activeTab,
  onTabChange,
  selectedNode,
  elements,
  artboard,
  projectTitle,
  onUpdateArtboard,
  onUpdateNode,
  onReplayAnimation,
}) => {
  const [codeView, setCodeView] = useState<'css' | 'html' | 'combined'>('css');
  const [copied, setCopied] = useState(false);

  const updateStyle = (key: keyof CssStyleMap, value: string | undefined) => {
    if (!selectedNode) return;
    onUpdateNode(
      selectedNode.id,
      (n) => {
        const next = { ...n.styles };
        if (value === undefined || value === '') {
          delete next[key];
        } else {
          next[key] = value as never;
        }
        return { ...n, styles: next };
      },
      true
    );
  };

  const updateHoverStyle = (
    key: keyof InteractiveCssMap,
    value: string | undefined
  ) => {
    if (!selectedNode) return;
    onUpdateNode(
      selectedNode.id,
      (n) => {
        const next = { ...(n.hoverStyles || {}) };
        if (value === undefined || value === '') {
          delete next[key];
        } else {
          next[key] = value;
        }
        return {
          ...n,
          styles: {
            ...n.styles,
            transition: n.styles.transition || 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          },
          hoverStyles: next,
        };
      },
      true
    );
  };

  const updateAnimation = (patch: Partial<ElementAnimation>) => {
    if (!selectedNode) return;
    onUpdateNode(
      selectedNode.id,
      (n) => ({
        ...n,
        animation: {
          preset: n.animation?.preset || 'none',
          duration: n.animation?.duration ?? 0.6,
          delay: n.animation?.delay ?? 0,
          timing: n.animation?.timing || 'ease-out',
          iteration: n.animation?.iteration || '1',
          ...patch,
        },
      }),
      true
    );
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedNode) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateNode(
          selectedNode.id,
          (n) => ({
            ...n,
            attributes: { ...n.attributes, src: reader.result as string },
          }),
          true
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const generatedCss = generateStylesheet(elements, artboard, true);
  const generatedHtml = generateFullHtmlDocument(elements, projectTitle);
  const generatedCombined = generateCombinedSingleHtml(
    elements,
    artboard,
    projectTitle
  );

  const displayedCode =
    codeView === 'css'
      ? generatedCss
      : codeView === 'html'
      ? generatedHtml
      : generatedCombined;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <aside className="w-80 bg-[#14161f] border-l border-slate-800/80 flex flex-col shrink-0 h-full overflow-hidden select-none">
      {/* Inspector Tabs */}
      <div className="flex border-b border-slate-800/80 bg-[#11131a]">
        <button
          type="button"
          onClick={() => onTabChange('style')}
          className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'style'
              ? 'border-blue-500 text-slate-100 bg-[#14161f]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Стиль</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange('motion')}
          className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'motion'
              ? 'border-blue-500 text-slate-100 bg-[#14161f]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Анимация</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange('code')}
          className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'code'
              ? 'border-blue-500 text-slate-100 bg-[#14161f]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>CSS / HTML</span>
        </button>
      </div>

      {/* Tab Body */}
      {activeTab === 'code' ? (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="p-2 border-b border-slate-800/80 bg-[#161924] flex items-center justify-between gap-2">
            <div className="flex items-center bg-[#0b0d12] rounded-lg p-0.5 border border-slate-800">
              <button
                type="button"
                onClick={() => setCodeView('css')}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                  codeView === 'css'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                styles.css
              </button>
              <button
                type="button"
                onClick={() => setCodeView('html')}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                  codeView === 'html'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                index.html
              </button>
              <button
                type="button"
                onClick={() => setCodeView('combined')}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                  codeView === 'combined'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Всё вместе
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Готово</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Копия</span>
                </>
              )}
            </button>
          </div>

          <pre className="flex-1 overflow-auto p-3 text-[11px] leading-relaxed font-mono text-slate-300 bg-[#0b0d12] select-text">
            <code>{displayedCode}</code>
          </pre>
        </div>
      ) : !selectedNode ? (
        /* Artboard / Page Body Settings */
        <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
          <div>
            <h3 className="text-xs font-semibold text-slate-100 mb-1">
              Свойства холста (.canvas-root)
            </h3>
            <p className="text-[11px] text-slate-400">
              Кликните на любой HTML-элемент или выберите слой слева для редактирования его CSS.
            </p>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Цвет фона страницы</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={artboard.backgroundColor}
                  onChange={(e) =>
                    onUpdateArtboard((prev) => ({
                      ...prev,
                      backgroundColor: e.target.value,
                    }))
                  }
                  className="w-8 h-8 rounded bg-transparent border border-slate-700 cursor-pointer"
                />
                <input
                  type="text"
                  value={artboard.backgroundColor}
                  onChange={(e) =>
                    onUpdateArtboard((prev) => ({
                      ...prev,
                      backgroundColor: e.target.value,
                    }))
                  }
                  className="flex-1 bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs font-mono text-slate-200 outline-none focus:border-blue-500"
                />
              </div>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Минимальная высота (px)</span>
              <input
                type="number"
                value={artboard.minHeight}
                min={320}
                max={2400}
                onChange={(e) =>
                  onUpdateArtboard((prev) => ({
                    ...prev,
                    minHeight: Number(e.target.value) || 680,
                  }))
                }
                className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-200 outline-none focus:border-blue-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Внутренние отступы (padding)</span>
              <input
                type="text"
                value={artboard.padding}
                onChange={(e) =>
                  onUpdateArtboard((prev) => ({ ...prev, padding: e.target.value }))
                }
                className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs font-mono text-slate-200 outline-none focus:border-blue-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Базовый шрифт</span>
              <select
                value={artboard.fontFamily}
                onChange={(e) =>
                  onUpdateArtboard((prev) => ({ ...prev, fontFamily: e.target.value }))
                }
                className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-blue-500"
              >
                <option value="'Plus Jakarta Sans', sans-serif">Plus Jakarta Sans</option>
                <option value="'Outfit', sans-serif">Outfit</option>
                <option value="'Manrope', sans-serif">Manrope</option>
                <option value="'Playfair Display', serif">Playfair Display</option>
                <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
              </select>
            </label>
          </div>
        </div>
      ) : activeTab === 'motion' ? (
        /* States & Animations Tab */
        <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
          {/* Hover State */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-100">
                Эффект при наведении (:hover)
              </h4>
              <button
                type="button"
                onClick={() =>
                  onUpdateNode(
                    selectedNode.id,
                    (n) => ({ ...n, hoverStyles: undefined }),
                    true
                  )
                }
                className="text-[11px] text-slate-400 hover:text-slate-200"
              >
                Сбросить
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Фон :hover</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={selectedNode.hoverStyles?.backgroundColor || '#1d4ed8'}
                    onChange={(e) =>
                      updateHoverStyle('backgroundColor', e.target.value)
                    }
                    className="w-7 h-7 rounded bg-transparent border border-slate-700 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    placeholder="— "
                    value={selectedNode.hoverStyles?.backgroundColor || ''}
                    onChange={(e) =>
                      updateHoverStyle('backgroundColor', e.target.value)
                    }
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded px-2 py-1 text-[11px] font-mono text-slate-200 outline-none"
                  />
                </div>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Текст :hover</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={selectedNode.hoverStyles?.color || '#ffffff'}
                    onChange={(e) => updateHoverStyle('color', e.target.value)}
                    className="w-7 h-7 rounded bg-transparent border border-slate-700 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    placeholder="—"
                    value={selectedNode.hoverStyles?.color || ''}
                    onChange={(e) => updateHoverStyle('color', e.target.value)}
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded px-2 py-1 text-[11px] font-mono text-slate-200 outline-none"
                  />
                </div>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Движение / масштаб (:hover transform)</span>
              <select
                value={selectedNode.hoverStyles?.transform || ''}
                onChange={(e) => updateHoverStyle('transform', e.target.value)}
                className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-blue-500"
              >
                <option value="">Без сдвига</option>
                <option value="translateY(-2px)">Приподнять (-2px)</option>
                <option value="translateY(-4px)">Приподнять сильнее (-4px)</option>
                <option value="scale(1.03)">Увеличить (1.03x)</option>
                <option value="scale(1.07)">Увеличить (1.07x)</option>
                <option value="scale(0.97)">Сжать (0.97x)</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Цвет рамки (:hover)</span>
              <input
                type="text"
                placeholder="#3b82f6"
                value={selectedNode.hoverStyles?.borderColor || ''}
                onChange={(e) => updateHoverStyle('borderColor', e.target.value)}
                className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs font-mono text-slate-200 outline-none focus:border-blue-500"
              />
            </label>
          </div>

          {/* Keyframe Animations */}
          <div className="space-y-3 pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-100">
                CSS Анимация (@keyframes)
              </h4>
              <button
                type="button"
                onClick={onReplayAnimation}
                className="px-2 py-1 rounded bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 text-[11px] font-medium flex items-center gap-1 transition-colors"
              >
                <Play className="w-3 h-3" />
                <span>Проиграть</span>
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Тип анимации</span>
              <select
                value={selectedNode.animation?.preset || 'none'}
                onChange={(e) =>
                  updateAnimation({ preset: e.target.value as AnimationPreset })
                }
                className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-blue-500"
              >
                {ANIMATION_LABELS.map((anim) => (
                  <option key={anim.id} value={anim.id}>
                    {anim.label}
                  </option>
                ))}
              </select>
            </label>

            {selectedNode.animation && selectedNode.animation.preset !== 'none' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">Длительность (с)</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0.1}
                      max={20}
                      value={selectedNode.animation.duration}
                      onChange={(e) =>
                        updateAnimation({
                          duration: Math.max(0.1, Number(e.target.value) || 0.6),
                        })
                      }
                      className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-200 outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">Задержка (с)</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={10}
                      value={selectedNode.animation.delay}
                      onChange={(e) =>
                        updateAnimation({
                          delay: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-200 outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">Повторения</span>
                    <select
                      value={selectedNode.animation.iteration}
                      onChange={(e) =>
                        updateAnimation({
                          iteration: e.target.value as ElementAnimation['iteration'],
                        })
                      }
                      className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs text-slate-200 outline-none"
                    >
                      <option value="1">1 раз</option>
                      <option value="2">2 раза</option>
                      <option value="infinite">Бесконечно</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">Плавность</span>
                    <select
                      value={selectedNode.animation.timing}
                      onChange={(e) =>
                        updateAnimation({
                          timing: e.target.value as ElementAnimation['timing'],
                        })
                      }
                      className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs text-slate-200 outline-none"
                    >
                      <option value="ease-out">ease-out</option>
                      <option value="ease-in-out">ease-in-out</option>
                      <option value="linear">linear</option>
                      <option value="cubic-bezier(0.16, 1, 0.3, 1)">spring</option>
                    </select>
                  </label>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Style Tab for Selected Node */
        <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
          {/* HTML Tag & Identity */}
          <section className="space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-100">
              HTML-элемент и класс
            </h4>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">HTML тег</span>
                <select
                  value={selectedNode.tag}
                  onChange={(e) =>
                    onUpdateNode(
                      selectedNode.id,
                      (n) => ({ ...n, tag: e.target.value as HtmlTagName }),
                      true
                    )
                  }
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs font-mono text-slate-200 outline-none focus:border-blue-500"
                >
                  {TAG_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      &lt;{t}&gt;
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">CSS класс</span>
                <input
                  type="text"
                  value={selectedNode.className}
                  onChange={(e) =>
                    onUpdateNode(
                      selectedNode.id,
                      (n) => ({
                        ...n,
                        className: sanitizeClassName(e.target.value, 'box'),
                      }),
                      true
                    )
                  }
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs font-mono text-blue-300 outline-none focus:border-blue-500"
                />
              </label>
            </div>

            {selectedNode.tag !== 'img' &&
              selectedNode.tag !== 'input' &&
              selectedNode.tag !== 'textarea' &&
              selectedNode.tag !== 'select' &&
              selectedNode.tag !== 'hr' && (
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Текст внутри</span>
                  <textarea
                    rows={2}
                    value={selectedNode.text || ''}
                    onChange={(e) =>
                      onUpdateNode(
                        selectedNode.id,
                        (n) => ({ ...n, text: e.target.value }),
                        true
                      )
                    }
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-blue-500 resize-y"
                  />
                </label>
              )}

            {(selectedNode.tag === 'input' || selectedNode.tag === 'textarea') && (
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Подсказка (placeholder)</span>
                  <input
                    type="text"
                    value={selectedNode.attributes?.placeholder || ''}
                    onChange={(e) =>
                      onUpdateNode(
                        selectedNode.id,
                        (n) => ({
                          ...n,
                          attributes: { ...n.attributes, placeholder: e.target.value },
                        }),
                        true
                      )
                    }
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs text-slate-200 outline-none"
                  />
                </label>
                {selectedNode.tag === 'input' && (
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">Тип (type)</span>
                    <select
                      value={selectedNode.attributes?.type || 'text'}
                      onChange={(e) =>
                        onUpdateNode(
                          selectedNode.id,
                          (n) => ({
                            ...n,
                            attributes: { ...n.attributes, type: e.target.value },
                          }),
                          true
                        )
                      }
                      className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs text-slate-200 outline-none"
                    >
                      <option value="text">text</option>
                      <option value="email">email</option>
                      <option value="password">password</option>
                      <option value="number">number</option>
                      <option value="search">search</option>
                    </select>
                  </label>
                )}
              </div>
            )}

            {selectedNode.tag === 'select' && (
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">
                  Пункты списка (через запятую)
                </span>
                <input
                  type="text"
                  value={selectedNode.attributes?.options || ''}
                  onChange={(e) =>
                    onUpdateNode(
                      selectedNode.id,
                      (n) => ({
                        ...n,
                        attributes: { ...n.attributes, options: e.target.value },
                      }),
                      true
                    )
                  }
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs text-slate-200 outline-none"
                />
              </label>
            )}

            {selectedNode.tag === 'a' && (
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Ссылка (href)</span>
                <input
                  type="text"
                  value={selectedNode.attributes?.href || '#'}
                  onChange={(e) =>
                    onUpdateNode(
                      selectedNode.id,
                      (n) => ({
                        ...n,
                        attributes: { ...n.attributes, href: e.target.value },
                      }),
                      true
                    )
                  }
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs font-mono text-slate-200 outline-none"
                />
              </label>
            )}

            {selectedNode.tag === 'img' && (
              <div className="space-y-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">URL изображения</span>
                  <input
                    type="text"
                    value={selectedNode.attributes?.src || ''}
                    onChange={(e) =>
                      onUpdateNode(
                        selectedNode.id,
                        (n) => ({
                          ...n,
                          attributes: { ...n.attributes, src: e.target.value },
                        }),
                        true
                      )
                    }
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs font-mono text-slate-200 outline-none"
                  />
                </label>
                <label className="flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Загрузить картинку с ПК</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </section>

          {/* Layout & Positioning */}
          <section className="space-y-2.5 pt-4 border-t border-slate-800/80">
            <h4 className="text-xs font-semibold text-slate-100">
              Макет, позиция и размеры
            </h4>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">display</span>
                <select
                  value={selectedNode.styles.display || 'block'}
                  onChange={(e) => updateStyle('display', e.target.value)}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs font-mono text-slate-200 outline-none"
                >
                  <option value="block">block</option>
                  <option value="flex">flex</option>
                  <option value="grid">grid</option>
                  <option value="inline-flex">inline-flex</option>
                  <option value="inline-block">inline-block</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">position</span>
                <select
                  value={selectedNode.styles.position || 'relative'}
                  onChange={(e) =>
                    updateStyle(
                      'position',
                      e.target.value as CssStyleMap['position']
                    )
                  }
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1.5 text-xs font-mono text-slate-200 outline-none"
                >
                  <option value="relative">relative (в потоке)</option>
                  <option value="absolute">absolute (свободно)</option>
                  <option value="static">static</option>
                </select>
              </label>
            </div>

            {selectedNode.styles.position === 'absolute' && (
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">X (left)</span>
                  <input
                    type="text"
                    value={selectedNode.styles.left || '0px'}
                    onChange={(e) => updateStyle('left', e.target.value)}
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1 text-xs font-mono tabular-nums text-slate-200 outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Y (top)</span>
                  <input
                    type="text"
                    value={selectedNode.styles.top || '0px'}
                    onChange={(e) => updateStyle('top', e.target.value)}
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1 text-xs font-mono tabular-nums text-slate-200 outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">z-index</span>
                  <input
                    type="number"
                    value={selectedNode.styles.zIndex || '1'}
                    onChange={(e) => updateStyle('zIndex', e.target.value)}
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1 text-xs font-mono tabular-nums text-slate-200 outline-none"
                  />
                </label>
              </div>
            )}

            {(selectedNode.styles.display === 'flex' ||
              selectedNode.styles.display === 'inline-flex') && (
              <div className="p-2.5 rounded-lg bg-[#0e1118] border border-slate-800/90 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">Направление</span>
                    <select
                      value={selectedNode.styles.flexDirection || 'row'}
                      onChange={(e) =>
                        updateStyle(
                          'flexDirection',
                          e.target.value as CssStyleMap['flexDirection']
                        )
                      }
                      className="w-full bg-[#14161f] border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 outline-none"
                    >
                      <option value="row">Ряд (row)</option>
                      <option value="column">Колонка (column)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">Отступ (gap)</span>
                    <input
                      type="text"
                      value={selectedNode.styles.gap || '12px'}
                      onChange={(e) => updateStyle('gap', e.target.value)}
                      className="w-full bg-[#14161f] border border-slate-800 rounded px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">justify</span>
                    <select
                      value={selectedNode.styles.justifyContent || 'flex-start'}
                      onChange={(e) =>
                        updateStyle(
                          'justifyContent',
                          e.target.value as CssStyleMap['justifyContent']
                        )
                      }
                      className="w-full bg-[#14161f] border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-200 outline-none"
                    >
                      <option value="flex-start">start</option>
                      <option value="center">center</option>
                      <option value="flex-end">end</option>
                      <option value="space-between">space-between</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">align</span>
                    <select
                      value={selectedNode.styles.alignItems || 'stretch'}
                      onChange={(e) =>
                        updateStyle(
                          'alignItems',
                          e.target.value as CssStyleMap['alignItems']
                        )
                      }
                      className="w-full bg-[#14161f] border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-200 outline-none"
                    >
                      <option value="stretch">stretch</option>
                      <option value="flex-start">start</option>
                      <option value="center">center</option>
                      <option value="flex-end">end</option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            {selectedNode.styles.display === 'grid' && (
              <div className="p-2.5 rounded-lg bg-[#0e1118] border border-slate-800/90 grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Колонки</span>
                  <select
                    value={
                      selectedNode.styles.gridTemplateColumns || 'repeat(2, 1fr)'
                    }
                    onChange={(e) =>
                      updateStyle('gridTemplateColumns', e.target.value)
                    }
                    className="w-full bg-[#14161f] border border-slate-800 rounded px-2 py-1 text-[11px] font-mono text-slate-200 outline-none"
                  >
                    <option value="1fr">1 колонка</option>
                    <option value="repeat(2, 1fr)">2 колонки</option>
                    <option value="repeat(3, 1fr)">3 колонки</option>
                    <option value="repeat(4, 1fr)">4 колонки</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">gap</span>
                  <input
                    type="text"
                    value={selectedNode.styles.gap || '16px'}
                    onChange={(e) => updateStyle('gap', e.target.value)}
                    className="w-full bg-[#14161f] border border-slate-800 rounded px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Ширина (width)</span>
                <input
                  type="text"
                  placeholder="auto"
                  value={selectedNode.styles.width || ''}
                  onChange={(e) => updateStyle('width', e.target.value)}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Высота (height)</span>
                <input
                  type="text"
                  placeholder="auto"
                  value={selectedNode.styles.height || ''}
                  onChange={(e) => updateStyle('height', e.target.value)}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Внутр. отступ (padding)</span>
                <input
                  type="text"
                  placeholder="0px"
                  value={selectedNode.styles.padding || ''}
                  onChange={(e) => updateStyle('padding', e.target.value)}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Внеш. отступ (margin)</span>
                <input
                  type="text"
                  placeholder="0px"
                  value={selectedNode.styles.margin || ''}
                  onChange={(e) => updateStyle('margin', e.target.value)}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded-md px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                />
              </label>
            </div>
          </section>

          {/* Appearance & Colors */}
          <section className="space-y-2.5 pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-100">
                Заливка, рамка и тень
              </h4>
              {selectedNode.styles.backgroundColor && (
                <button
                  type="button"
                  onClick={() => updateStyle('backgroundColor', undefined)}
                  title="Убрать заливку"
                  className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Цвет фона</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={
                      selectedNode.styles.backgroundColor?.startsWith('#')
                        ? selectedNode.styles.backgroundColor
                        : '#1e293b'
                    }
                    onChange={(e) => {
                      updateStyle('backgroundImage', undefined);
                      updateStyle('backgroundColor', e.target.value);
                    }}
                    className="w-7 h-7 rounded bg-transparent border border-slate-700 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    placeholder="transparent"
                    value={selectedNode.styles.backgroundColor || ''}
                    onChange={(e) => updateStyle('backgroundColor', e.target.value)}
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded px-2 py-1 text-[11px] font-mono text-slate-200 outline-none"
                  />
                </div>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Скругление</span>
                <input
                  type="text"
                  placeholder="0px"
                  value={selectedNode.styles.borderRadius || ''}
                  onChange={(e) => updateStyle('borderRadius', e.target.value)}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded px-2 py-1.5 text-xs font-mono text-slate-200 outline-none"
                />
              </label>
            </div>

            {/* Gradient Swatches */}
            <div className="space-y-1">
              <span className="text-[11px] text-slate-400">Градиент фона</span>
              <div className="flex items-center gap-1.5">
                {GRADIENT_SWATCHES.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    title={g.label}
                    onClick={() => updateStyle('backgroundImage', g.value || undefined)}
                    style={{
                      backgroundImage: g.value || undefined,
                      backgroundColor: g.value ? undefined : '#0b0d12',
                    }}
                    className={`w-7 h-7 rounded-md border transition-transform hover:scale-105 ${
                      (selectedNode.styles.backgroundImage || '') === g.value
                        ? 'border-blue-400 ring-1 ring-blue-400'
                        : 'border-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Рамка (px)</span>
                <input
                  type="text"
                  placeholder="1px"
                  value={selectedNode.styles.borderWidth || ''}
                  onChange={(e) => {
                    updateStyle('borderWidth', e.target.value);
                    if (!selectedNode.styles.borderStyle || selectedNode.styles.borderStyle === 'none') {
                      updateStyle('borderStyle', 'solid');
                    }
                  }}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Стиль</span>
                <select
                  value={selectedNode.styles.borderStyle || 'none'}
                  onChange={(e) =>
                    updateStyle(
                      'borderStyle',
                      e.target.value as CssStyleMap['borderStyle']
                    )
                  }
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded px-1.5 py-1 text-xs text-slate-200 outline-none"
                >
                  <option value="none">нет</option>
                  <option value="solid">solid</option>
                  <option value="dashed">dashed</option>
                  <option value="dotted">dotted</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Цвет</span>
                <input
                  type="color"
                  value={selectedNode.styles.borderColor || '#334155'}
                  onChange={(e) => updateStyle('borderColor', e.target.value)}
                  className="w-full h-7 rounded bg-transparent border border-slate-700 cursor-pointer"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Тень (box-shadow)</span>
                <select
                  value={selectedNode.styles.boxShadow || 'none'}
                  onChange={(e) =>
                    updateStyle(
                      'boxShadow',
                      e.target.value === 'none' ? undefined : e.target.value
                    )
                  }
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded px-2 py-1.5 text-xs text-slate-200 outline-none"
                >
                  {SHADOW_PRESETS.map((s) => (
                    <option key={s.label} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Прозрачность</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={Number(selectedNode.styles.opacity ?? 1)}
                  onChange={(e) => updateStyle('opacity', e.target.value)}
                  className="w-full accent-blue-500 mt-2"
                />
              </label>
            </div>
          </section>

          {/* Typography */}
          <section className="space-y-2.5 pt-4 border-t border-slate-800/80 pb-4">
            <h4 className="text-xs font-semibold text-slate-100">Типографика</h4>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Шрифт</span>
                <select
                  value={selectedNode.styles.fontFamily || ''}
                  onChange={(e) => updateStyle('fontFamily', e.target.value)}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded px-2 py-1.5 text-xs text-slate-200 outline-none"
                >
                  <option value="">По умолчанию</option>
                  <option value="'Plus Jakarta Sans', sans-serif">Plus Jakarta</option>
                  <option value="'Outfit', sans-serif">Outfit</option>
                  <option value="'Manrope', sans-serif">Manrope</option>
                  <option value="'Playfair Display', serif">Playfair Serif</option>
                  <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Цвет текста</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={selectedNode.styles.color || '#f8fafc'}
                    onChange={(e) => updateStyle('color', e.target.value)}
                    className="w-7 h-7 rounded bg-transparent border border-slate-700 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={selectedNode.styles.color || '#f8fafc'}
                    onChange={(e) => updateStyle('color', e.target.value)}
                    className="w-full bg-[#0b0d12] border border-slate-800 rounded px-2 py-1 text-[11px] font-mono text-slate-200 outline-none"
                  />
                </div>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Размер</span>
                <input
                  type="text"
                  placeholder="14px"
                  value={selectedNode.styles.fontSize || ''}
                  onChange={(e) => updateStyle('fontSize', e.target.value)}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Жирность</span>
                <select
                  value={selectedNode.styles.fontWeight || '400'}
                  onChange={(e) => updateStyle('fontWeight', e.target.value)}
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded px-1.5 py-1 text-xs font-mono text-slate-200 outline-none"
                >
                  <option value="400">400</option>
                  <option value="500">500</option>
                  <option value="600">600</option>
                  <option value="700">700</option>
                  <option value="800">800</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Выравнивание</span>
                <select
                  value={selectedNode.styles.textAlign || 'left'}
                  onChange={(e) =>
                    updateStyle(
                      'textAlign',
                      e.target.value as CssStyleMap['textAlign']
                    )
                  }
                  className="w-full bg-[#0b0d12] border border-slate-800 rounded px-1.5 py-1 text-xs text-slate-200 outline-none"
                >
                  <option value="left">Слева</option>
                  <option value="center">Центр</option>
                  <option value="right">Справа</option>
                </select>
              </label>
            </div>
          </section>
        </div>
      )}
    </aside>
  );
};
