import { palette } from '../../theme'
import { Batched } from './batch.jsx'
import { skyStaticParts } from './Sky.jsx'
import { stationStaticParts } from './Station.jsx'
import { bridgeStaticParts } from './Bridge.jsx'
import { riverStaticParts } from './River.jsx'
import { townStaticParts } from './Town.jsx'
import { propParts } from './Props.jsx'

// All static scenery from every scene file, merged into ONE batched group:
// one draw call per (shared material, outline thickness) pair instead of one
// per mesh (phase 2a step B: 513 -> <= 150 draw calls, same look).
const ALL_STATIC_PARTS = [
  ...skyStaticParts,
  ...stationStaticParts,
  ...bridgeStaticParts,
  ...riverStaticParts,
  ...townStaticParts,
  ...propParts,
]

export default function Scenery() {
  return (
    <>
      <Batched parts={ALL_STATIC_PARTS} />
      {/* one real warm light for the platform (was inside Station's canopy);
          kept below the shelter roof line so it doesn't pool on rooftops */}
      <pointLight position={[-1.4, 1.9, -0.3]} color={palette.lampLight} intensity={5} distance={5} decay={2} />
      {/* the lamp post at the right end of the platform (Station.jsx); a bit in
          front of the lantern so it doesn't burn out its own arm and the sign */}
      <pointLight position={[3.1, 2.2, 1.75]} color={palette.platformLight} intensity={7} distance={6} decay={2} />
    </>
  )
}
