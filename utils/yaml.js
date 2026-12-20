import fs from 'node:fs';
import yaml from 'js-yaml';

export function readYaml(filepath) {
  try {
    return yaml.load(fs.readFileSync(filepath, 'utf8'));
  } catch {
    return null;
  }
}
