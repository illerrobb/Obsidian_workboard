import * as esbuild from 'esbuild';
import process from 'node:process';

const isProduction = process.argv.includes('production');

const context = await esbuild.context({
	entryPoints: ['src/main.ts'],
	bundle: true,
	platform: 'node',
	target: 'ES2020',
	format: 'cjs',
	outfile: 'main.js',
	external: [
		'obsidian',
		'electron',
		'@codemirror/state',
		'@codemirror/view',
		'@codemirror/language',
		'@codemirror/autocomplete',
		'@codemirror/commands',
		'@codemirror/highlight',
		'@codemirror/search',
		'@codemirror/lint',
	],
	sourcemap: isProduction ? false : 'inline',
	minify: isProduction,
	treeShaking: true,
	logLevel: 'info',
});

if (isProduction) {
	await context.rebuild();
	await context.dispose();
} else {
	await context.watch();
}