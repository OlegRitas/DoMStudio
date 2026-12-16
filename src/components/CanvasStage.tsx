import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  CanvasArtboardSettings,
  CssStyleMap,
  HtmlElementNode,
  ToolType,
  ViewportPreset,
} from '../types/studio';
import {
  CONTAINER_TAGS,
  generatePreviewScopedCss,
  getInlineAnimationStyle,
} from '../utils/cssGenerator';
import { DEFAULT_SVG_DATA_URI, buildPresetByTool } from '../data/presets';
import { Copy, Move, Trash2 } from 'lucide-react';

interface CanvasStageProps {
  elements: HtmlElementNode[];
  artboard: CanvasArtboardSettings;
  selectedId: string | null;
  activeTool: ToolType;
  viewport: ViewportPreset;
  zoom: number;
  showGrid: boolean;
  isPreviewMode: boolean;
  animationReplayKey: number;
  onSelect: (id: string | null) => void;
  onUpdateNode: (
    id: string,
    updater: (n: HtmlElementNode) => HtmlElementNode,
    commitHistory?: boolean
  ) => void;
  onInsertDrawnNode: (node: HtmlElementNode, parentId: string | null) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onResetTool: () => void;
}

interface OverlayRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const VIEWPORT_WIDTHS: Record<ViewportPreset, number> = {
  desktop: 1040,
  tablet: 768,
  mobile: 390,
};

