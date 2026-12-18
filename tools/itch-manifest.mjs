// Preserve the existing hosted install identity in source; only itch launches the explicit file.
export function itchManifest(source) {
 const manifest=JSON.parse(source.toString('utf8'));
 if(manifest.start_url!=='./'||manifest.scope!=='./'||Object.hasOwn(manifest,'id'))throw Error('Unexpected hosted manifest identity or scope');
 return Buffer.from(JSON.stringify({...manifest,start_url:'./index.html'},null,2)+'\n');
}
