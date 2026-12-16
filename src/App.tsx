import { useCallback, useEffect, useState } from 'react';
import {
  CanvasArtboardSettings,
  HtmlElementNode,
  StudioProject,
  ToolType,
  ViewportPreset,
} from './types/studio';
import { ElementPresetItem, STARTER_TEMPLATES } from './data/presets';
import {
  cloneNodeWithFreshIds,
  createNodeId,
  ensureUniqueClassName,
  findNodeById,
  insertNodeIntoParent,
  moveNodeInSiblings,
  removeNodeFromTree,
  updateNodeInTree,
} from './utils/treeUtils';
import {
  generateCombinedSingleHtml,
  generateFullHtmlDocument,
  generateStylesheet,
} from './utils/cssGenerator';
import { TopBar } from './components/TopBar';
import { ToolRail } from './components/ToolRail';
import { LayersPanel } from './components/LayersPanel';
import { CanvasStage } from './components/CanvasStage';
import { InspectorPanel, InspectorTab } from './components/InspectorPanel';

const STORAGE_KEY = 'domstudio_project_v1';

function loadInitialProject(): StudioProject {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudioProject;
      if (parsed && Array.isArray(parsed.rootElements) && parsed.artboard) {
        return parsed;
      }
    }
  } catch {
    // Fallback to starter template
  }
  return structuredClone(STARTER_TEMPLATES[0]);
}

