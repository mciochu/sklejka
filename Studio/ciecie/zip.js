// Eksport bez sieci. ZIP metodą STORE, nazwy w UTF-8.
function packageFiles(entries) {
  let enc = new TextEncoder(),
    chunks = [],
    central = [],
    offset = 0,
    size = 0
  function block(n) {
    let array = new Uint8Array(n),
      data = new DataView(array.buffer)
    return {
      array,
      u16: (i, v) => data.setUint16(i, v, true),
      u32: (i, v) => data.setUint32(i, v, true)
    }
  }
  function crc(bytes) {
    let r = -1
    for (let b of bytes) {
      r ^= b
      for (let i = 0; i < 8; i++) r = (r >>> 1) ^ (r & 1 ? 0xedb88320 : 0)
    }
    return ~r
  }
  for (let [name, s] of entries) {
    let file = enc.encode(name),
      data = enc.encode(s),
      sum = crc(data),
      local = block(30),
      dir = block(46)
    local.u32(0, 0x04034b50)
    dir.u32(0, 0x02014b50)
    dir.u16(4, 20)
    dir.u32(42, offset)
    for (let [b, k] of [
      [local, 0],
      [dir, 2]
    ]) {
      b.u16(4 + k, 20)
      b.u16(6 + k, 2048)
      b.u16(12 + k, 33)
      b.u32(14 + k, sum)
      b.u32(18 + k, data.length)
      b.u32(22 + k, data.length)
      b.u16(26 + k, file.length)
    }
    chunks.push(local.array, file, data)
    central.push(dir.array, file)
    offset += 30 + file.length + data.length
    size += 46 + file.length
  }
  let end = block(22)
  end.u32(0, 0x06054b50)
  end.u16(8, entries.length)
  end.u16(10, entries.length)
  end.u32(12, size)
  end.u32(16, offset)
  return new Blob([...chunks, ...central, end.array], { type: 'application/zip' })
}
