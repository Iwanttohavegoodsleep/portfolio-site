import { Html } from '@react-three/drei'
import { palette } from '../../theme'

// Dev only (?names): shows what each object will open, until clicking is built.
const LABELS = [
  ['About me', [-6.1, 2.45, -0.2]],
  ['Contact', [-5.05, 2.05, -0.15]],
  ['Education', [-3.3, 2.25, -0.3]],
  ['Projects', [-1.5, 2.65, 0]],
  ['GitHub', [1.5, 2.85, -0.6]],
  ['Skills', [0.35, 1.2, -0.2]],
  ['Certificates', [1.65, 1.05, 0.05]],
]
const style = {
  font: '600 13px "Shippori Mincho", serif', color: palette.boardCream, background: 'rgba(22,18,30,.88)', whiteSpace: 'nowrap',
  border: `1px solid ${palette.accent}`, padding: '1px 8px', pointerEvents: 'none',
}
export default function SectionLabels() {
  return LABELS.map(([name, pos]) => (
    <Html key={name} position={pos} center zIndexRange={[5, 0]}>
      <div style={style}>{name}</div>
    </Html>
  ))
}