function triggerFileDownload(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [project, setProject] = useState<StudioProject>(loadInitialProject);
  const [historyPast, setHistoryPast] = useState<StudioProject[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StudioProject[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(
    () => project.rootElements[1]?.id || project.rootElements[0]?.id || null
  );
  const [activeTool, setActiveTool] = useState<ToolType>('select');
  const [viewport, setViewport] = useState<ViewportPreset>('desktop');
  const [zoom, setZoom] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('style');
  const [animationReplayKey, setAnimationReplayKey] = useState<number>(0);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
      // Ignore storage quota errors
    }
  }, [project]);

  const commitProjectChange = useCallback(
    (updater: (prev: StudioProject) => StudioProject, pushHistory = true) => {
      setProject((prev) => {
        const next = updater(prev);
        if (pushHistory) {
          setHistoryPast((past) => [...past.slice(-39), prev]);
          setHistoryFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setProject((current) => {
        setHistoryFuture((future) => [current, ...future.slice(0, 39)]);
        return previous;
      });
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setProject((current) => {
        setHistoryPast((past) => [...past.slice(-39), current]);
        return next;
      });
      return future.slice(1);
    });
  }, []);

  const handleUpdateNode = useCallback(
    (
      id: string,
      updater: (node: HtmlElementNode) => HtmlElementNode,
      commitHistory = true
    ) => {
      commitProjectChange(
        (prev) => ({
          ...prev,
          rootElements: updateNodeInTree(prev.rootElements, id, updater),
        }),
        commitHistory
      );
    },
    [commitProjectChange]
  );

  const handleUpdateArtboard = useCallback(
    (updater: (prev: CanvasArtboardSettings) => CanvasArtboardSettings) => {
      commitProjectChange(
        (prev) => ({
          ...prev,
          artboard: updater(prev.artboard),
        }),
        true
      );
    },
    [commitProjectChange]
  );

  const handleInsertNode = useCallback(
    (newNode: HtmlElementNode, parentId: string | null) => {
      commitProjectChange(
        (prev) => ({
          ...prev,
          rootElements: insertNodeIntoParent(prev.rootElements, parentId, newNode),
        }),
        true
      );
      setSelectedId(newNode.id);
    },
    [commitProjectChange]
  );

  const handleInsertPreset = useCallback(
    (preset: ElementPresetItem, targetParentId: string | null) => {
      const built = preset.build(project.rootElements);
      handleInsertNode(built, targetParentId);
    },
    [project.rootElements, handleInsertNode]
  );

  const handleDeleteNode = useCallback(
    (id: string) => {
      commitProjectChange(
        (prev) => ({
          ...prev,
          rootElements: removeNodeFromTree(prev.rootElements, id),
        }),
        true
      );
      if (selectedId === id) {
        setSelectedId(null);
      }
    },
    [commitProjectChange, selectedId]
  );

  const handleDuplicateNode = useCallback(
    (id: string) => {
      const target = findNodeById(project.rootElements, id);
      if (!target) return;
      const cloned = cloneNodeWithFreshIds(target);
      if (cloned.styles.position === 'absolute') {
        const left = parseFloat(cloned.styles.left || '0') || 0;
        const top = parseFloat(cloned.styles.top || '0') || 0;
        cloned.styles.left = `${left + 20}px`;
        cloned.styles.top = `${top + 20}px`;
      }
      // Insert cloned node right into the same level or root
      const insertAfterTarget = (list: HtmlElementNode[]): HtmlElementNode[] => {
        const idx = list.findIndex((item) => item.id === id);
        if (idx !== -1) {
          const copy = [...list];
          copy.splice(idx + 1, 0, cloned);
          return copy;
        }
        return list.map((item) => ({
          ...item,
          children: insertAfterTarget(item.children),
        }));
      };
      commitProjectChange(
        (prev) => ({
          ...prev,
          rootElements: insertAfterTarget(prev.rootElements),
        }),
        true
      );
      setSelectedId(cloned.id);
    },
    [project.rootElements, commitProjectChange]
  );

  const handleNestSelectedIntoContainer = useCallback(
    (id: string) => {
      const target = findNodeById(project.rootElements, id);
      if (!target) return;

      const wrapper: HtmlElementNode = {
        id: createNodeId('div'),
        name: 'Группа (div)',
        tag: 'div',
        className: ensureUniqueClassName(project.rootElements, 'group-layer'),
        visible: true,
        locked: false,
        styles: {
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          padding: '16px',
          borderWidth: '1px',
          borderStyle: 'dashed',
          borderColor: '#334155',
          borderRadius: '12px',
        },
        children: [target],
      };

      const replaceWithWrapper = (list: HtmlElementNode[]): HtmlElementNode[] => {
        const idx = list.findIndex((item) => item.id === id);
        if (idx !== -1) {
          const copy = [...list];
          copy.splice(idx, 1, wrapper);
          return copy;
        }
        return list.map((item) => ({
          ...item,
          children: replaceWithWrapper(item.children),
        }));
      };

      commitProjectChange(
        (prev) => ({
          ...prev,
          rootElements: replaceWithWrapper(prev.rootElements),
        }),
        true
      );
      setSelectedId(wrapper.id);
    },
    [project.rootElements, commitProjectChange]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isTyping) return;
        e.preventDefault();
        handleRedo();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        if (isTyping) return;
        e.preventDefault();
        if (selectedId) handleDuplicateNode(selectedId);
        return;
      }

      if (isTyping) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) {
          e.preventDefault();
          handleDeleteNode(selectedId);
        }
      } else if (e.key.toLowerCase() === 'v') {
        setActiveTool('select');
      } else if (e.key.toLowerCase() === 'r') {
        setActiveTool('div');
      } else if (e.key.toLowerCase() === 'b') {
        setActiveTool('button');
      } else if (e.key.toLowerCase() === 't') {
        setActiveTool('text');
      } else if (e.key.toLowerCase() === 'i') {
        setActiveTool('input');
      } else if (e.key.toLowerCase() === 'm') {
        setActiveTool('image');
      } else if (e.key.toLowerCase() === 'a') {
        setActiveTool('badge');
      } else if (e.key === 'Escape') {
        setActiveTool('select');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, handleUndo, handleRedo, handleDeleteNode, handleDuplicateNode]);

  const selectedNode = selectedId
    ? findNodeById(project.rootElements, selectedId)
    : null;

  const handleLoadTemplate = (tpl: StudioProject) => {
    const cloned = structuredClone(tpl);
    commitProjectChange(() => cloned, true);
    setSelectedId(cloned.rootElements[0]?.id || null);
    setIsPreviewMode(false);
  };

  const handleDownloadSingleHtml = () => {
    const html = generateCombinedSingleHtml(
      project.rootElements,
      project.artboard,
      project.title
    );
    triggerFileDownload('index.html', html, 'text/html');
  };

  const handleDownloadSeparate = () => {
    const html = generateFullHtmlDocument(project.rootElements, project.title);
    const css = generateStylesheet(project.rootElements, project.artboard, true);
    triggerFileDownload('index.html', html, 'text/html');
    setTimeout(() => {
      triggerFileDownload('styles.css', css, 'text/css');
    }, 180);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0d0f14] text-slate-100 overflow-hidden">
      <TopBar
        projectTitle={project.title}
        onRenameProject={(title) =>
          commitProjectChange((prev) => ({ ...prev, title }), false)
        }
        canUndo={historyPast.length > 0}
        canRedo={historyFuture.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        viewport={viewport}
        onViewportChange={setViewport}
        zoom={zoom}
        onZoomChange={setZoom}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((g) => !g)}
        isPreviewMode={isPreviewMode}
        onTogglePreviewMode={() => setIsPreviewMode((p) => !p)}
        onLoadTemplate={handleLoadTemplate}
        onDownloadHtml={handleDownloadSingleHtml}
        onDownloadSeparate={handleDownloadSeparate}
        onOpenCodeTab={() => setInspectorTab('code')}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <ToolRail activeTool={activeTool} onSelectTool={setActiveTool} />

        <LayersPanel
          elements={project.rootElements}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onToggleVisibility={(id) =>
            handleUpdateNode(id, (n) => ({ ...n, visible: !n.visible }), true)
          }
          onToggleLock={(id) =>
            handleUpdateNode(id, (n) => ({ ...n, locked: !n.locked }), true)
          }
          onRename={(id, name) =>
            handleUpdateNode(id, (n) => ({ ...n, name }), true)
          }
          onDuplicate={handleDuplicateNode}
          onDelete={handleDeleteNode}
          onMoveSibling={(id, dir) =>
            commitProjectChange(
              (prev) => ({
                ...prev,
                rootElements: moveNodeInSiblings(prev.rootElements, id, dir),
              }),
              true
            )
          }
          onInsertPreset={handleInsertPreset}
          onNestSelectedIntoContainer={handleNestSelectedIntoContainer}
        />

        <CanvasStage
          elements={project.rootElements}
          artboard={project.artboard}
          selectedId={selectedId}
          activeTool={activeTool}
          viewport={viewport}
          zoom={zoom}
          showGrid={showGrid}
          isPreviewMode={isPreviewMode}
          animationReplayKey={animationReplayKey}
          onSelect={setSelectedId}
          onUpdateNode={handleUpdateNode}
          onInsertDrawnNode={handleInsertNode}
          onDuplicate={handleDuplicateNode}
          onDelete={handleDeleteNode}
          onResetTool={() => setActiveTool('select')}
        />

        <InspectorPanel
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          selectedNode={selectedNode}
          elements={project.rootElements}
          artboard={project.artboard}
          projectTitle={project.title}
          onUpdateArtboard={handleUpdateArtboard}
          onUpdateNode={handleUpdateNode}
          onReplayAnimation={() => setAnimationReplayKey((k) => k + 1)}
        />
      </div>
    </div>
  );
}
