import { catalogImageVersions } from './catalogImageVersions.js';

const catalogPngPattern = /(^|\/)catalog-images\/([^/?#]+)\.png([?#].*)?$/i;

// Keep existing catalog image URLs valid while preferring the generated,
// size-appropriate WebP files when those assets are available.
export const responsiveCatalogImage = (source) => {
  if (typeof source !== 'string') return null;
  const match = source.match(catalogPngPattern);
  if (!match) return null;

  const versions = catalogImageVersions[match[2]];
  if (!versions) return null;
  const prefix = `${source.slice(0, match.index)}${match[1]}catalog-images/`;
  const suffix = match[3] || '';
  const tiny = `${prefix}160/${versions.tiny}.webp${suffix}`;
  const small = `${prefix}256/${versions.small}.webp${suffix}`;
  const medium = `${prefix}384/${versions.large}.webp${suffix}`;
  const large = `${prefix}512/${versions.large}.webp${suffix}`;
  return { src: large, srcSet: `${tiny} 160w, ${small} 256w, ${medium} 384w, ${large} 512w` };
};
