import { memo, useRef, useState, type PointerEvent } from 'react'
import { getRequiredMidNode } from '../utils/patternSecurity'

interface PatternGridProps {
  pattern: number[]
  interactive?: boolean
  disabled?: boolean
  masked?: boolean
  theme?: 'light' | 'dark'
  status?: 'idle' | 'active' | 'matched' | 'error' | 'wiped'
  sizeClass?: string
  onPatternComplete?: (pattern: number[]) => void
  onPatternChange?: (pattern: number[]) => void
}

const NODE_COORDS = Array.from({ length: 9 }, (_, idx) => {
  const row = Math.floor(idx / 3)
  const col = idx % 3
  return {
    x: 50 + col * 100,
    y: 50 + row * 100,
  }
})

export const PatternGrid = memo(function PatternGrid({
  pattern,
  interactive = false,
  disabled = false,
  masked = false,
  theme = 'dark',
  status = 'idle',
  sizeClass = 'w-56 h-56 sm:w-60 sm:h-60',
  onPatternComplete,
  onPatternChange,
}: PatternGridProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [drawing, setDrawing] = useState(false)
  const [draftPath, setDraftPath] = useState<number[]>([])
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(
    null
  )

  const activePath = drawing ? draftPath : pattern

  const getSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    if (!svg) return null
    const rect = svg.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return null
    return {
      x: ((clientX - rect.left) / rect.width) * 300,
      y: ((clientY - rect.top) / rect.height) * 300,
    }
  }

  const hitTestNode = (x: number, y: number): number | null => {
    for (let i = 0; i < 9; i++) {
      const dx = x - NODE_COORDS[i].x
      const dy = y - NODE_COORDS[i].y
      if (dx * dx + dy * dy <= 31 * 31) {
        return i
      }
    }
    return null
  }

  const appendNodeWithMid = (current: number[], hit: number): number[] => {
    if (current.includes(hit)) return current
    if (current.length === 0) return [hit]

    const last = current[current.length - 1]
    const mid = getRequiredMidNode(last, hit)
    const next = [...current]
    if (mid !== -1 && !next.includes(mid)) {
      next.push(mid)
    }
    next.push(hit)
    return next
  }

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!interactive || disabled) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const coords = getSvgCoords(e.clientX, e.clientY)
    if (!coords) return
    const hit = hitTestNode(coords.x, coords.y)
    setDrawing(true)
    setPointerPos(coords)
    const initial = hit !== null ? [hit] : []
    setDraftPath(initial)
    onPatternChange?.(initial)
  }

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!drawing || !interactive || disabled) return
    const coords = getSvgCoords(e.clientX, e.clientY)
    if (!coords) return
    setPointerPos(coords)
    const hit = hitTestNode(coords.x, coords.y)
    if (hit !== null) {
      setDraftPath((prev) => {
        const updated = appendNodeWithMid(prev, hit)
        if (updated.length !== prev.length) {
          onPatternChange?.(updated)
        }
        return updated
      })
    }
  }

  const finishDrawing = () => {
    if (!drawing) return
    setDrawing(false)
    setPointerPos(null)
    if (draftPath.length > 0) {
      onPatternComplete?.(draftPath)
    }
  }

  const isLight = theme === 'light'

  const lineColor =
    status === 'matched'
      ? '#34D399'
      : status === 'error' || status === 'wiped'
        ? '#FB7185'
        : isLight
          ? '#141416'
          : '#F8FAFC'

  const idleDotBg = isLight
    ? 'rgba(20,20,22,0.16)'
    : 'rgba(255,255,255,0.2)'

  const ringStroke =
    status === 'matched'
      ? 'rgba(52,211,153,0.45)'
      : status === 'error' || status === 'wiped'
        ? 'rgba(251,113,133,0.45)'
        : isLight
          ? 'rgba(20,20,22,0.2)'
          : 'rgba(255,255,255,0.28)'

  const polylinePoints = activePath
    .map((idx) => `${NODE_COORDS[idx].x},${NODE_COORDS[idx].y}`)
    .join(' ')

  const lastNode =
    activePath.length > 0 ? NODE_COORDS[activePath[activePath.length - 1]] : null

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 300 300"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrawing}
      onPointerCancel={finishDrawing}
      className={`${sizeClass} select-none ${
        interactive && !disabled ? 'cursor-crosshair touch-none' : ''
      }`}
      role={interactive ? 'application' : 'img'}
      aria-label="3x3 pattern grid"
    >
      {/* Path segments (hidden when masked unless currently matched/error) */}
      {!masked && activePath.length >= 2 && (
        <polyline
          points={polylinePoints}
          fill="none"
          stroke={lineColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.85}
        />
      )}

      {/* Elastic pointer line while drawing */}
      {!masked && drawing && lastNode && pointerPos && (
        <line
          x1={lastNode.x}
          y1={lastNode.y}
          x2={pointerPos.x}
          y2={pointerPos.y}
          stroke={lineColor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeOpacity={0.4}
        />
      )}

      {/* 9 Pattern Nodes */}
      {NODE_COORDS.map((coord, idx) => {
        const order = activePath.indexOf(idx)
        const isSelected = order !== -1
        const showAsSelected = isSelected && (!masked || drawing)

        return (
          <g key={idx}>
            {/* Subtle outer ring for active nodes */}
            {showAsSelected && (
              <circle
                cx={coord.x}
                cy={coord.y}
                r="22"
                fill="none"
                stroke={ringStroke}
                strokeWidth="2"
              />
            )}

            {/* Touch halo */}
            <circle cx={coord.x} cy={coord.y} r="28" fill="transparent" />

            {/* Core node dot */}
            <circle
              cx={coord.x}
              cy={coord.y}
              r={showAsSelected ? 9 : 6}
              fill={showAsSelected ? lineColor : idleDotBg}
              className="transition-all duration-100"
            />
          </g>
        )
      })}
    </svg>
  )
})
