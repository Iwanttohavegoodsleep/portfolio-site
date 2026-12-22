import * as THREE from 'three'

// Loads a .anim file made by scripts/convert-animation.mjs:
//   uint32 header length, JSON header { duration, tracks: [[name, timeCount, valueCount], ...] },
//   then every track's times and values as float32.
export async function loadAnimation(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  const buf = await res.arrayBuffer()
  const length = new DataView(buf).getUint32(0, true)
  const { duration, tracks } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, length)))
  let offset = 4 + length
  const read = (n) => {
    const a = new Float32Array(buf, offset, n)
    offset += n * 4
    return a
  }
  return new THREE.AnimationClip('anim', duration, tracks.map(([name, times, values]) => {
    const Track = name.endsWith('.quaternion') ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack
    return new Track(name, read(times), read(values))
  }))
}
