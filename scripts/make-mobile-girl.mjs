// make-mobile-girl.mjs — build a lighter character-mobile.vrm for phones.
//
// Reads public/models/character.vrm (VRM 0.x GLB) and writes
// public/models/character-mobile.vrm with:
//   - Hair index buffers simplified to ~50% via meshopt (borders locked).
//     Face, body, clothes and shoes kept at full detail.
//     Vertices, skin weights, morph targets untouched — only INDEX data changes.
//   - Textures larger than 1024px resized down via headless Chromium canvas.
//     PNG kept when the image has transparency, JPEG otherwise.
//   - Expression data stored sparsely (lossless).
//   - All node/mesh/accessor/material/image indices and the VRM extension
//     preserved; only bufferView offsets/lengths and index accessor counts change.
//
// Usage: node scripts/make-mobile-girl.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import { existsSync, readdirSync } from 'node:fs'
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import { chromium } from 'playwright'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'public/models/character.vrm')
const DST = join(ROOT, 'public/models/character-mobile.vrm')

const SIMPLIFY_RATIO = 0.5 // target index count ratio for the hair
const MAX_TEXTURE = 1024 // max texture dimension in px
const TARGET_ERROR = 0.005 // meshopt relative error ceiling: small parts keep their shape

// ---------------------------------------------------------------------------
// GLB parsing helpers
// ---------------------------------------------------------------------------
function parseGLB(buf) {
  if (buf.toString('ascii', 0, 4) !== 'glTF') throw new Error('Not a GLB')
  const version = buf.readUInt32LE(4)
  if (version !== 2) throw new Error('GLB version ' + version + ' not supported')
  const jsonLen = buf.readUInt32LE(12)
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen))
  const binHeaderOffset = 20 + jsonLen
  const binLen = buf.readUInt32LE(binHeaderOffset)
  const binStart = binHeaderOffset + 8
  const bin = buf.subarray(binStart, binStart + binLen)
  return { json, bin }
}

function buildGLB(json, bin) {
  let jsonStr = JSON.stringify(json)
  // Pad JSON to 4-byte alignment with spaces (0x20)
  while (jsonStr.length % 4 !== 0) jsonStr += ' '
  const jsonBuf = Buffer.from(jsonStr, 'utf8')
  // Pad BIN to 4-byte alignment with zeros
  let binBuf = bin
  const binPad = (4 - (binBuf.length % 4)) % 4
  if (binPad > 0) binBuf = Buffer.concat([binBuf, Buffer.alloc(binPad)])

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length
  const out = Buffer.alloc(totalLen)
  out.write('glTF', 0, 'ascii')
  out.writeUInt32LE(2, 4)
  out.writeUInt32LE(totalLen, 8)
  out.writeUInt32LE(jsonBuf.length, 12)
  out.write('JSON', 16, 'ascii')
  jsonBuf.copy(out, 20)
  const binHeader = 20 + jsonBuf.length
  out.writeUInt32LE(binBuf.length, binHeader)
  out.write('BIN\0', binHeader + 4, 'ascii')
  binBuf.copy(out, binHeader + 8)
  return out
}

// Read accessor data as a typed array
function readAccessor(json, bin, accIdx) {
  const acc = json.accessors[accIdx]
  const bv = json.bufferViews[acc.bufferView]
  const offset = (bv.byteOffset || 0) + (acc.byteOffset || 0)
  const compSize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[acc.componentType]
  const numComps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type]
  const totalBytes = acc.count * numComps * compSize
  const slice = bin.subarray(offset, offset + totalBytes)
  // Copy to ensure correct alignment for typed array view
  const copy = new Uint8Array(totalBytes)
  copy.set(slice)
  const arrayBuf = copy.buffer
  switch (acc.componentType) {
    case 5120: return new Int8Array(arrayBuf)
    case 5121: return new Uint8Array(arrayBuf)
    case 5122: return new Int16Array(arrayBuf)
    case 5123: return new Uint16Array(arrayBuf)
    case 5125: return new Uint32Array(arrayBuf)
    case 5126: return new Float32Array(arrayBuf)
    default: throw new Error('Unknown componentType ' + acc.componentType)
  }
}

// ---------------------------------------------------------------------------
// PNG helpers
// ---------------------------------------------------------------------------
function pngDimensions(buf, offset) {
  return { w: buf.readUInt32BE(offset + 16), h: buf.readUInt32BE(offset + 20) }
}

