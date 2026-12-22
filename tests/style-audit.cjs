const assert=require('node:assert/strict');
const {audit}=require('../adn-l4p2-suit/assets/starter/scripts/style-audit.cjs');
const test=(css,limits={})=>audit('a.css','.a{'+css+'}',limits);
assert.equal(test('color:#245; background:rgba(1,2,3,.1); font-weight:600; font-size:12px; padding:0 4px; border-radius:1rem; gap:3px').length,7);
assert.deepEqual(test('color:var(--ink);gap:0;padding:var(--spacing-2);background:url(icon.svg#fff)'),[]);
const approved={'a.css':{'color:#fff':1}};
assert.deepEqual(test('color:#fff',approved),[]);
assert.equal(test('color:#fff;color:#fff',approved).length,1);
assert.equal(test('color:#000',approved).length,1);
