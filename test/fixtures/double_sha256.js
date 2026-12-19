const {createHash} = require('node:crypto');

const bufferAsHex = buffer => buffer.toString('hex');
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const sha256 = preimage => createHash('sha256').update(preimage).digest();

/** Hash data with SHA256 and then hash that hash with SHA256

  {
    preimage: <Data to Hash Hex String>
  }

  @returns
  {
    hash: <Hash Hex String>
  }
*/
module.exports = ({preimage}) => {
  return {hash: bufferAsHex(sha256(sha256(hexAsBuffer(preimage))))};
};
