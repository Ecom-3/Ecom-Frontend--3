import test from 'node:test';
import assert from 'node:assert/strict';
import { responsiveCatalogImage } from './responsiveImage.js';

test('catalog responsive variants include the generated high-density intermediate size', () => {
  const image = responsiveCatalogImage('https://ahaara.co/catalog-images/catalog-ground-spices.png');

  assert.equal(image.src, 'https://ahaara.co/catalog-images/512/35209a6ba2de.webp');
  assert.match(image.srcSet, /\/160\/06482cb18aba\.webp 160w/);
  assert.match(image.srcSet, /\/256\/25228475ec11\.webp 256w/);
  assert.match(image.srcSet, /\/384\/35209a6ba2de\.webp 384w/);
  assert.match(image.srcSet, /\/512\/35209a6ba2de\.webp 512w/);
});

test('responsive catalog variants preserve source query strings and ignore non-catalog URLs', () => {
  const image = responsiveCatalogImage('/catalog-images/catalog-ground-spices.png?version=5');

  assert.equal(image.src, '/catalog-images/512/35209a6ba2de.webp?version=5');
  assert.match(image.srcSet, /\/384\/35209a6ba2de\.webp\?version=5 384w/);
  assert.equal(responsiveCatalogImage('https://drive.google.com/uc?id=existing-image'), null);
});
