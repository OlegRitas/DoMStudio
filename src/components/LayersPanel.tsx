import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  Layers,
  Shapes,
  FolderPlus,
} from 'lucide-react';
import { HtmlElementNode } from '../types/studio';
import { CONTAINER_TAGS } from '../utils/cssGenerator';
import { ELEMENT_PRESETS, ElementPresetItem } from '../data/presets';

interface LayersPanelProps {
  elements: HtmlElementNode[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onMoveSibling: (id: string, dir: 'up' | 'down') => void;
  onInsertPreset: (preset: ElementPresetItem, targetParentId: string | null) => void;
  onNestSelectedIntoContainer: (id: string) => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  elements,
  selectedId,
  onSelect,
  onToggleVisibility,
  onToggleLock,
  onRename,
  onDuplicate,
  onDelete,
  onMoveSibling,
  onInsertPreset,
  onNestSelectedIntoContainer,
}) => {
  const [activeTab, setActiveTab] = useState<'layers' | 'elements'>('layers');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | 'base' | 'interactive' | 'media' | 'sections'
  >('all');

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const startRename = (node: HtmlElementNode) => {
    setEditingId(node.id);
    setEditingValue(node.name);
  };

  const commitRename = () => {
    if (editingId && editingValue.trim()) {
      onRename(editingId, editingValue.trim());
    }
    setEditingId(null);
  };

  // Determine target parent if user clicks an element from the library
  const findSelectedContainerId = (
    nodes: HtmlElementNode[],
    targetId: string | null
  ): string | null => {
    if (!targetId) return null;
    for (const n of nodes) {
      if (n.id === targetId) {
        return CONTAINER_TAGS.has(n.tag) ? n.id : null;
      }
      const childMatch = findSelectedContainerId(n.children, targetId);
      if (childMatch) return childMatch;
    }
    return null;
  };

  const targetContainerId = findSelectedContainerId(elements, selectedId);

  const renderTree = (nodes: HtmlElementNode[], depth = 0) => {
    return nodes.map((node) => {
      const isSelected = node.id === selectedId;
      const isContainer = CONTAINER_TAGS.has(node.tag);
      const hasChildren = node.children.length > 0;
      const isCollapsed = !!collapsed[node.id];

      return (
        <div key={node.id}>
          <div
            onClick={() => onSelect(node.id)}
            style={{ paddingLeft: `${8 + depth * 14}px` }}
            className={`group flex items-center justify-between pr-1.5 py-1.5 text-xs cursor-pointer border-b border-slate-800/40 transition-colors ${
              isSelected
                ? 'bg-blue-600/20 text-blue-100'
                : 'text-slate-300 hover:bg-slate-800/50'
            } ${!node.visible ? 'opacity-45' : ''}`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {isContainer || hasChildren ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCollapse(node.id);
                  }}
                  className="w-4 h-4 flex items-center justify-center text-slate-500 hover:text-slate-200 shrink-0"
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
              ) : (
                <span className="w-4 shrink-0" />
              )}

              <span
                className={`font-mono text-[10px] px-1 py-0.5 rounded shrink-0 ${
                  isContainer
                    ? 'bg-indigo-500/15 text-indigo-300'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {node.tag}
              </span>

              {editingId === node.id ? (
                <input
                  type="text"
                  autoFocus
                  value={editingValue}
                  onChange={(e) => setEditingValue(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename();
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-slate-900 text-slate-100 text-xs px-1 py-0.5 rounded border border-blue-500 outline-none w-full min-w-0"
                />
              ) : (
                <span
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    startRename(node);
                  }}
                  title="Двойной клик для переименования слоя"
                  className="truncate font-medium"
                >
                  {node.name}
                </span>
              )}
            </div>

            <div className="flex items-center gap-0.5 shrink-0 ml-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleVisibility(node.id);
                }}
                title={node.visible ? 'Скрыть слой' : 'Показать слой'}
                className="p-1 text-slate-500 hover:text-slate-200 rounded"
              >
                {node.visible ? (
                  <Eye className="w-3 h-3" />
                ) : (
                  <EyeOff className="w-3 h-3 text-amber-400" />
                )}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLock(node.id);
                }}
                title={node.locked ? 'Разблокировать' : 'Заблокировать'}
                className="p-1 text-slate-500 hover:text-slate-200 rounded"
              >
                {node.locked ? (
                  <Lock className="w-3 h-3 text-amber-400" />
                ) : (
                  <Unlock className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </button>
            </div>
          </div>

          {!isCollapsed && hasChildren && (
            <div>{renderTree(node.children, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  const filteredPresets =
    categoryFilter === 'all'
      ? ELEMENT_PRESETS
      : ELEMENT_PRESETS.filter((p) => p.category === categoryFilter);

  return (
    <aside className="w-64 bg-[#14161f] border-r border-slate-800/80 flex flex-col shrink-0 select-none h-full overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-slate-800/80 bg-[#11131a]">
        <button
          type="button"
          onClick={() => setActiveTab('layers')}
          className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'layers'
              ? 'border-blue-500 text-slate-100 bg-[#14161f]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Слои HTML</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('elements')}
          className={`flex-1 py-2.5 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'elements'
              ? 'border-blue-500 text-slate-100 bg-[#14161f]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Shapes className="w-3.5 h-3.5" />
          <span>Элементы</span>
        </button>
      </div>

      {activeTab === 'layers' ? (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Layer Quick Toolbar */}
          <div className="px-2.5 py-2 border-b border-slate-800/80 flex items-center justify-between gap-1 bg-[#161924]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!selectedId}
                onClick={() => selectedId && onMoveSibling(selectedId, 'up')}
                title="Переместить слой выше"
                className="p-1.5 rounded bg-slate-800/70 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!selectedId}
                onClick={() => selectedId && onMoveSibling(selectedId, 'down')}
                title="Переместить слой ниже"
                className="p-1.5 rounded bg-slate-800/70 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!selectedId}
                onClick={() => selectedId && onNestSelectedIntoContainer(selectedId)}
                title="Обернуть в новый <div> слой"
                className="p-1.5 rounded bg-slate-800/70 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!selectedId}
                onClick={() => selectedId && onDuplicate(selectedId)}
                title="Дублировать слой (Ctrl+D)"
                className="p-1.5 rounded bg-slate-800/70 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!selectedId}
                onClick={() => selectedId && onDelete(selectedId)}
                title="Удалить слой (Del)"
                className="p-1.5 rounded bg-slate-800/70 hover:bg-red-900/60 hover:text-red-300 text-slate-300 disabled:opacity-30 disabled:pointer-events-none"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Root Body Indicator */}
          <div
            onClick={() => onSelect(null)}
            className={`px-3 py-1.5 text-[11px] font-mono border-b border-slate-800/60 cursor-pointer flex items-center justify-between ${
              selectedId === null
                ? 'bg-blue-600/15 text-blue-300'
                : 'text-slate-400 hover:bg-slate-800/40'
            }`}
          >
            <span>&lt;main class="canvas-root"&gt;</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab('elements');
              }}
              title="Добавить элемент"
              className="text-blue-400 hover:text-blue-300 flex items-center gap-0.5 font-sans"
            >
              <Plus className="w-3 h-3" />
              <span>Добавить</span>
            </button>
          </div>

          {/* Layers Tree */}
          <div className="flex-1 overflow-y-auto">
            {elements.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500 space-y-3">
                <p>На холсте пока нет HTML-слоёв.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('elements')}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs transition-colors"
                >
                  Выбрать элемент
                </button>
              </div>
            ) : (
              renderTree(elements)
            )}
          </div>

          <div className="px-3 py-2 border-t border-slate-800/80 bg-[#11131a] text-[11px] text-slate-500">
            {targetContainerId
              ? 'Новый элемент вложится в выбранный контейнер'
              : 'Двойной клик по слою — переименовать'}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Category Filter */}
          <div className="p-2 border-b border-slate-800/80 flex flex-wrap gap-1 bg-[#161924]">
            {[
              { id: 'all', label: 'Все' },
              { id: 'base', label: 'База' },
              { id: 'interactive', label: 'Кнопки/Формы' },
              { id: 'media', label: 'Медиа' },
              { id: 'sections', label: 'Готовые' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setCategoryFilter(
                    cat.id as 'all' | 'base' | 'interactive' | 'media' | 'sections'
                  )
                }
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === cat.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {targetContainerId && (
              <div className="px-2.5 py-1.5 rounded-lg bg-blue-600/10 border border-blue-500/30 text-[11px] text-blue-300">
                Вставка внутрь выбранного контейнера
              </div>
            )}

            {filteredPresets.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => onInsertPreset(preset, targetContainerId)}
                className="w-full text-left p-2.5 rounded-xl bg-[#191c27] hover:bg-[#202534] border border-slate-800/90 hover:border-blue-500/40 transition-colors group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100 group-hover:text-blue-300 transition-colors">
                    {preset.label}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded">
                    &lt;{preset.tag}&gt;
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                  {preset.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
