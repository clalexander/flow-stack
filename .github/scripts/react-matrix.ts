/**
 * Writes the React test matrix (`matrix=["18","19"]`) to GITHUB_OUTPUT, or prints it locally.
 * The majors come from the declared peer range, so the workflow never lists them.
 */
import { appendFileSync, readFileSync } from 'node:fs';

import {
  getSupportedReactMajors,
  type ReactSupportPackageJson,
} from './react-support.ts';

const packageJson = JSON.parse(
  readFileSync('package.json', 'utf8'),
) as ReactSupportPackageJson;
const react = packageJson.peerDependencies?.react;
const reactDom = packageJson.peerDependencies?.['react-dom'];
if (react === undefined || reactDom === undefined) {
  throw new Error('package.json must declare react and react-dom peer ranges.');
}

const line = `matrix=${JSON.stringify(getSupportedReactMajors(react, reactDom))}\n`;
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, line);
} else {
  process.stdout.write(line);
}

export const typecheckGateProof: number = 'not a number';
