// A publish keeps the files that the pages it replaces still ask for (build/previous.mjs).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filesToKeep } from '../../build/previous.mjs';

const OLD = '<link rel="stylesheet" href="../styles.aaaaaaaaaaaa.css" integrity="x"><script type="module" src="../count.bbbbbbbbbbbb.js"></script>';

describe('files a publish keeps', () => {
  it('are the fingerprinted ones the published pages ask for and the new build lacks', () => {
    assert.deepEqual(filesToKeep([OLD, OLD.replace('count.bbbbbbbbbbbb', 'usage.cccccccccccc')], ['styles.dddddddddddd.css', 'count.bbbbbbbbbbbb.js']), [
      'styles.aaaaaaaaaaaa.css', 'usage.cccccccccccc.js',
    ]);
  });

  it('are none when nothing changed, and never a file without a fingerprint', () => {
    assert.deepEqual(filesToKeep([OLD], ['styles.aaaaaaaaaaaa.css', 'count.bbbbbbbbbbbb.js']), []);
    assert.deepEqual(filesToKeep(['<link rel="stylesheet" href="styles.css"><a href="plot.html">p</a>'], []), []);
  });
});
