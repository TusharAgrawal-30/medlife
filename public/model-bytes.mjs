// Group corresponding bytes of adjacent float32 weights for gzip. Preserve
// every byte, including protobuf metadata and any incomplete final group.
export function shuffle(bytes) {
  const packed = new Uint8Array(bytes.length);
  let index = 0;
  for (let lane = 0; lane < 4; lane++)
    for (let i = lane; i < bytes.length; i += 4) packed[index++] = bytes[i];
  return packed;
}

export function restore(packed) {
  const bytes = new Uint8Array(packed.length);
  let index = 0;
  for (let lane = 0; lane < 4; lane++)
    for (let i = lane; i < packed.length; i += 4) bytes[i] = packed[index++];
  return bytes;
}
