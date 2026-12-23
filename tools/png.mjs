// Uma imagem em memória e o PNG dela, só com o que já vem no Node.
//   const image = createImage(320, 180);     image.data são os bytes, em RGBA
//   writeFileSync('foto.png', encodePng(image));
import { crc32, deflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const DEPTH = 8,
  RGBA = 6; // bits por cor e o tipo da imagem
const UP = 2; // cada linha guarda só a diferença para a de cima, que em pixel art quase sempre é zero

export const createImage = (width, height) => ({ width, height, data: Buffer.alloc(width * height * 4) });

const chunk = (type, body) => {
  const named = Buffer.concat([Buffer.from(type, 'latin1'), body]),
    length = Buffer.alloc(4),
    check = Buffer.alloc(4);
  length.writeUInt32BE(body.length);
  check.writeUInt32BE(crc32(named));
  return Buffer.concat([length, named, check]);
};

export const encodePng = ({ width, height, data }) => {
  const header = Buffer.alloc(13),
    wide = width * 4,
    rows = Buffer.alloc((wide + 1) * height);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([DEPTH, RGBA], 8);
  for (let y = 0; y < height; y++) {
    const from = y * wide,
      to = y * (wide + 1);
    rows[to] = UP;
    for (let i = 0; i < wide; i++) rows[to + 1 + i] = data[from + i] - (y ? data[from + i - wide] : 0);
  }
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};
