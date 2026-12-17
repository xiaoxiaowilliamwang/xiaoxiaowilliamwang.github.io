/* Static PAPIER sculpture. Binary layout, little endian:
   uint32 vertex count and index count, uint16 XYZ, uint16 indices, linear RGB8. */
window.createVisitor = function createVisitor(THREE, buffer) {
  const [vertices, count] = new Uint32Array(buffer, 0, 2);
  if (!vertices || vertices > 65535 || !count || count % 3 || buffer.byteLength !== 8 + 9 * vertices + 2 * count) {
    throw new Error('Unexpected B-1015 sculpture format');
  }
  const xyz = new Uint16Array(buffer, 8, vertices * 3);
  const pos = new Float32Array(xyz.length);
  for (let j = 0; j < xyz.length; j++) pos[j] = xyz[j] / 65535 - (j % 3 === 1 ? 0 : 0.5);
  const offset = 8 + 6 * vertices;
  const indices = new Uint16Array(buffer, offset, count);
  const colors = new Uint8Array(buffer, offset + count * 2, vertices * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3, true));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.84, metalness: 0
  }));
  mesh.name = 'PAPIER · B-612';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};
