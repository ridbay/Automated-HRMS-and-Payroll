import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// tailwind.config.js replaces the default scales, so an off-scale class silently
// produces no CSS. This test turns that silence into a failure with a file name.
const SRC = join(process.cwd(), 'src');

const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.tsx') && !f.startsWith('test'))
  .map((f) => ({ file: f, text: readFileSync(join(SRC, f), 'utf8') }));

const start = '(?<![\\w-])';
const end = '(?![\\w.\\[-])';
const RULES: Record<string, RegExp> = {
  'spacing outside 4/8/12/16/24/32/48/64': new RegExp(
    `${start}-?(?:p|m|px|py|pt|pr|pb|pl|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y)-(?!(?:0|px|1|2|3|4|6|8|12|16|auto|reverse)${end})[\\d.]+${end}`,
    'g',
  ),
  'type size outside xs/sm/base/xl/2xl/3xl/4xl': new RegExp(`${start}text-(?:lg|[5-9]xl)${end}`, 'g'),
  'weight outside normal/medium/semibold': new RegExp(`${start}font-(?:thin|light|bold|extrabold|black)${end}`, 'g'),
  'radius outside sm/lg/xl/full': new RegExp(`${start}rounded(?:-[trblse]{1,2})?(?:-(?:md|2xl|3xl))?(?=[\\s"\`'])`, 'g'),
  'shadow outside xs/sm/md/lg/xl': new RegExp(`${start}shadow(?:-(?:2xl|inner))?(?=[\\s"\`'])`, 'g'),
  'arbitrary value': /(?<![\w-])-?[a-z]+(?:-[a-z]+)*-\[[^\]\s]+\]/g,
  'letter-spacing or forced capitals': new RegExp(`${start}(?:tracking-\\w+|uppercase)${end}`, 'g'),
  'decorative gradient': new RegExp(`${start}bg-gradient-to-\\w+`, 'g'),
};

// Only look inside class strings, so prose and variable names are never matched.
const classStrings = (text: string) =>
  [...text.matchAll(/className=(?:"([^"]*)"|\{`([\s\S]*?)`\})/g)].map((m) => m[1] ?? m[2]);

// Large type and the widest gap belong to the public pages, where there is one message per screen.
const PUBLIC = /features\/(?:public\/|core\/(?:LoginPage|RegisterPage|AuthLayout))|components\/Guilloche/;

describe('design tokens', () => {
  it('keeps 4xl type and 64px spacing on the public pages', () => {
    const offenders = files
      .filter(({ file }) => !PUBLIC.test(file))
      .flatMap(({ file, text }) =>
        classStrings(text).flatMap((cls) =>
          (cls.match(/(?<![\w-])(?:text-4xl|(?:p|m|px|py|pt|pr|pb|pl|mx|my|mt|mr|mb|ml|gap|space-y)-16)(?![\w-])/g) ?? []).map((hit) => `${file}: ${hit}`),
        ),
      );
    expect(offenders).toEqual([]);
  });

  it('reads the component sources', () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it.each(Object.entries(RULES))('has no %s', (_name, pattern) => {
    const offenders = files.flatMap(({ file, text }) =>
      classStrings(text).flatMap((cls) => (cls.match(pattern) ?? []).map((hit) => `${file}: ${hit}`)),
    );
    expect(offenders).toEqual([]);
  });

  it('only uses the 16, 20 and 24 icon sizes', () => {
    const offenders = files.flatMap(({ file, text }) =>
      [...text.matchAll(/<[A-Z]\w*[^<>]*?\bsize=\{(\d+)\}/g)]
        .filter((m) => !['16', '20', '24'].includes(m[1]))
        .map((m) => `${file}: ${m[1]}`),
    );
    expect(offenders).toEqual([]);
  });

  it('never builds a colour class at runtime, which Tailwind cannot see', () => {
    const offenders = files.flatMap(({ file, text }) =>
      (text.match(/(?:bg|text|border)-\$\{/g) ?? []).map((hit) => `${file}: ${hit}`),
    );
    expect(offenders).toEqual([]);
  });
});
