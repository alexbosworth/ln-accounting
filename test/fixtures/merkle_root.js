const doubleSha256 = require('./double_sha256');

const pairSize = 2;
const rightOffset = 1;

/** Derive the root of a merkle tree of hashes, like the transactions in a
  block

  {
    hashes: [<Leaf Hash Hex String>]
  }

  @returns
  {
    root: <Merkle Root Hash Hex String>
  }
*/
module.exports = ({hashes}) => {
  const [root, ...others] = hashes;

  // Exit early when the top of the tree is reached
  if (!others.length) {
    return {root};
  }

  const lefts = hashes.filter((hash, index) => !(index % pairSize));

  // Hash pairs of nodes into the level above
  const parents = lefts.map((left, index) => {
    // A node that has no node to pair with is paired with itself
    const right = hashes[index * pairSize + rightOffset] || left;

    return doubleSha256({preimage: left + right}).hash;
  });

  return module.exports({hashes: parents});
};
