import React from 'react';
import {
  MousePointer2,
  Square,
  RectangleHorizontal,
  Type,
  TextCursorInput,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';
import { ToolType } from '../types/studio';

interface ToolRailProps {
  activeTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
}

const TOOLS: {
  id: ToolType;
  label: string;
  shortcut: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'select', label: 'Выбор и перемещение', shortcut: 'V', icon: MousePointer2 },
  { id: 'div', label: 'Нарисовать блок (div)', shortcut: 'R', icon: Square },
  { id: 'button', label: 'Нарисовать кнопку', shortcut: 'B', icon: RectangleHorizontal },
  { id: 'text', label: 'Нарисовать заголовок', shortcut: 'T', icon: Type },
  { id: 'input', label: 'Нарисовать поле ввода', shortcut: 'I', icon: TextCursorInput },
  { id: 'image', label: 'Нарисовать картинку', shortcut: 'M', icon: ImageIcon },
  { id: 'badge', label: 'Анимационный блок', shortcut: 'A', icon: Sparkles },
];

export const ToolRail: React.FC<ToolRailProps> = ({
  activeTool,
  onSelectTool,
}) => {
  return (
    <aside className="w-12 bg-[#11131a] border-r border-slate-800/80 flex flex-col items-center py-2.5 gap-1.5 select-none shrink-0 z-20">
      {TOOLS.map((tool) => {
        const Icon = tool.icon;
        const active = activeTool === tool.id;
        return (
          <button
            key={tool.id}
            type="button"
            onClick={() => onSelectTool(tool.id)}
            title={`${tool.label} (${tool.shortcut})`}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors relative group ${
              active
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
            }`}
          >
            <Icon className="w-4 h-4" />
          </button>
        );
      })}
    </aside>
  );
};
