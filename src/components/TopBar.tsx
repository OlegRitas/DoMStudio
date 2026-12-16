import React, { useState } from 'react';
import {
  Undo2,
  Redo2,
  Monitor,
  Tablet,
  Smartphone,
  Play,
  Pencil,
  Grid,
  Download,
  LayoutTemplate,
  ChevronDown,
  FileCode2,
} from 'lucide-react';
import { StudioProject, ViewportPreset } from '../types/studio';
import { STARTER_TEMPLATES } from '../data/presets';

interface TopBarProps {
  projectTitle: string;
  onRenameProject: (title: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  viewport: ViewportPreset;
  onViewportChange: (v: ViewportPreset) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  isPreviewMode: boolean;
  onTogglePreviewMode: () => void;
  onLoadTemplate: (tpl: StudioProject) => void;
  onDownloadHtml: () => void;
  onDownloadSeparate: () => void;
  onOpenCodeTab: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  projectTitle,
  onRenameProject,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  viewport,
  onViewportChange,
  zoom,
  onZoomChange,
  showGrid,
  onToggleGrid,
  isPreviewMode,
  onTogglePreviewMode,
  onLoadTemplate,
  onDownloadHtml,
  onDownloadSeparate,
  onOpenCodeTab,
}) => {
  const [tplOpen, setTplOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <header className="h-12 bg-[#11131a] border-b border-slate-800/80 px-3 flex items-center justify-between gap-4 select-none shrink-0 z-30">
      {/* Left: Brand & Project Title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center text-white font-bold text-xs tracking-tight shadow-sm">
            DS
          </div>
          <span className="font-semibold text-sm tracking-tight text-slate-100 whitespace-nowrap">
            DOMStudio
          </span>
        </div>

        <span className="text-slate-700 text-sm" aria-hidden="true">
          /
        </span>

        <input
          type="text"
          value={projectTitle}
          onChange={(e) => onRenameProject(e.target.value)}
          aria-label="Название проекта"
          className="bg-transparent hover:bg-slate-800/50 focus:bg-slate-800/80 text-xs font-medium text-slate-200 px-2 py-1 rounded border border-transparent focus:border-slate-700 outline-none w-36 sm:w-44 truncate transition-colors"
        />

        <div className="hidden md:flex items-center gap-1 ml-1 border-l border-slate-800 pl-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Отменить (Ctrl+Z)"
            className="p-1.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Повторить (Ctrl+Y)"
            className="p-1.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center: Viewport & Zoom Controls */}
      <div className="flex items-center gap-2">
        <div className="flex items-center bg-[#0b0d12] border border-slate-800 rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => onViewportChange('desktop')}
            title="Десктоп (1120px)"
            className={`px-2 py-1 rounded-md text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              viewport === 'desktop'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">ПК</span>
          </button>
          <button
            type="button"
            onClick={() => onViewportChange('tablet')}
            title="Планшет (768px)"
            className={`px-2 py-1 rounded-md text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              viewport === 'tablet'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Планшет</span>
          </button>
          <button
            type="button"
            onClick={() => onViewportChange('mobile')}
            title="Мобильный (390px)"
            className={`px-2 py-1 rounded-md text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              viewport === 'mobile'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Телефон</span>
          </button>
        </div>

        <select
          aria-label="Масштаб холста"
          value={zoom}
          onChange={(e) => onZoomChange(Number(e.target.value))}
          className="bg-[#0b0d12] border border-slate-800 rounded-lg px-2 py-1 text-xs font-mono tabular-nums text-slate-300 outline-none hover:border-slate-700"
        >
          <option value={0.5}>50%</option>
          <option value={0.75}>75%</option>
          <option value={1}>100%</option>
          <option value={1.25}>125%</option>
        </select>

        <button
          type="button"
          onClick={onToggleGrid}
          title="Показать / скрыть сетку макета"
          className={`p-1.5 rounded-lg border text-xs transition-colors ${
            showGrid
              ? 'bg-blue-600/15 border-blue-500/40 text-blue-400'
              : 'bg-[#0b0d12] border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Grid className="w-4 h-4" />
        </button>
      </div>

      {/* Right: Templates, Preview Toggle, Export */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Templates dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setTplOpen((o) => !o);
              setExportOpen(false);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#181b25] hover:bg-[#1f2431] border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-slate-400" />
            <span>Шаблоны</span>
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>

          {tplOpen && (
            <div className="absolute right-0 mt-1.5 w-60 bg-[#151822] border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50">
              {STARTER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onLoadTemplate(tpl);
                    setTplOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800/70 transition-colors flex items-center justify-between"
                >
                  <span>{tpl.title}</span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {tpl.rootElements.length} сл.
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Live Preview vs Edit Mode */}
        <button
          type="button"
          onClick={onTogglePreviewMode}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
            isPreviewMode
              ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
              : 'bg-[#181b25] hover:bg-[#1f2431] border-slate-800 text-slate-200'
          }`}
        >
          {isPreviewMode ? (
            <>
              <Pencil className="w-3.5 h-3.5" />
              <span>Редактор</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>Живой тест</span>
            </>
          )}
        </button>

        {/* View Code */}
        <button
          type="button"
          onClick={onOpenCodeTab}
          className="hidden sm:flex px-2.5 py-1.5 rounded-lg bg-[#181b25] hover:bg-[#1f2431] border border-slate-800 text-xs font-medium text-slate-200 items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <FileCode2 className="w-3.5 h-3.5 text-blue-400" />
          <span>HTML / CSS</span>
        </button>

        {/* Export Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setExportOpen((o) => !o);
              setTplOpen(false);
            }}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Экспорт</span>
          </button>

          {exportOpen && (
            <div className="absolute right-0 mt-1.5 w-64 bg-[#151822] border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50">
              <button
                type="button"
                onClick={() => {
                  onDownloadHtml();
                  setExportOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800/70 transition-colors"
              >
                <div className="font-medium">Скачать единый index.html</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  HTML + встроенный &lt;style&gt; CSS
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDownloadSeparate();
                  setExportOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800/70 transition-colors border-t border-slate-800/70"
              >
                <div className="font-medium">Скачать index.html и styles.css</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Два отдельных файла для проекта
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
