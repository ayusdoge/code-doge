import { existsSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'

const root = new URL('../content/', import.meta.url)
export const read = (path) => parse(readFileSync(new URL(path, root), 'utf8'))
export const curriculum = read('curriculum.yaml')
export const paths = curriculum.flatMap((s) => s.lessons.map((l) => `${s.id}/${l}`))
export const exists = (path) => existsSync(new URL(`${path}.yaml`, root))
