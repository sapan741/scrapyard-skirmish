// Firestore security rules test. Needs Java. From an empty folder:
//   npm i firebase-tools @firebase/rules-unit-testing firebase
//   npx firebase emulators:exec --only firestore --project demo-vanveer "node <repo>/tools/tests/firestore-rules.mjs <repo>/firestore.rules"
// (with firebase.json setting the Firestore emulator to 127.0.0.1:8085)
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, setDoc, getDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-vanveer',
  firestore: { rules: readFileSync(process.argv[2], 'utf8'), host: '127.0.0.1', port: 8085 },
});
let pass = 0, failN = 0;
const t = async (name, p) => { try { await p; pass++; console.log('ok  ', name); } catch (e) { failN++; console.log('FAIL', name, e.message.split('\n')[0]); } };

const base = { xp: 0, coins: 150, matches: 0, wins: 0, kills: 0, deaths: 0, shots: 0, hits: 0, cupBest: 0, unlocked: ['smg'], savedAt: 1 };
const save = (profile) => ({ profile, name: 'Tester', color: '#f2a93b', savedAt: Date.now(), updated: serverTimestamp(), v: 1 });
const alice = env.authenticatedContext('alice').firestore();
const ref = doc(alice, 'players/alice');

// seed an existing save written "long ago"
async function seed(profile, secsAgo) {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'players/alice'), { profile, name: 'Tester', color: '#fff', savedAt: 1, updated: Timestamp.fromMillis(Date.now() - secsAgo * 1000), v: 1 });
  });
}

await t('create fresh save', assertSucceeds(setDoc(ref, save(base))));
await t('create with 2M coins refused', assertFails(setDoc(doc(env.authenticatedContext('bob').firestore(), 'players/bob'), save({ ...base, coins: 2000000 }))));
await t('create with wins > matches refused', assertFails(setDoc(doc(env.authenticatedContext('carl').firestore(), 'players/carl'), save({ ...base, wins: 5, matches: 2 }))));
await t('create with legacy float xp ok', assertSucceeds(setDoc(doc(env.authenticatedContext('dan').firestore(), 'players/dan'), save({ ...base, xp: 512.5 }))));

// normal play: one match, 2.5 s after the last save of the previous match (60 s ago)
await seed({ ...base, xp: 400, matches: 3, kills: 12, coins: 300 }, 60);
await t('one match of normal progress', assertSucceeds(setDoc(ref, save({ ...base, xp: 680, matches: 4, kills: 20, wins: 1, coins: 390 }))));
await seed({ ...base, xp: 400, matches: 3, kills: 12, coins: 300 }, 3);
await t('daily reward + claim all pass tiers, no match', assertSucceeds(setDoc(ref, save({ ...base, xp: 400, matches: 3, kills: 12, coins: 300 + 100 + 1150 + 150 }))));
await t('coins +50000 with no match refused', assertFails(setDoc(ref, save({ ...base, xp: 400, matches: 3, kills: 12, coins: 50300 }))));
await t('xp +100000 in one match refused', assertFails(setDoc(ref, save({ ...base, xp: 100400, matches: 4, kills: 12, coins: 300 }))));
await t('20 matches in 3 seconds refused', assertFails(setDoc(ref, save({ ...base, xp: 400, matches: 23, kills: 12, coins: 300 }))));
await t('spend coins and reset progress allowed', assertSucceeds(setDoc(ref, save({ ...base }))));
// offline: 2 hours since last cloud save, 40 matches played meanwhile
await seed({ ...base, xp: 400, matches: 3, kills: 12, coins: 300 }, 7200);
await t('2 h offline, 40 matches synced at once', assertSucceeds(setDoc(ref, save({ ...base, xp: 400 + 40 * 500, matches: 43, wins: 20, kills: 12 + 40 * 30, coins: 300 + 40 * 200 }))));
// legacy doc without updated timestamp
await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'players/alice'), { profile: { ...base, xp: 99999, matches: 2 }, name: 'Old', color: '#fff', savedAt: 1, v: 1 }); });
await t('legacy save with odd numbers can still progress', assertSucceeds(setDoc(ref, save({ ...base, xp: 100300, matches: 3 }))));
await t('other player cannot write my save', assertFails(setDoc(doc(env.authenticatedContext('eve').firestore(), 'players/alice'), save(base))));
await t('delete own save', assertSucceeds(deleteDoc(ref)));
// cup: owner can delete an entry
await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'cup/zed'), { name: 'Zed', batch: '', best: 9000, kills: 40, updated: Timestamp.now() }); });
const owner = env.authenticatedContext('own', { email: 'saxenasapan99@gmail.com', email_verified: true }).firestore();
await t('owner removes a cup entry', assertSucceeds(deleteDoc(doc(owner, 'cup/zed'))));
await t('stranger cannot remove a cup entry', assertFails(deleteDoc(doc(env.authenticatedContext('eve').firestore(), 'cup/alice'))));

await env.cleanup();
console.log(`\n${pass} passed, ${failN} failed`);
process.exit(failN ? 1 : 0);
