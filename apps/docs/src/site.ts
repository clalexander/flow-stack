import packageJson from '../../../package.json';

/** The repository the docs link to, for source files and edit links. */
export const repository = 'https://github.com/clalexander/flow-stack';

/** The branch the published docs follow, so source links match the deployed site. */
export const sourceBranch = 'main';

/**
 * The version of Flow Stack these docs describe, from the library's package.json. The Pages
 * job builds the release tag after a release, so the deployed site shows the version just
 * released.
 */
export const version = packageJson.version;

/** The GitHub release notes for `version`, which the release tags as `v<version>`. */
export const releaseNotesUrl = `${repository}/releases/tag/v${version}`;
