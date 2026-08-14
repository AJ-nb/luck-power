import {
  Circle, CircleDashed, Hexagon, ImagePlus, Minus, MousePointer2,
  PenTool, RectangleHorizontal, Shapes, Square, type LucideIcon,
} from 'lucide-react'
import type { ToolKind } from '../domain/project'
import { useStudioStore } from '../store/studio'

const tools: Array<{ id: ToolKind; label: string; shortcut: string; icon: LucideIcon }> = [
  { id: 'select', label: '选择', shortcut: 'V', icon: MousePointer2 },
  { id: 'circle', label: '圆', shortcut: 'C', icon: Circle },
  { id: 'ellipse', label: '椭圆', shortcut: 'E', icon: Shapes },
  { id: 'rect', label: '矩形', shortcut: 'R', icon: Square },
  { id: 'roundRect', label: '圆角矩形', shortcut: 'U', icon: RectangleHorizontal },
  { id: 'line', label: '直线', shortcut: 'L', icon: Minus },
  { id: 'arc', label: '圆弧', shortcut: 'A', icon: CircleDashed },
  { id: 'polygon', label: '多边形', shortcut: 'Y', icon: Hexagon },
  { id: 'pen', label: '贝塞尔路径', shortcut: 'P', icon: PenTool },
]

export function ToolRail({ onReference }: { onReference: () => void }) {
  const active = useStudioStore((state) => state.tool)
  const setTool = useStudioStore((state) => state.setTool)
  return (
    <nav className="tool-rail" aria-label="绘图工具">
      {tools.map(({ id, label, shortcut, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className={active === id ? 'tool-button active' : 'tool-button'}
          aria-label={`${label} (${shortcut})`}
          aria-pressed={active === id}
          title={`${label} · ${shortcut}`}
          onClick={() => setTool(id)}
        >
          <Icon size={18} strokeWidth={1.8} />
        </button>
      ))}
      <span className="tool-spacer" />
      <button type="button" className="tool-button" aria-label="置入参考图" title="置入参考图" onClick={onReference}>
        <ImagePlus size={18} strokeWidth={1.8} />
      </button>
    </nav>
  )
}
