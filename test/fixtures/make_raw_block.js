const {idForTransaction} = require('@alexbosworth/blockchain');
const {numberAsCompactInt} = require('@alexbosworth/blockchain');

const doubleSha256 = require('./double_sha256');
const makeRawTransaction = require('./make_raw_transaction');
const merkleRoot = require('./merkle_root');

const bufferAsHex = buffer => buffer.toString('hex');
const coinbaseTokens = 0;
const coinbaseVout = 0xffffffff;
const commitmentPrefix = '6a24aa21a9ed';
const encodeCount = number => numberAsCompactInt({number}).encoded;
const headerByteLength = 80;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const idAsHash = id => bufferAsHex(hexAsBuffer(id).reverse());
const idByteLength = 32;
const merkleRootOffset = 36;
const timeOffset = 68;

/** Make a raw block of transactions that follow a coinbase transaction

  The coinbase transaction commits to the witness data of the transactions

  {
    time: <Block Time Epoch Seconds Number>
    transactions: [<Raw Transaction Hex String>]
  }

  @returns
  {
    block: <Raw Block Hex String>
    header: <Raw Block Header Hex String>
  }
*/
module.exports = ({time, transactions}) => {
  const header = Buffer.alloc(headerByteLength);
  const nullHash = bufferAsHex(Buffer.alloc(idByteLength));

  // Hashes of full transactions cover the witness data that ids leave out
  const fullHashes = transactions.map(transaction => {
    return doubleSha256({preimage: transaction}).hash;
  });

  // A null hash is in the place of the coinbase in the witness merkle tree
  const witnesses = merkleRoot({hashes: [nullHash].concat(fullHashes)});

  // The commitment is to the witness root and the coinbase reserved value
  const commitment = doubleSha256({preimage: witnesses.root + nullHash});

  // A block starts with a coinbase transaction that spends a null outpoint
  const coinbase = makeRawTransaction({
    inputs: [{id: nullHash, vout: coinbaseVout, witness: [nullHash]}],
    outputs: [{
      script: commitmentPrefix + commitment.hash,
      tokens: coinbaseTokens,
    }],
  });

  const txs = [coinbase.transaction].concat(transactions);

  const {root} = merkleRoot({
    hashes: txs.map(tx => idAsHash(idForTransaction({transaction: tx}).id)),
  });

  // The header commits to the transactions that are in the block
  hexAsBuffer(root).copy(header, merkleRootOffset);

  header.writeUInt32LE(time, timeOffset);

  const elements = [header, encodeCount(txs.length)];

  const block = Buffer.concat(elements.concat(txs.map(hexAsBuffer)));

  return {block: bufferAsHex(block), header: bufferAsHex(header)};
};