function toReactStyle(styles: CssStyleMap): React.CSSProperties {
  const out: Record<string, string | number | undefined> = {};
  for (const [key, val] of Object.entries(styles)) {
    if (val !== undefined && val !== '') {
      out[key] = val;
    }
  }
  return out as React.CSSProperties;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  elements,
  artboard,
  selectedId,
  activeTool,
  viewport,
  zoom,
  showGrid,
  isPreviewMode,
  animationReplayKey,
  onSelect,
  onUpdateNode,
  onInsertDrawnNode,
  onDuplicate,
  onDelete,
  onResetTool,
}) => {
  const artboardRef = useRef<HTMLDivElement | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedRect, setSelectedRect] = useState<OverlayRect | null>(null);
  const [hoveredRect, setHoveredRect] = useState<OverlayRect | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingTextVal, setEditingTextVal] = useState('');

  // Draw rectangle state (Photoshop-style draw on canvas)
  const [drawBox, setDrawBox] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);

  // Drag-move or resize state
  const interactionRef = useRef<{
    mode: 'move' | 'resize-se' | 'resize-e' | 'resize-s';
    nodeId: string;
    startClientX: number;
    startClientY: number;
    initLeft: number;
    initTop: number;
    initWidth: number;
    initHeight: number;
  } | null>(null);

  const measureElementRect = (nodeId: string | null): OverlayRect | null => {
    if (!nodeId || !artboardRef.current || isPreviewMode) return null;
    const el = artboardRef.current.querySelector(
      `[data-node-id="${nodeId}"]`
    ) as HTMLElement | null;
    if (!el) return null;
    const boardBox = artboardRef.current.getBoundingClientRect();
    const elBox = el.getBoundingClientRect();
    return {
      x: (elBox.left - boardBox.left) / zoom,
      y: (elBox.top - boardBox.top) / zoom,
      w: elBox.width / zoom,
      h: elBox.height / zoom,
    };
  };

  useLayoutEffect(() => {
    setSelectedRect(measureElementRect(selectedId));
    setHoveredRect(
      hoveredId && hoveredId !== selectedId ? measureElementRect(hoveredId) : null
    );
  }, [elements, selectedId, hoveredId, zoom, viewport, isPreviewMode, animationReplayKey]);

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (drawBox && artboardRef.current) {
        const rect = artboardRef.current.getBoundingClientRect();
        const curX = Math.max(0, Math.min((e.clientX - rect.left) / zoom, rect.width / zoom));
        const curY = Math.max(0, Math.min((e.clientY - rect.top) / zoom, rect.height / zoom));
        setDrawBox((prev) => (prev ? { ...prev, curX, curY } : null));
        return;
      }

      const act = interactionRef.current;
      if (!act) return;

      const dx = (e.clientX - act.startClientX) / zoom;
      const dy = (e.clientY - act.startClientY) / zoom;

      if (act.mode === 'move') {
        const newLeft = Math.round(act.initLeft + dx);
        const newTop = Math.round(act.initTop + dy);
        onUpdateNode(
          act.nodeId,
          (node) => ({
            ...node,
            styles: {
              ...node.styles,
              position: 'absolute',
              left: `${newLeft}px`,
              top: `${newTop}px`,
            },
          }),
          false
        );
      } else if (act.mode === 'resize-se') {
        const w = Math.max(24, Math.round(act.initWidth + dx));
        const h = Math.max(20, Math.round(act.initHeight + dy));
        onUpdateNode(
          act.nodeId,
          (node) => ({
            ...node,
            styles: {
              ...node.styles,
              width: `${w}px`,
              height: `${h}px`,
            },
          }),
          false
        );
      } else if (act.mode === 'resize-e') {
        const w = Math.max(24, Math.round(act.initWidth + dx));
        onUpdateNode(
          act.nodeId,
          (node) => ({
            ...node,
            styles: {
              ...node.styles,
              width: `${w}px`,
            },
          }),
          false
        );
      } else if (act.mode === 'resize-s') {
        const h = Math.max(20, Math.round(act.initHeight + dy));
        onUpdateNode(
          act.nodeId,
          (node) => ({
            ...node,
            styles: {
              ...node.styles,
              height: `${h}px`,
            },
          }),
          false
        );
      }
    };

    const handleGlobalMouseUp = () => {
      if (drawBox) {
        const left = Math.round(Math.min(drawBox.startX, drawBox.curX));
        const top = Math.round(Math.min(drawBox.startY, drawBox.curY));
        const width = Math.round(Math.abs(drawBox.curX - drawBox.startX));
        const height = Math.round(Math.abs(drawBox.curY - drawBox.startY));

        const useCustomSize = width > 16 && height > 16;
        const created = buildPresetByTool(activeTool, elements, {
          x: left,
          y: top,
          ...(useCustomSize ? { w: width, h: height } : {}),
        });
        if (created) {
          onInsertDrawnNode(created, null);
        }
        setDrawBox(null);
        onResetTool();
      }

      if (interactionRef.current) {
        const nodeId = interactionRef.current.nodeId;
        interactionRef.current = null;
        // Commit final snapshot to undo history
        onUpdateNode(nodeId, (n) => ({ ...n }), true);
      }
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [drawBox, activeTool, elements, zoom, onUpdateNode, onInsertDrawnNode, onResetTool]);

  const handleArtboardMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isPreviewMode) return;
    if (activeTool !== 'select' && artboardRef.current) {
      e.stopPropagation();
      const rect = artboardRef.current.getBoundingClientRect();
      const startX = (e.clientX - rect.left) / zoom;
      const startY = (e.clientY - rect.top) / zoom;
      setDrawBox({ startX, startY, curX: startX, curY: startY });
      return;
    }

    if (e.target === artboardRef.current) {
      onSelect(null);
    }
  };

  const findNode = (list: HtmlElementNode[], id: string): HtmlElementNode | null => {
    for (const item of list) {
      if (item.id === id) return item;
      const child = findNode(item.children, id);
      if (child) return child;
    }
    return null;
  };

  const selectedNode = selectedId ? findNode(elements, selectedId) : null;

  const startResize = (
    e: React.MouseEvent,
    mode: 'resize-se' | 'resize-e' | 'resize-s'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (!selectedNode || selectedNode.locked || !artboardRef.current) return;
    const el = artboardRef.current.querySelector(
      `[data-node-id="${selectedNode.id}"]`
    ) as HTMLElement | null;
    if (!el) return;
    const box = el.getBoundingClientRect();
    interactionRef.current = {
      mode,
      nodeId: selectedNode.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initLeft: parseFloat(selectedNode.styles.left || '0') || 0,
      initTop: parseFloat(selectedNode.styles.top || '0') || 0,
      initWidth: box.width / zoom,
      initHeight: box.height / zoom,
    };
  };

  const startMoveSelected = (e: React.MouseEvent, node: HtmlElementNode) => {
    if (isPreviewMode || activeTool !== 'select' || node.locked) return;
    if (node.styles.position !== 'absolute' && node.styles.position !== 'fixed') {
      return;
    }
    e.stopPropagation();
    const el = artboardRef.current?.querySelector(
      `[data-node-id="${node.id}"]`
    ) as HTMLElement | null;
    if (!el || !artboardRef.current) return;

    const boardBox = artboardRef.current.getBoundingClientRect();
    const elBox = el.getBoundingClientRect();

    interactionRef.current = {
      mode: 'move',
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initLeft:
        node.styles.left !== undefined
          ? parseFloat(node.styles.left) || 0
          : (elBox.left - boardBox.left) / zoom,
      initTop:
        node.styles.top !== undefined
          ? parseFloat(node.styles.top) || 0
          : (elBox.top - boardBox.top) / zoom,
      initWidth: elBox.width / zoom,
      initHeight: elBox.height / zoom,
    };
  };

  const toggleAbsolutePosition = (node: HtmlElementNode) => {
    if (!artboardRef.current) return;
    const el = artboardRef.current.querySelector(
      `[data-node-id="${node.id}"]`
    ) as HTMLElement | null;

    if (node.styles.position === 'absolute') {
      onUpdateNode(
        node.id,
        (n) => {
          const nextStyles = { ...n.styles };
          nextStyles.position = 'relative';
          delete nextStyles.left;
          delete nextStyles.top;
          return { ...n, styles: nextStyles };
        },
        true
      );
    } else if (el) {
      const parentEl = el.offsetParent as HTMLElement | null;
      const left = el.offsetLeft;
      const top = el.offsetTop;
      void parentEl;
      onUpdateNode(
        node.id,
        (n) => ({
          ...n,
          styles: {
            ...n.styles,
            position: 'absolute',
            left: `${Math.round(left)}px`,
            top: `${Math.round(top)}px`,
            zIndex: n.styles.zIndex || '5',
          },
        }),
        true
      );
    }
  };

  const commitInlineText = () => {
    if (editingTextId) {
      onUpdateNode(
        editingTextId,
        (n) => ({ ...n, text: editingTextVal }),
        true
      );
    }
    setEditingTextId(null);
  };

  const renderElementNode = (node: HtmlElementNode): React.ReactNode => {
    if (!node.visible) return null;

    const animStyle = getInlineAnimationStyle(node);
    const mergedStyle: React.CSSProperties = {
      ...toReactStyle(node.styles),
      ...animStyle,
    };

    const nodeKey = `${node.id}_${animationReplayKey}`;

    const commonProps: Record<string, unknown> = {
      'data-node-id': node.id,
      style: mergedStyle,
      onClick: (e: React.MouseEvent) => {
        if (!isPreviewMode) {
          e.stopPropagation();
          if (activeTool === 'select') {
            onSelect(node.id);
          }
          if (node.tag === 'a' || node.tag === 'button') {
            e.preventDefault();
          }
        } else if (node.tag === 'a') {
          e.preventDefault();
        }
      },
      onMouseDown: (e: React.MouseEvent) => {
        if (!isPreviewMode && activeTool === 'select') {
          e.stopPropagation();
          onSelect(node.id);
          startMoveSelected(e, node);
        }
      },
      onMouseOver: (e: React.MouseEvent) => {
        if (!isPreviewMode) {
          e.stopPropagation();
          setHoveredId(node.id);
        }
      },
      onMouseOut: (e: React.MouseEvent) => {
        if (!isPreviewMode) {
          e.stopPropagation();
          setHoveredId((prev) => (prev === node.id ? null : prev));
        }
      },
      onDoubleClick: (e: React.MouseEvent) => {
        if (
          !isPreviewMode &&
          !node.locked &&
          !CONTAINER_TAGS.has(node.tag) &&
          node.tag !== 'img' &&
          node.tag !== 'input' &&
          node.tag !== 'textarea' &&
          node.tag !== 'select' &&
          node.tag !== 'hr'
        ) {
          e.stopPropagation();
          setEditingTextId(node.id);
          setEditingTextVal(node.text || '');
        }
      },
    };

    if (node.tag === 'img') {
      return (
        <img
          key={nodeKey}
          {...commonProps}
          src={node.attributes?.src || DEFAULT_SVG_DATA_URI}
          alt={node.attributes?.alt || node.name}
          referrerPolicy="no-referrer"
          draggable={false}
          style={{ ...mergedStyle, objectFit: 'cover', display: 'block' }}
        />
      );
    }

    if (node.tag === 'input') {
      return (
        <input
          key={nodeKey}
          {...commonProps}
          type={node.attributes?.type || 'text'}
          placeholder={node.attributes?.placeholder || ''}
          readOnly={!isPreviewMode}
        />
      );
    }

    if (node.tag === 'textarea') {
      return (
        <textarea
          key={nodeKey}
          {...commonProps}
          placeholder={node.attributes?.placeholder || ''}
          readOnly={!isPreviewMode}
        />
      );
    }

    if (node.tag === 'hr') {
      return <hr key={nodeKey} {...commonProps} />;
    }

    if (node.tag === 'select') {
      const options = (node.attributes?.options || 'Вариант 1, Вариант 2')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return (
        <select key={nodeKey} {...commonProps} disabled={!isPreviewMode}>
          {options.map((opt, idx) => (
            <option key={idx} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    }

    if (node.tag === 'form') {
      commonProps.onSubmit = (e: React.FormEvent) => e.preventDefault();
    }

    if (node.tag === 'a') {
      commonProps.href = node.attributes?.href || '#';
    }

    const Tag = node.tag as keyof React.JSX.IntrinsicElements;
    const isEditingThis = editingTextId === node.id;

    return (
      <Tag key={nodeKey} {...commonProps}>
        {isEditingThis ? (
          <input
            type="text"
            autoFocus
            value={editingTextVal}
            onChange={(e) => setEditingTextVal(e.target.value)}
            onBlur={commitInlineText}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitInlineText();
              if (e.key === 'Escape') setEditingTextId(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900/90 text-white border border-blue-400 rounded px-1.5 py-0.5 outline-none w-full min-w-[80px]"
            style={{ font: 'inherit', color: 'inherit' }}
          />
        ) : (
          <>
            {node.text}
            {node.children.map((child) => renderElementNode(child))}
          </>
        )}
      </Tag>
    );
  };

  const artboardWidth = VIEWPORT_WIDTHS[viewport];
  const scopedCss = generatePreviewScopedCss(elements);

  return (
    <main
      onClick={() => !isPreviewMode && onSelect(null)}
      className="flex-1 studio-canvas-bg overflow-auto relative flex justify-center items-start p-8 sm:p-12 select-none"
    >
      {/* Scoped CSS for :hover, :active, and @keyframes */}
      <style>{scopedCss}</style>

      <div
        style={{
          width: `${artboardWidth * zoom}px`,
          minHeight: `${artboard.minHeight * zoom}px`,
        }}
        className="relative shrink-0"
      >
        {/* Scaled Artboard */}
        <div
          ref={artboardRef}
          onMouseDown={handleArtboardMouseDown}
          style={{
            width: `${artboardWidth}px`,
            minHeight: `${artboard.minHeight}px`,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            backgroundColor: artboard.backgroundColor,
            backgroundImage: artboard.backgroundImage || undefined,
            fontFamily: artboard.fontFamily,
            padding: artboard.padding,
            cursor: !isPreviewMode && activeTool !== 'select' ? 'crosshair' : 'default',
          }}
          className="relative rounded-xl shadow-[0_24px_70px_-16px_rgba(0,0,0,0.85)] border border-slate-700/60 overflow-hidden"
        >
          {/* Optional Grid Overlay */}
          {showGrid && !isPreviewMode && (
            <div className="absolute inset-0 pointer-events-none artboard-grid-overlay z-0" />
          )}

          {/* Empty Canvas Prompt */}
          {elements.length === 0 && !isPreviewMode && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none p-6">
              <div className="max-w-sm space-y-2">
                <p className="text-sm font-semibold text-slate-300">
                  Холст пуст — начните рисовать HTML
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Выберите инструмент слева (блок, кнопку, текст, поле ввода) и
                  протяните прямоугольник по холсту, или добавьте готовый элемент
                  из вкладки «Элементы».
                </p>
              </div>
            </div>
          )}

          {/* Actual HTML Tree */}
          {elements.map((el) => renderElementNode(el))}

          {/* Draw Box Ghost */}
          {drawBox && (
            <div
              style={{
                left: `${Math.min(drawBox.startX, drawBox.curX)}px`,
                top: `${Math.min(drawBox.startY, drawBox.curY)}px`,
                width: `${Math.abs(drawBox.curX - drawBox.startX)}px`,
                height: `${Math.abs(drawBox.curY - drawBox.startY)}px`,
              }}
              className="absolute border-2 border-blue-400 bg-blue-500/15 pointer-events-none z-50 rounded"
            >
              <span className="absolute -bottom-6 left-0 bg-blue-600 text-white text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded whitespace-nowrap">
                {Math.round(Math.abs(drawBox.curX - drawBox.startX))} ×{' '}
                {Math.round(Math.abs(drawBox.curY - drawBox.startY))} px
              </span>
            </div>
          )}

          {/* Hovered Bounding Outline */}
          {hoveredRect && !isPreviewMode && (
            <div
              style={{
                left: `${hoveredRect.x}px`,
                top: `${hoveredRect.y}px`,
                width: `${hoveredRect.w}px`,
                height: `${hoveredRect.h}px`,
              }}
              className="absolute border border-dashed border-sky-400/70 pointer-events-none z-40"
            />
          )}

          {/* Selected Element Photoshop Handles & Floating Bar */}
          {selectedRect && selectedNode && !isPreviewMode && (
            <div
              style={{
                left: `${selectedRect.x}px`,
                top: `${selectedRect.y}px`,
                width: `${selectedRect.w}px`,
                height: `${selectedRect.h}px`,
              }}
              className="absolute border-2 border-blue-500 pointer-events-none z-50"
            >
              {/* Floating Tag / Action Bar */}
              <div
                onMouseDown={(e) => e.stopPropagation()}
                style={{
                  top: selectedRect.y < 32 ? 'calc(100% + 6px)' : '-30px',
                }}
                className="absolute left-0 flex items-center gap-1 bg-blue-600 text-white text-[11px] px-2 py-0.5 rounded shadow-lg pointer-events-auto whitespace-nowrap"
              >
                <span className="font-mono font-semibold">
                  &lt;{selectedNode.tag}&gt; .{selectedNode.className}
                </span>
                <span className="text-blue-200 font-mono tabular-nums ml-1">
                  {Math.round(selectedRect.w)}×{Math.round(selectedRect.h)}
                </span>

                <button
                  type="button"
                  onClick={() => toggleAbsolutePosition(selectedNode)}
                  title={
                    selectedNode.styles.position === 'absolute'
                      ? 'Вернуть в поток (Flex/Block)'
                      : 'Свободное перемещение (X/Y Absolute)'
                  }
                  className={`ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1 transition-colors ${
                    selectedNode.styles.position === 'absolute'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-blue-700 hover:bg-blue-800 text-white'
                  }`}
                >
                  <Move className="w-2.5 h-2.5" />
                  <span>
                    {selectedNode.styles.position === 'absolute' ? 'X/Y' : 'Поток'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onDuplicate(selectedNode.id)}
                  title="Дублировать"
                  className="p-0.5 hover:bg-blue-700 rounded"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(selectedNode.id)}
                  title="Удалить"
                  className="p-0.5 hover:bg-red-500 rounded"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              {/* Resize Handles */}
              {!selectedNode.locked && (
                <>
                  <div
                    onMouseDown={(e) => startResize(e, 'resize-e')}
                    className="absolute right-[-5px] top-1/2 -translate-y-1/2 w-2.5 h-4 bg-white border border-blue-600 rounded-sm cursor-ew-resize pointer-events-auto"
                  />
                  <div
                    onMouseDown={(e) => startResize(e, 'resize-s')}
                    className="absolute bottom-[-5px] left-1/2 -translate-x-1/2 w-4 h-2.5 bg-white border border-blue-600 rounded-sm cursor-ns-resize pointer-events-auto"
                  />
                  <div
                    onMouseDown={(e) => startResize(e, 'resize-se')}
                    className="absolute right-[-5px] bottom-[-5px] w-3 h-3 bg-white border-2 border-blue-600 rounded-sm cursor-nwse-resize pointer-events-auto"
                  />
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};
