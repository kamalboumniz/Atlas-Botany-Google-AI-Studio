import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const rulesText = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8'));

test('Firestore rules enforce rules_version 2 and global default deny as first rule', () => {
  assert.match(rulesText, /^rules_version = '2';/);
  const docStart = rulesText.indexOf('match /databases/{database}/documents');
  const defaultDeny = rulesText.indexOf('match /{document=**}');
  const firstCollection = rulesText.indexOf('match /products/{productId}');
  assert.ok(docStart > 0 && defaultDeny > docStart && defaultDeny < firstCollection);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('Admin verification requires email_verified == true and checks admins/{uid} or owner email', () => {
  assert.match(rulesText, /function isVerifiedUser\(\)[\s\S]*request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /function isAdmin\(\)[\s\S]*isVerifiedUser\(\)/);
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/admins\/\$\(request\.auth\.uid\)\)/);
});

test('Products and inventoryLogs strictly restrict all writes to isAdmin()', () => {
  const productsMatch = rulesText.match(/match \/products\/\{productId\}\s*\{([\s\S]*?)match \/admins\/\{userId\}/);
  assert.ok(productsMatch, 'products match block must exist');
  const productsBlock = productsMatch[1];
  assert.match(productsBlock, /allow create: if isAdmin\(\)/);
  assert.match(productsBlock, /allow update: if isAdmin\(\)/);
  assert.match(productsBlock, /allow delete: if isAdmin\(\)/);
  assert.match(productsBlock, /match \/inventoryLogs\/\{logId\}[\s\S]*allow create: if isAdmin\(\)[\s\S]*allow update, delete: if false;/);
});

test('Customer PII is isolated in users/{userId}/private/{docId} and users/{userId} forbids role/PII keys', () => {
  const userProps = Object.keys(blueprint.entities.UserProfile.properties);
  for (const forbidden of ['role', 'isAdmin', 'email', 'phone', 'address']) {
    assert.ok(!userProps.includes(forbidden), `UserProfile must not include ${forbidden}`);
  }
  assert.ok(blueprint.firestore['users/{userId}/private/{docId}'], 'Split private PII collection must be in blueprint');
  assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*allow list: if isAdmin\(\);/);
  assert.match(rulesText, /match \/private\/\{docId\}[\s\S]*\(isOwner\(userId\) \|\| isAdmin\(\)\)/);
});

test('Orders enforce owner-scoped list queries, pending_confirmation start, atomic items, and immutable delete', () => {
  const ordersMatch = rulesText.match(/match \/orders\/\{orderId\}\s*\{([\s\S]*)$/);
  assert.ok(ordersMatch, 'orders match block must exist');
  const ordersBlock = ordersMatch[1];
  assert.match(ordersBlock, /allow list: if isSignedIn\(\) &&\s*\(isAdmin\(\) \|\| resource\.data\.customerId == request\.auth\.uid\);/);
  assert.match(ordersBlock, /incoming\(\)\.status == 'pending_confirmation'/);
  assert.match(ordersBlock, /incoming\(\)\.adminNote == ''/);
  assert.match(ordersBlock, /existing\(\)\.status == 'pending_confirmation' &&[\s\S]*incoming\(\)\.status == 'cancelled'/);
  assert.match(ordersBlock, /allow delete: if false;/);
  assert.match(ordersBlock, /getAfter\(\/databases\/\$\(database\)\/documents\/orders\/\$\(orderId\)\)\.data\.customerId == request\.auth\.uid/);
});

test('Blueprint schema fields and enums stay synchronized with firestore.rules', () => {
  assert.deepEqual(blueprint.entities.ProductOverride.properties.collection.enum, [
    'oils', 'floral_waters', 'hammam', 'sets', 'accessories',
  ]);
  assert.deepEqual(blueprint.entities.UserProfile.properties.preferredCurrency.enum, [
    'EUR', 'USD', 'MAD',
  ]);
  assert.deepEqual(blueprint.entities.Order.properties.currency.enum, [
    'EUR', 'USD', 'MAD',
  ]);
  assert.match(rulesText, /currency in \['EUR', 'USD', 'MAD'\]/);
  assert.match(rulesText, /col in \['oils', 'floral_waters', 'hammam', 'sets', 'accessories'\]/);
});
