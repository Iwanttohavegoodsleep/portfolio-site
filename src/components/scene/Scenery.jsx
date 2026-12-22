import { palette } from '../../theme'
import { Batched } from './batch.jsx'
import { skyStaticParts } from './Sky.jsx'
import { stationStaticParts } from './Station.jsx'
import { bridgeStaticParts } from './Bridge.jsx'
import { riverStaticParts } from './River.jsx'
import { townStaticParts } from './Town.jsx'
import { propParts } from './Props.jsx'
import { stationHouseParts, blossomParts } from './StationHouse.jsx'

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
  ...stationHouseParts,
  ...blossomParts,
]

export default function Scenery() {
  return (
    <>
      <Batched parts={ALL_STATIC_PARTS} />
      {/* the shelter's ceiling lamp (bulb in Station.jsx); in front of the
          bench and below the roof, so it doesn't burn out the wall, the posters or her */}
      <pointLight position={[-1.6, 1.75, 0.15]} color={palette.lampLight} intensity={2.5} distance={5} decay={2} />
      {/* the bulbs under the departure board */}
      <pointLight position={[1.2, 1.7, 0.3]} color={palette.platformLight} intensity={2} distance={5} decay={2} />
    </>
  )
}
