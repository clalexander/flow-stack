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

/** The library's author, credited in the site footer. */
export const author = {
  name: packageJson.author.name,
  url: packageJson.author.url,
};

/** The library's license, named as it reads in the site footer. */
export const licenseName = `${packageJson.license} License`;

/** The license file on the branch the published docs follow. */
export const licenseUrl = `${repository}/blob/${sourceBranch}/LICENSE`;

/** The library's page on npm. */
export const npmPackageUrl = `https://www.npmjs.com/package/${packageJson.name}`;

/** Where readers report a problem: GitHub's chooser for the repository's issue templates. */
export const newIssueUrl = `${repository}/issues/new/choose`;