// ---------------------------------------------------------------------------
// Find Chromium (same logic as check.mjs)
// ---------------------------------------------------------------------------
function findChromium() {
  const root = join(homedir(), '.cache/ms-playwright')
  const dirs = existsSync(root) ? readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort() : []
  for (const d of dirs.reverse()) {
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = join(root, d, sub)
      if (existsSync(p)) return p
    }
  }
  return undefined
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log('Reading', SRC)
  const glbBuf = readFileSync(SRC)
  const { json, bin } = parseGLB(glbBuf)
  const origSize = glbBuf.length

  // Count original triangles
  let origTris = 0
  json.meshes.forEach((m) => {
    m.primitives.forEach((p) => {
      if (p.indices !== undefined) origTris += json.accessors[p.indices].count / 3
    })
  })
  console.log(`Original: ${(origSize / 1024 / 1024).toFixed(2)} MB, ${origTris} triangles`)

  await MeshoptSimplifier.ready

  // ---- Step 1: Simplify hair indices ----
  // Face (mesh 0) keeps full detail — it has all the morph targets.
  const SKIP_MESHES = new Set([0]) // Face
  const bvReplacements = new Map() // bufferView index -> { data: Buffer, accessorIndices: [accIdx...] }
  const accessorCountUpdates = new Map() // accessor index -> new count

  let newTris = 0
  json.meshes.forEach((mesh, meshIdx) => {
    const skip = SKIP_MESHES.has(meshIdx)
    mesh.primitives.forEach((prim, primIdx) => {
      const idxAccIdx = prim.indices
      if (idxAccIdx === undefined) return
      const idxAcc = json.accessors[idxAccIdx]
      const origCount = idxAcc.count

      // Body, clothes and shoes stay at full detail too: thinning them bent
      // her shoe heel and let the thigh poke through. Hair hides it.
      if (skip || !/HAIR/.test(json.materials[prim.material].name)) {
        newTris += origCount / 3
        return
      }

      const posAccIdx = prim.attributes.POSITION
      const indices = readAccessor(json, bin, idxAccIdx)
      const positions = readAccessor(json, bin, posAccIdx)

      const targetCount = Math.floor((origCount * SIMPLIFY_RATIO) / 3) * 3
      const [newIndices, error] = MeshoptSimplifier.simplify(
        indices,
        positions,
        3, // vec3 stride
        targetCount,
        TARGET_ERROR,
        ['LockBorder'],
      )

      const newIdxArray = newIndices instanceof Uint32Array ? newIndices : new Uint32Array(newIndices)
      const newData = Buffer.from(newIdxArray.buffer, newIdxArray.byteOffset, newIdxArray.byteLength)
      const bvIdx = idxAcc.bufferView
      bvReplacements.set(bvIdx, { data: newData })
      accessorCountUpdates.set(idxAccIdx, newIdxArray.length)
      newTris += newIdxArray.length / 3

      const pct = ((newIdxArray.length / origCount) * 100).toFixed(1)
      console.log(
        `  mesh[${meshIdx}]${mesh.name} prim[${primIdx}]: ${origCount / 3} -> ${newIdxArray.length / 3} tris (${pct}%, err ${error.toFixed(4)})`,
      )
    })
  })

  console.log(`Triangles: ${origTris} -> ${newTris} (${((newTris / origTris) * 100).toFixed(1)}%)`)

  // ---- Step 2: Resize images > MAX_TEXTURE via Playwright ----
  // The VRM thumbnail (index 23) is never displayed on the site — it is only
  // shown by external VRM viewers as a file preview. Shrink it hard.
  const THUMBNAIL_MAX = 256
  const binStart = 0 // bin is already extracted
  const imagesToResize = []
  json.images.forEach((img, imgIdx) => {
    const bv = json.bufferViews[img.bufferView]
    const offset = bv.byteOffset || 0
    const dim = pngDimensions(bin, offset)
    const maxDim = img.name === 'Thumbnail' ? THUMBNAIL_MAX : MAX_TEXTURE
    if (dim.w > maxDim || dim.h > maxDim) {
      imagesToResize.push({ imgIdx, bvIdx: img.bufferView, ...dim, mimeType: img.mimeType, maxDim })
    }
  })

  if (imagesToResize.length > 0) {
    console.log(`Resizing ${imagesToResize.length} images > ${MAX_TEXTURE}px via Chromium...`)
    const browser = await chromium.launch({
      executablePath: findChromium(),
      headless: true,
      args: ['--no-sandbox'],
    })
    const page = await browser.newPage()

    for (const item of imagesToResize) {
      const bv = json.bufferViews[item.bvIdx]
      const offset = bv.byteOffset || 0
      const imgData = bin.subarray(offset, offset + bv.byteLength)
      const b64 = imgData.toString('base64')
      const scale = item.maxDim / Math.max(item.w, item.h)
      const newW = Math.round(item.w * scale)
      const newH = Math.round(item.h * scale)

      const result = await page.evaluate(
        async ({ b64, newW, newH, mimeType }) => {
          const img = new Image()
          img.src = `data:${mimeType};base64,${b64}`
          await img.decode()
          const canvas = document.createElement('canvas')
          canvas.width = newW
          canvas.height = newH
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, newW, newH)
          // Check for transparency
          const imageData = ctx.getImageData(0, 0, newW, newH)
          let hasAlpha = false
          for (let i = 3; i < imageData.data.length; i += 4) {
            if (imageData.data[i] < 255) {
              hasAlpha = true
              break
            }
          }
          const outMime = hasAlpha ? 'image/png' : 'image/jpeg'
          const quality = hasAlpha ? undefined : 0.88
          const dataUrl = canvas.toDataURL(outMime, quality)
          return { dataUrl, hasAlpha, outMime }
        },
        { b64, newW, newH, mimeType: item.mimeType },
      )

      const outB64 = result.dataUrl.split(',')[1]
      const outBuf = Buffer.from(outB64, 'base64')
      bvReplacements.set(item.bvIdx, { data: outBuf })
      // Update mimeType in JSON if changed
      if (result.outMime !== item.mimeType) {
        json.images[item.imgIdx].mimeType = result.outMime
      }
      console.log(
        `  image[${item.imgIdx}] ${item.w}x${item.h} -> ${newW}x${newH} ${result.outMime} (${(bv.byteLength / 1024).toFixed(0)}KB -> ${(outBuf.length / 1024).toFixed(0)}KB)${result.hasAlpha ? ' [alpha]' : ''}`,
      )
    }

    await browser.close()
  }

  // ---- Step 2b: store morph targets sparsely (lossless) ----
  // Each expression moves only a few face vertices; the rest are zeros. A glTF
  // "sparse accessor" lists just the vertices that move.
  const appended = [] // buffers for new bufferViews, placed after the existing ones
  const viewUsers = new Map()
  json.accessors.forEach((a) => viewUsers.set(a.bufferView, (viewUsers.get(a.bufferView) ?? 0) + 1))
  const morphAccessors = new Set()
  json.meshes.forEach((m) => m.primitives.forEach((p) => p.targets?.forEach((t) => Object.values(t).forEach((i) => morphAccessors.add(i)))))
  let morphBefore = 0
  let morphAfter = 0
  for (const accIdx of morphAccessors) {
    const acc = json.accessors[accIdx]
    if (acc.bufferView === undefined || acc.sparse || acc.componentType !== 5126 || acc.type !== 'VEC3') continue
    if (viewUsers.get(acc.bufferView) !== 1) continue // shared view: leave it alone
    const data = readAccessor(json, bin, accIdx)
    const moved = []
    for (let v = 0; v < acc.count; v++) if (data[v * 3] || data[v * 3 + 1] || data[v * 3 + 2]) moved.push(v)
    morphBefore += data.byteLength
    if (moved.length === 0) moved.push(0) // sparse.count must be >= 1
    if (moved.length * 16 >= data.byteLength) {
      morphAfter += data.byteLength
      continue
    }
    const values = new Float32Array(moved.length * 3)
    moved.forEach((v, i) => values.set(data.subarray(v * 3, v * 3 + 3), i * 3))
    // the old view now holds the vertex numbers, a new view holds their offsets
    const indicesView = acc.bufferView
    delete json.bufferViews[indicesView].target
    bvReplacements.set(indicesView, { data: Buffer.from(new Uint32Array(moved).buffer) })
    const valuesView = json.bufferViews.length + appended.length
    appended.push(Buffer.from(values.buffer))
    delete acc.bufferView
    delete acc.byteOffset
    acc.sparse = {
      count: moved.length,
      indices: { bufferView: indicesView, componentType: 5125 },
      values: { bufferView: valuesView },
    }
    morphAfter += moved.length * 16
  }
  for (const data of appended) {
    bvReplacements.set(json.bufferViews.length, { data })
    json.bufferViews.push({ buffer: 0, byteOffset: 0, byteLength: data.length })
  }
  console.log(`Expressions: ${(morphBefore / 1024).toFixed(0)}KB -> ${(morphAfter / 1024).toFixed(0)}KB (sparse, lossless)`)

  // ---- Step 3: Rebuild BIN chunk with new offsets ----
  const newBvData = [] // { data: Buffer } per bufferView
  let totalBinLen = 0
  json.bufferViews.forEach((bv, bvIdx) => {
    let data
    if (bvReplacements.has(bvIdx)) {
      data = bvReplacements.get(bvIdx).data
    } else {
      const offset = bv.byteOffset || 0
      data = bin.subarray(offset, offset + bv.byteLength)
    }
    // 4-byte align
    const pad = (4 - (totalBinLen % 4)) % 4
    if (pad > 0) totalBinLen += pad
    newBvData.push({ data, offset: totalBinLen })
    totalBinLen += data.length
  })

  const newBin = Buffer.alloc(totalBinLen)
  json.bufferViews.forEach((bv, bvIdx) => {
    const { data, offset } = newBvData[bvIdx]
    data.copy(newBin, offset)
    bv.byteOffset = offset
    bv.byteLength = data.length
    // Remove byteStride if present (we don't have interleaved data, but be safe)
    delete bv.byteStride
  })

  // Update accessor counts for simplified indices
  for (const [accIdx, newCount] of accessorCountUpdates) {
    json.accessors[accIdx].count = newCount
  }

  // Update buffer byteLength
  json.buffers[0].byteLength = totalBinLen

  // ---- Step 4: Write output ----
  const outBuf = buildGLB(json, newBin)
  writeFileSync(DST, outBuf)

  const newSize = outBuf.length
  console.log(`\nWrote ${DST}`)
  console.log(`Size: ${(origSize / 1024 / 1024).toFixed(2)} MB -> ${(newSize / 1024 / 1024).toFixed(2)} MB (${((newSize / origSize) * 100).toFixed(1)}%)`)
  console.log(`Triangles: ${origTris} -> ${newTris}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
